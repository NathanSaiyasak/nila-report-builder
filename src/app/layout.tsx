import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { lineSeedSansTH } from "@/lib/fonts";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  variable: "--font-noto-fallback",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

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
      className={`${lineSeedSansTH.variable} ${notoSansThai.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
