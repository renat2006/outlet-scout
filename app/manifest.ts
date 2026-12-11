import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Outlet Scout",
    short_name: "Outlet Scout",
    description: "Field retail audit app for smartphone stores.",
    start_url: "/en",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#2453FF",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
