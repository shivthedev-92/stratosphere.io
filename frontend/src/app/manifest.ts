import type { MetadataRoute } from "next";

// Makes Stratosphere installable from the browser. Colors match the Night theme
// in globals.css; a signed-out launch goes from /dashboard to the login page.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Stratosphere",
    short_name: "Stratosphere",
    description: "Build habits, manage your day, and find your rhythm — guilt-free.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0B0A14",
    theme_color: "#0B0A14",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/dashboard" },
      { name: "Talk to Aster", url: "/chat" },
    ],
  };
}
