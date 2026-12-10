import { qIcon } from "@/lib/pwa-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The home-screen icon on iPhone and iPad. The Q is a bit larger here than on other icons. */
export default function AppleIcon() {
  return qIcon(180, false, 0.92);
}
