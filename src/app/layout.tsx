import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://quickoapp.vercel.app"),
  title: "Quicko BD.com — Bangladesh Online Shop",
  description: "Quicko BD.com online shopping in Bangladesh. Prices in BDT.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn"><body>{children}</body></html>;
}
