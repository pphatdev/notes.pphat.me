import type { Metadata, Viewport } from "next";
import { Kantumruy_Pro, Newsreader, Poppins, Source_Code_Pro } from "next/font/google";
import { OPEN_GRAPH, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/seo";
import "./globals.css";

// Self-hosted at build time by next/font, so the CSP's font-src 'self' holds.
// The pphat.me type: Poppins, with Kantumruy Pro for Khmer.
const sans = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins" });
const khmer = Kantumruy_Pro({ subsets: ["khmer"], weight: ["400", "500", "600", "700"], variable: "--font-kantumruy", preload: false });
// Editorial serif for headings (variable weight, with italics for the accent word).
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-newsreader" });
const mono = Source_Code_Pro({ subsets: ["latin"], weight: ["500"], variable: "--font-source-code-pro" });

// Public pages (home, /extension) are indexed; personal pages opt out with PRIVATE_ROBOTS.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  authors: [{ name: "LEAT Sophat", url: "https://pphat.me" }],
  creator: "LEAT Sophat",
  openGraph: { ...OPEN_GRAPH, title: SITE_TITLE, description: SITE_DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: ["/og.png"] },
  icons: {
    icon: [
      { url: "/logo/logo-light.png", media: "(prefers-color-scheme: light)" },
      { url: "/logo/logo-dark.png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: "/logo/logo-light.png",
  },
  formatDetection: { telephone: false, email: false, address: false },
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
