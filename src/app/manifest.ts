import type { MetadataRoute } from "next";

/** Web app manifest: name, colours and icons used when the site is added to a home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pressiqa",
    short_name: "Pressiqa",
    description: "International PR agency for founders and brands.",
    start_url: "/",
    display: "browser",
    background_color: "#0b0b0f",
    theme_color: "#0b0b0f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
