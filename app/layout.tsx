
import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://gallery.nyotasprings.com";
const socialImage = {
  url: "/nyota-social-preview-v2.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Nyota Springs cream NS monogram and red star on forest green",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "The Gallery | Nyota Springs",
  description:
    "A visual journey through the rooms, landscapes and experiences of Nyota Springs.",

  icons: {
    icon: [
      {
        url: "/favicon.ico",
        sizes: "any",
      },
      {
        url: "/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: "/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },

  manifest: "/site.webmanifest",

  openGraph: {
    title: "Nyota Springs | The Gallery",
    description: "Stay close to the extraordinary.",
    type: "website",
    url: siteUrl,
    siteName: "Nyota Springs",
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nyota Springs | The Gallery",
    description: "Stay close to the extraordinary.",
    images: [socialImage],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://nyotasprings.com" />
        <link rel="dns-prefetch" href="https://nyotasprings.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
