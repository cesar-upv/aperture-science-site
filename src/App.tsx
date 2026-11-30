import { useEffect } from "react"
import { useSmoothScroll } from "./utils/useSmoothScroll"
import Navigation from "./components/Navigation"
import Hero from "./components/Hero"
import Product from "./components/Product"
import PortalDemo from "./components/PortalDemo"
import StrategySection from "./components/StrategySection"
import OrgSection from "./components/OrgSection"
import Facilities from "./components/Facilities"
import FAQ from "./components/FAQ"
import CustomerCare from "./components/CustomerCare"
import Footer from "./components/Footer"
import FloatingChat from "./components/FloatingChat"
import PortalTransition from "./components/PortalTransition"

export default function App() {
  useSmoothScroll()

  useEffect(() => {
    const target = decodeURIComponent(window.location.hash.slice(1))
    if (target && target !== "chat-atencion") {
      requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView())
    }
  }, [])

  return (
    <div className="aperture-site">
      <Navigation />
      <main id="contenido">
        <Hero />
        <Product />
        <PortalDemo />
        <StrategySection />
        <OrgSection />
        <Facilities />
        <FAQ />
        <CustomerCare />
      </main>
      <Footer />
      <FloatingChat />
      <PortalTransition />
    </div>
  )
}
