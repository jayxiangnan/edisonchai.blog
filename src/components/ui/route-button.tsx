"use client";

import { useRouter } from "next/navigation";
import type { ButtonHTMLAttributes } from "react";

/** In-app list navigation without the browser's link destination preview. */
export function RouteButton({ href, className, onPointerEnter, onFocus, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { href: string }) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return <button onPointerEnter={(event) => { prefetch(); onPointerEnter?.(event); }} onFocus={(event) => { prefetch(); onFocus?.(event); }} type="button" {...props} className={`route-button${className ? ` ${className}` : ""}`} onClick={() => router.push(href)} />;
}
