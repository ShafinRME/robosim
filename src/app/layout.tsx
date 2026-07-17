import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL("https://robosim-bd.vercel.app"),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "RoboSim — Browser-Based Robot Arm Simulator",
    template: "%s | RoboSim",
  },
  description:
    "Free interactive 6-DOF robot arm simulator with forward/inverse kinematics, real-time dynamics, sensor simulation, and 10 guided tutorials. No installation required.",
  keywords: [
    "robot arm simulator",
    "inverse kinematics",
    "forward kinematics",
    "robotics education",
    "DH parameters",
    "ROS2 simulator",
    "robot kinematics tutorial",
    "Three.js robotics",
  ],
  authors: [{ name: "Md. Shafin Ahmed" }],
  icons: {
    icon: "/icon",
    apple: "/logo.png",
  },
  openGraph: {
    title: "RoboSim — Browser-Based Robot Arm Simulator",
    description:
      "Free interactive 6-DOF robot arm simulator with forward/inverse kinematics, real-time dynamics, and guided tutorials.",
    type: "website",
    siteName: "RoboSim",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "RoboSim — Browser-Based Robot Arm Simulator",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RoboSim — Browser-Based Robot Arm Simulator",
    description:
      "Free interactive 6-DOF robot arm simulator. No installation required.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
