import type { MetadataRoute } from "next";

/** Lets people put the app on the home screen of a phone, where it opens without the browser bar. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Office Tracker",
    short_name: "Office Tracker",
    description: "Track punch times and the late minutes you have left this month.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f8",
    theme_color: "#f4f5f8",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
