import type { MetadataRoute } from "next"

// Lets a caregiver add the tool to a phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Refuge House Ready: Crisis Prevention and Decision Tool",
    short_name: "RH Ready",
    description: "Strategies, reminders and crisis steps for Refuge House foster parents and staff.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#5E3989",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
