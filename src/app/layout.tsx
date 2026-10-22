import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quicko.com — Bangladesh Online Shop",
  description: "Quicko.com online shopping in Bangladesh. Prices in BDT.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn"><body>{children}</body></html>;
}