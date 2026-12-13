import type { Metadata, Viewport } from "next";
import { HolidaySnowfall } from "@/components/holiday-effects";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClassHub — L’espace de ta promotion",
  description: "Cours, annonces, entraide et projets réunis dans un espace académique simple à utiliser.",
  applicationName: "ClassHub",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ClassHub",
  },
  icons: {
    icon: [
      { url: "/icons/classhub-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/classhub-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#20543f",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="holiday-theme">
        <HolidaySnowfall />
        <div className="holiday-content">{children}</div>
      </body>
    </html>
  );
}
