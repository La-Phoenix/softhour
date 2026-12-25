import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Soft Hour", short_name: "Soft Hour", description: "Thrift sleepwear & loungewear. Softness you can feel, comfort you can live in.",
    id: "/", start_url: "/?source=pwa", scope: "/", display: "standalone", orientation: "portrait",
    background_color: "#F9F0E3", theme_color: "#F9F0E3", lang: "en-NG", categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Shop", url: "/shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }, { name: "Track order", url: "/track", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }],
  };
}
