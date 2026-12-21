import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SMS Group | Capacity Planning",
    short_name: "SMS Capacity",
    description:
      "An intelligent platform for production capacity planning, project management, resource allocation and operational analytics.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#164E63",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
