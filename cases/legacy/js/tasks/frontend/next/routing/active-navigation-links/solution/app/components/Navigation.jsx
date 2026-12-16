"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navigation() {
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Home", testId: "home-link" },
    {
      href: "/dashboard",
      label: "Dashboard",
      testId: "dashboard-link",
    },
  ];

  return (
    <nav data-testid="main-nav">
      {links.map((link) => {
        const isActive = pathname === link.href;

        return (
          <Link
            key={link.href}
            href={link.href}
            data-testid={link.testId}
            aria-current={isActive ? "page" : undefined}
            style={{
              fontWeight: isActive ? "bold" : "normal",
              textDecoration: isActive ? "underline" : "none",
              marginRight: "1rem",
            }}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
