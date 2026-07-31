import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Calc Dima — космическая математика",
  description: "Мобильная игра для тренировки таблиц умножения и деления.",
  applicationName: "Calc Dima",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Calc Dima"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#080b24",
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
