"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Events" },
  { href: "/dienstleister", label: "Dienstleister" },
  { href: "/kunden", label: "Kunden" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1 text-sm font-medium">
      {links.map((link) => {
        const aktiv =
          link.href === "/"
            ? pathname === "/" || pathname.startsWith("/events")
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={aktiv ? "page" : undefined}
            className={
              aktiv
                ? "rounded-full bg-accent-soft px-4 py-1.5 text-accent"
                : "rounded-full px-4 py-1.5 text-muted transition hover:text-foreground"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
