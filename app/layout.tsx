import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Robeen Design Studio — Consultation Booking",
  description: "Appointment Booking Management System for Robeen Design Studio",
  icons: {
    icon: "/logo/robeen_design_studio_logo.jpg",
    shortcut: "/logo/robeen_design_studio_logo.jpg",
    apple: "/logo/robeen_design_studio_logo.jpg"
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
