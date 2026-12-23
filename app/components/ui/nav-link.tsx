"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { siteConfig } from "@/app/lib/site-config";

/** The header link a path belongs to: articles other than About fall under the list. */
function sectionOf(path: string): string | null {
  if (path === "/") return "/";
  if (path === `/articles/${siteConfig.aboutSlug}`) return path;
  if (path === "/articles" || path.startsWith("/articles/")) return "/articles";
  if (path === "/admin" || path.startsWith("/admin/")) return "/admin";
  return null;
}

/**
 * A header link, grey until hovered; its own page is dark on a grey pill.
 * Phones show the icon alone, the label kept for screen readers. The icon is
 * an element: a component can't cross from the server.
 */
export function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const current = sectionOf(usePathname()) === href;

  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`flex items-center gap-2 rounded-full p-2.5 text-[13px] tracking-wider transition-colors sm:px-3.5 sm:py-1.5 [&>svg]:size-[18px] sm:[&>svg]:size-4 ${current ? "bg-gray-100 text-foreground" : "text-muted hover:text-foreground"}`}
    >
      {icon}
      <span className="sr-only sm:not-sr-only">{children}</span>
    </Link>
  );
}
