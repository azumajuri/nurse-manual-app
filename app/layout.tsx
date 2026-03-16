import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "看護マニュアル整形ツール",
  description: "看護マニュアルの文章を整形するWebアプリ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
