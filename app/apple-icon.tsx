import { sealIcon } from "@/lib/pwa-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The home-screen icon on iPhone and iPad. */
export default function AppleIcon() {
  return sealIcon(180);
}
