import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Creative Hive | People over Algo.",
  description: "People over Algo. A workspace for Instagram strategy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
