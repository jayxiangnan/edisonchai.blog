"use client";

import { useRouter } from "next/navigation";
import type { ButtonHTMLAttributes } from "react";

/** In-app list navigation without the browser's link destination preview. */
export function RouteButton({ href, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { href: string }) {
  const router = useRouter();
  return <button type="button" {...props} className={`route-button${className ? ` ${className}` : ""}`} onClick={() => router.push(href)} />;
}
