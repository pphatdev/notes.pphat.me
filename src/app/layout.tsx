import type { Metadata, Viewport } from "next";
import { Kantumruy_Pro, Newsreader, Poppins, Source_Code_Pro } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font, so the CSP's font-src 'self' holds.
// The pphat.me type: Poppins, with Kantumruy Pro for Khmer.
const sans = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins" });
const khmer = Kantumruy_Pro({ subsets: ["khmer"], weight: ["400", "500", "600", "700"], variable: "--font-kantumruy", preload: false });
// Editorial serif for headings (variable weight, with italics for the accent word).
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-newsreader" });
const mono = Source_Code_Pro({ subsets: ["latin"], weight: ["500"], variable: "--font-source-code-pro" });

export const metadata: Metadata = {
  title: { default: "Daily notes", template: "%s · Daily notes" },
  description: "Daily tasks and quick notes.",
  // Private app: keep it out of search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf6" },
    { media: "(prefers-color-scheme: dark)", color: "#171614" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${khmer.variable} ${serif.variable} ${mono.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
