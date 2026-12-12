import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SMS Group",
  description: "SMS Group Capacity Planning and Production Management System.",
  applicationName: "SMS Group Capacity Planning",
  openGraph: {
    title: "SMS Group",
    description: "SMS Group Capacity Planning and Production Management System.",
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
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
