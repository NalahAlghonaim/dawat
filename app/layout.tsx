import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "دعوات | Invitations Studio",
  description: "استوديو دعوات للمناسبات. صمّم دعوتك وعدّل تفاصيلها.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar-SA" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
