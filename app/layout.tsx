import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Kabuk from "../components/Sidebar";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Jarvis — Konsol",
  description: "Jarvis-Qwen4 yerel web konsolu",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={inter.variable}>
      <body className="antialiased">
        <Kabuk>{children}</Kabuk>
      </body>
    </html>
  );
}