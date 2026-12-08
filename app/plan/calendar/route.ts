import { NextResponse, type NextRequest } from "next/server";
import { readArc } from "@/lib/arc";
import { planCalendar } from "@/lib/calendar";
import { getCommitments, getSelfLetter } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";

/** The signed-in person's Ramadan plan as an .ics file for their own calendar. */
export async function GET(request: NextRequest) {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login?next=/plan", request.url));

  const [commitments, letter] = await Promise.all([
    getCommitments(session.supabase, "ramadan"),
    getSelfLetter(session.supabase),
  ]);
  if (commitments.length === 0) return NextResponse.redirect(new URL("/prepare", request.url));

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = planCalendar({
    commitments,
    start: arc.start,
    length: arc.length,
    stamp,
    origin: request.nextUrl.origin,
    hasLetter: !!letter && !letter.opened_at,
  });

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="qamah-ramadan.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
