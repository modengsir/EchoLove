import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EchoLove 回声爱人",
  description: "他没空说的爱，AI替他说给你听"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
