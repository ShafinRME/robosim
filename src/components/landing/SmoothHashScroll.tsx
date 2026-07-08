"use client";

import { useEffect } from "react";

// Native browser anchor-jump on initial page load is always instant,
// ignoring `scroll-behavior: smooth` — that CSS only applies to scrolls
// that happen after the page is already loaded. This component detects
// the URL hash after mount and manually smooth-scrolls to it instead,
// so cross-page nav links (e.g. /dashboard -> /landing#features) animate
// the same way as same-page hash clicks do.
export default function SmoothHashScroll() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const target = document.querySelector(hash);
    if (!target) return;

    // Slight delay ensures the landing page's own layout (images, Three.js
    // canvas, etc.) has settled before we measure scroll position —
    // scrolling too early can land short/long if content is still shifting.
    const timer = setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return null;
}
