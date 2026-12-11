import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GlobalChhanakya — SSC & Govt Exam Prep",
    short_name: "GlobalChhanakya",
    description:
      "Free AI-powered SSC CGL, CHSL, MTS, CPO & GD Current Affairs, Static GK, Daily 10 Quizzes, and Ask Chanakya mentor.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1120",
    theme_color: "#f59e0b",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
