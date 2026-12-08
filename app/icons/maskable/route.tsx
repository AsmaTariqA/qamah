import { sealIcon } from "@/lib/pwa-icon";

/** 512px maskable app icon: the seal sits inside Android's safe zone. */
export function GET() {
  return sealIcon(512, true);
}
