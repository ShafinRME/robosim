import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/landing", "/auth/login", "/auth/signup"],
        disallow: [
          "/dashboard",
          "/simulation",
          "/tutorials",
          "/payment",
          "/api",
          "/auth/forgot-password",
        ],
      },
    ],
    sitemap: "https://robosim.vercel.app/sitemap.xml",
  };
}
