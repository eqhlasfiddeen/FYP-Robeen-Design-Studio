import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Robeen Design Studio — Consultation Booking",
  description: "Appointment Booking Management System for Robeen Design Studio",
  icons: {
    icon: [{ url: "/favicon-circle.png", type: "image/png" }],
    shortcut: "/favicon-circle.png",
    apple: "/favicon-circle.png"
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
