import { Providers } from "@/components/Providers";
import { Header, TabBar } from "@/components/Chrome";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { RegisterSW } from "@/components/RegisterSW";
import { InstallPrompt } from "@/components/InstallPrompt";
import { getSettings } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <Providers>
      <a href="#main" className="skip">Skip to content</a>
      <svg className="grain" width="100%" height="100%" aria-hidden><filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .2 0 0 0 0 .2 0 0 0 .55 0" /></filter><rect width="100%" height="100%" filter="url(#gr)" /></svg>
      <Header />
      <main id="main">{children}</main>
      <Footer whatsapp={s.whatsapp} />
      <TabBar /><CartDrawer /><InstallPrompt /><RegisterSW />
    </Providers>
  );
}
