import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ClassHub — L’espace de ta promotion",
    short_name: "ClassHub",
    description:
      "Cours, annonces, entraide et projets réunis dans un espace académique simple à utiliser.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f6f4",
    theme_color: "#18385a",
    icons: [
      {
        src: "/icons/classhub-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/classhub-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
