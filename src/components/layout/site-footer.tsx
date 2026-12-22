import Link from "next/link";
import { getProfile } from "@/lib/database/profile";
import { Brand } from "./brand";

export function SiteFooter() {
  const site = getProfile();
  if (!site) return null;
  return (
    <footer className="site-footer">
      <div>
        <Brand />
        <small>{site.description}</small>
      </div>
      <div>
        <div className="footer-links">
          <Link href="/about">关于我</Link>
          <a href={`mailto:${site.email}`}>邮箱</a>
          <a href={site.github} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
          <a href="/rss.xml">RSS</a>
        </div>
        <small>© {new Date().getFullYear()} EdisonChai. All rights reserved.</small>
      </div>
    </footer>
  );
}
