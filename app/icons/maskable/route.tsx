import { qIcon } from "@/lib/pwa-icon";

/** 512px maskable app icon: the Q sits inside Android's safe zone. */
export function GET() {
  return qIcon(512, true);
}
