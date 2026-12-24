import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://quickoapp.vercel.app"),
  title: "Quicko BD.com | Luxury Online Shopping in Bangladesh",
  description: "Shop fashion, beauty, jewellery and everyday essentials online at Quicko BD.com. Premium products, BDT pricing and delivery across Bangladesh.",
  keywords: ["quickbd.com", "Quicko BD.com", "online shopping Bangladesh", "Bangladesh online shop", "fashion shop Bangladesh", "beauty products Bangladesh"],
  applicationName: "Quicko BD.com",
  authors: [{ name: "Quicko BD.com" }],
  creator: "Quicko BD.com",
  publisher: "Quicko BD.com",
  alternates: { canonical: "https://quickoapp.vercel.app/" },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    url: "https://quickoapp.vercel.app/",
    siteName: "Quicko BD.com",
    title: "Quicko BD.com | Luxury Online Shopping in Bangladesh",
    description: "Premium fashion, beauty, jewellery and everyday essentials delivered across Bangladesh.",
  },
  twitter: {
    card: "summary",
    title: "Quicko BD.com | Luxury Online Shopping in Bangladesh",
    description: "Premium online shopping in Bangladesh with Quicko BD.com.",
  },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn"><body>{children}</body></html>;
}
