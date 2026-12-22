import { connection } from "next/server";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ParticleBackground } from "@/components/layout/particle-background";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await connection();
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
