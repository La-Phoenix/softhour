import type { Metadata, Viewport } from "next";
import { Allura, Bodoni_Moda, Montserrat, Playball } from "next/font/google";
import { SITE_URL } from "@/lib/constants";
import "./globals.css";

const display = Bodoni_Moda({ subsets: ["latin"], weight: ["500", "800"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });
const body = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });
const script = Playball({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });
const hand = Allura({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Soft Hour: thrift sleepwear & loungewear", template: "%s · Soft Hour" },
  description: "Thrift pyjamas, booty shorts, checkered lounge pants and more. Comfy, cute and affordable. Based in Sagamu, delivering across Nigeria.",
  applicationName: "Soft Hour", appleWebApp: { capable: true, title: "Soft Hour", statusBarStyle: "default" },
  openGraph: { title: "Soft Hour", description: "Softness you can feel, comfort you can live in.", images: ["/brand/logo.jpg"], type: "website", locale: "en_NG" },
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192" }, { url: "/icons/icon-512.png", sizes: "512x512" }], apple: "/icons/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#F9F0E3", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs before paint so the saved theme never flashes. Default is light.
const themeScript = `try{var t=localStorage.getItem("sh-theme")||"light";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.classList.add("js")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" data-theme="light" suppressHydrationWarning className={`${display.variable} ${body.variable} ${script.variable} ${hand.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
