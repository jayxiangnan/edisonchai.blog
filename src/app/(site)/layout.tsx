import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ParticleBackground } from "@/components/layout/particle-background";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ParticleBackground />
      <div className="shell">
        <SiteHeader />
        <main className="site-main">{children}</main>
        <SiteFooter />
      </div>
    </>
  );
}
