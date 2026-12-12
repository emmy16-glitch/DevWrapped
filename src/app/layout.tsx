import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const siteOrigin = process.env.PUBLIC_URL || process.env.URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "DevWrapped 2026 — Your year in code, reimagined",
  description: "Turn your real GitHub activity into an illustrated January–December journey. Connect GitHub or paste a public profile.",
  openGraph: {
    title: "DevWrapped 2026 — your year in code",
    description: "Discover the projects, skills and moments that shaped your developer year.",
    images: ["/social-preview.png"],
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#2f8cf5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fredoka.variable}>
      <body>{children}</body>
    </html>
  );
}
