import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: "variable",
  style: ["italic", "normal"],
  axes: ["opsz"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SMS Group | Capacity Planning",
  description:
    "An intelligent platform for production capacity planning, project management, resource allocation and operational analytics.",
  applicationName: "SMS Group Capacity Planning",
  openGraph: {
    title: "SMS Group | Capacity Planning",
    description:
      "An intelligent platform for production capacity planning, project management, resource allocation and operational analytics.",
    siteName: "SMS Group Capacity Planning",
    type: "website",
    images: [
      {
        url: "/sms-group-logo-vector.png",
        width: 887,
        height: 143,
        alt: "SMS Group Capacity Planning",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.className} ${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
