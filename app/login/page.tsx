import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { Card, ErrorText } from "@/components/ui/layout";
import { PublicShell, ShellLoading } from "@/components/app/shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const [{ arc }, params] = await Promise.all([readArc(), searchParams]);
  const next = typeof params.next === "string" ? params.next : "/today";
  const failed = params.error !== undefined;

  return (
    <PublicShell arc={arc}>
      <div className="flex flex-1 items-start justify-center py-6 md:items-center md:py-12">
        <Card padding="lg" className="flex w-full max-w-md flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="t-meta text-muted-foreground">Your private notebook</span>
            <h1 className="t-heading">Sign in to Qamah.</h1>
            <p className="t-ui text-muted-foreground">
              Use your Google account. The first time creates your notebook. There&apos;s no username or profile, and
              nobody else in Qamah can see who you are or anything you write.
            </p>
          </div>
          {failed && <ErrorText>Sign-in didn&apos;t finish. Try again.</ErrorText>}
          <LoginForm next={next} />
        </Card>
      </div>
    </PublicShell>
  );
}
