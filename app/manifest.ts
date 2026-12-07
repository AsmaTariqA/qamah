import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qamah",
    short_name: "Qamah",
    description: "Carry what Ramadan built into the rest of the year.",
    start_url: "/",
    display: "standalone",
    background_color: "#FDF0D5",
    theme_color: "#FDF0D5",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
