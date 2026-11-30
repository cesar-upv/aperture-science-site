import { useCallback, useEffect, useRef, useState } from "react"
import App from "./App"
import { CatalogPage } from "./catalogo"
import FloatingChat from "./components/FloatingChat"
import PortalTransition, { type PortalDirection } from "./components/PortalTransition"
import ShopUI from "./components/shop/ShopUI"
import { ShopProvider } from "./store/ShopProvider"
import { useSmoothScroll } from "./utils/useSmoothScroll"

type RouteKind = "home" | "catalog"

type PendingNav = {
  route: RouteKind
  url: string
  hash: string
}

function routeFromPath(pathname: string): RouteKind {
  return pathname.toLowerCase().includes("catalogo") ? "catalog" : "home"
}

export default function SpaRoot() {
  const [route, setRoute] = useState<RouteKind>(() =>
    routeFromPath(window.location.pathname),
  )
  const [transitionDir, setTransitionDir] = useState<PortalDirection | null>(
    null,
  )
  const [routeAnnouncement, setRouteAnnouncement] = useState("")
  const pendingRef = useRef<PendingNav | null>(null)
  const pendingHashRef = useRef<string | null>(null)
  const navigatingRef = useRef(false)
  const isFirstRenderRef = useRef(true)

  useSmoothScroll(route)

  useEffect(() => {
    const isCatalog = route === "catalog"
    document.title = isCatalog
      ? "Catálogo | Aperture Science"
      : "Aperture Science | Más allá de lo posible"
    const metaDesc = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    )
    if (metaDesc) {
      metaDesc.content = isCatalog
        ? "Catálogo de productos y servicios de Aperture Science: dispositivos, seguridad, compuestos y soluciones corporativas."
        : "Aperture Science: tecnología de portales, investigación y desarrollo. Conoce nuestra estrategia, organización y compromiso con la innovación."
    }
  }, [route])

  const applyScrollTarget = useCallback((hash: string) => {
    const clean = decodeURIComponent(hash.replace(/^#/, ""))
    if (clean && clean !== "chat-atencion") {
      const el = document.getElementById(clean)
      if (el) {
        el.scrollIntoView({ behavior: "instant" as ScrollBehavior })
        return
      }
    }
    window.scrollTo(0, 0)
  }, [])

  // After SPA route commits to DOM, scroll cleanly to requested hash or top
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    const targetHash = pendingHashRef.current ?? window.location.hash
    pendingHashRef.current = null
    applyScrollTarget(targetHash)
    setRouteAnnouncement(
      route === "catalog"
        ? "Vista cambiada a Catálogo de Aperture Science."
        : "Vista cambiada a Inicio de Aperture Science.",
    )
  }, [route, applyScrollTarget])

  // Handle browser back/forward cleanly
  useEffect(() => {
    const onPopState = () => {
      const nextRoute = routeFromPath(window.location.pathname)
      pendingHashRef.current = window.location.hash
      setRoute((prev) => {
        if (prev === nextRoute) {
          applyScrollTarget(window.location.hash)
        }
        return nextRoute
      })
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [applyScrollTarget])

  // Intercept same-origin cross-route links (Inicio <-> Catálogo) for zero-reload SPA portal transition
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        navigatingRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        "a[href]",
      )
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return
      }

      const rawHref = anchor.getAttribute("href")
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) {
        return
      }

      let dest: URL
      try {
        dest = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      if (dest.origin !== window.location.origin) return

      const targetRoute = routeFromPath(dest.pathname)
      if (targetRoute === route) {
        // Same route with a hash (e.g. ./index.html#inicio while already on home)
        if (dest.hash) {
          event.preventDefault()
          window.history.pushState(null, "", dest.pathname + dest.search + dest.hash)
          const el = document.getElementById(decodeURIComponent(dest.hash.slice(1)))
          el?.scrollIntoView({ behavior: "smooth" })
        }
        return
      }

      event.preventDefault()
      const nextUrl = dest.pathname + dest.search + dest.hash

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.history.pushState(null, "", nextUrl)
        pendingHashRef.current = dest.hash
        setRoute(targetRoute)
        return
      }

      navigatingRef.current = true
      pendingRef.current = {
        route: targetRoute,
        url: nextUrl,
        hash: dest.hash,
      }
      setTransitionDir(targetRoute === "catalog" ? "to-catalog" : "to-home")
    }

    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [route])

  const handleMidpoint = useCallback(() => {
    const pending = pendingRef.current
    if (!pending) return
    window.history.pushState(null, "", pending.url)
    pendingHashRef.current = pending.hash
    setRoute(pending.route)
  }, [])

  const handleComplete = useCallback(() => {
    pendingRef.current = null
    navigatingRef.current = false
    setTransitionDir(null)
  }, [])

  return (
    <ShopProvider>
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {routeAnnouncement}
      </div>
      {route === "catalog" ? <CatalogPage /> : <App />}
      <ShopUI />
      <FloatingChat />
      <PortalTransition
        direction={transitionDir}
        onMidpoint={handleMidpoint}
        onComplete={handleComplete}
      />
    </ShopProvider>
  )
}
