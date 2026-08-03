import type { Metadata } from "next";
import { lineSeedSansTH } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "NILA Report Builder",
  description: "Internal report generator for NILA Solutions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${lineSeedSansTH.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
