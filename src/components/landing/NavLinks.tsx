"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { label: "Features", href: "/landing#features" },
  { label: "Benchmark", href: "/landing#benchmark" },
  { label: "Pricing", href: "/landing#pricing" },
  { label: "Research", href: "/landing#research" },
];

interface NavLinksProps {
  tutorialsHref: string;
}

export default function NavLinks({ tutorialsHref }: NavLinksProps) {
  const pathname = usePathname();
  const allLinks = [
    ...LINKS.slice(0, 2),
    { label: "Tutorials", href: tutorialsHref },
    ...LINKS.slice(2),
  ];

  return (
    <div
      className="nav-center"
      style={{ display: "flex", alignItems: "center", gap: 4 }}
    >
      {allLinks.map((link) => {
        // Active only for real page routes (e.g. /tutorials), not hash
        // anchors on /landing — hash sections can't be reliably matched to
        // pathname without scroll-position tracking, which is out of scope
        // for a simple nav highlight.
        const isActive = !link.href.includes("#") && pathname === link.href;

        return (
          <Link
            key={link.label}
            href={link.href}
            className="nav-link"
            style={{
              position: "relative",
              fontSize: 14,
              padding: "8px 14px",
              borderRadius: 8,
              color: isActive ? "#fff" : "rgba(255,255,255,0.62)",
              background: isActive ? "rgba(127,119,221,0.14)" : "transparent",
              textDecoration: "none",
              fontWeight: 500,
              transition: "color 0.2s ease, background 0.2s ease",
            }}
          >
            {link.label}
          </Link>
        );
      })}

      <style>{`
        .nav-link::after {
          content: '';
          position: absolute;
          left: 14px;
          right: 14px;
          bottom: 2px;
          height: 2px;
          border-radius: 2px;
          background: linear-gradient(90deg, #7F77DD, #378ADD);
          transform: scaleX(0);
          transform-origin: center;
          transition: transform 0.25s ease;
        }
        .nav-link:hover {
          color: #fff !important;
          background: rgba(255,255,255,0.04) !important;
        }
        .nav-link:hover::after {
          transform: scaleX(1);
        }
      `}</style>
    </div>
  );
}
