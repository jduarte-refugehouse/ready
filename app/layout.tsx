import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import "./globals.css"
import { RegisterServiceWorker } from "./register-sw"

// While the tool is a preview, search engines are asked not to list it.
// Change `robots` when Jeannie says the tool is in use.
export const metadata: Metadata = {
  title: "Crisis Prevention and Decision Tool (Preview) | Refuge House",
  description: "Preview, in testing. Strategies, reminders and crisis steps for Refuge House foster parents and staff.",
  applicationName: "Refuge House Ready",
  robots: { index: false, follow: false },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "RH Ready", statusBarStyle: "default" },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#5E3989",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  )
}
