"use client"

import { useEffect } from "react"

// Keeps the tool usable with a weak or lost signal once it has been opened.
// See public/sw.js. Nothing a person types is ever cached or sent.
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Not being able to register is not an error the reader needs to see.
    })
  }, [])
  return null
}
