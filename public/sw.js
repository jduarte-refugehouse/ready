// Service worker for the Crisis Prevention and Decision Tool.
//
// Purpose: once a phone has opened the tool, it keeps working with a weak or
// lost signal. It stores the tool's own pages and files only. It never stores
// or sends anything a person types.
//
// Rules:
// - Pages: try the network first, so a fix reaches people at once; fall back
//   to the stored copy when there is no signal.
// - Built files under /_next/static/ never change once published (their names
//   change instead), so the stored copy is used first.
// - Anything from another site (the outside "More information" pages) is left
//   alone.

const CACHE = "ready-v2"
const PAGES = ["/", "/sheet", "/walk"]

// A page is stored under its own path; anything else is the tool itself.
const pageKey = (pathname) => (PAGES.includes(pathname) ? pathname : "/")

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PAGES))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Built files: stored copy first.
  if (url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // Pages: network first, stored copy when offline. A link to a screen
  // (?go=...) is the same page, so the stored "/" answers it.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(pageKey(url.pathname), copy))
          }
          return response
        })
        .catch(() => caches.match(pageKey(url.pathname))),
    )
  }
})
