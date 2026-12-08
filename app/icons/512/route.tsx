import { sealIcon } from "@/lib/pwa-icon";

/** 512px app icon for the web app manifest. */
export function GET() {
  return sealIcon(512);
}
