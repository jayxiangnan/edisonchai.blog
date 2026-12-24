"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { href: "/news", label: "资讯" },
  { href: "/blog", label: "文章" },
  { href: "/reading", label: "阅读" },
  { href: "/projects", label: "项目" },
  { href: "/life", label: "足迹" },
  { href: "/about", label: "关于" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <Brand />
      <nav className={`nav ${open ? "is-open" : ""}`} aria-label="主导航">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            aria-current={pathname === link.href || pathname.startsWith(`${link.href}/`) ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
        <a href="/rss.xml" onClick={() => setOpen(false)}>RSS</a>
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        <button className="mobile-toggle icon-btn" onClick={() => setOpen(!open)} aria-label={open ? "关闭导航" : "打开导航"} aria-expanded={open}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
    </header>
  );
}
