import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Subnet 96 Dashboard",
  description: "Public read-only dashboard for Aliqi subnet 96 miner operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
