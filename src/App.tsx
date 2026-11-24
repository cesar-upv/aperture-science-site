import { useEffect, useState } from "react"
import { useLabMotion } from "./utils/useLabMotion"
import LabInterface from "./components/LabInterface"
import Navigation from "./components/Navigation"
import Hero from "./components/Hero"
import Product from "./components/Product"
import PortalDemo from "./components/PortalDemo"
import StrategySection from "./components/StrategySection"
import OrgSection from "./components/OrgSection"
import Facilities from "./components/Facilities"
import FAQ from "./components/FAQ"
import Footer from "./components/Footer"
import CustomerCare from "./components/CustomerCare"

export default function App() {
  useLabMotion()
  useEffect(() => {
    const target = decodeURIComponent(window.location.hash.slice(1))
    if (target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView())
  }, [])
  const [motion, setMotion] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onChange = () => setMotion(!preference.matches)
    preference.addEventListener("change", onChange)
    return () => preference.removeEventListener("change", onChange)
  }, [])
  return (
    <div className={`aperture-site ${motion ? "motion-on" : "motion-off"}`}>
      <LabInterface />
      <Navigation />
      <main id="contenido">
        <Hero />
        <div className="science-strip">
          <div className="marquee-belt">{Array.from({length:8},(_,i)=><div className="marquee-cell" key={i} aria-hidden={i ? true : undefined}>
            <span>LA CIENCIA NO SE DETIENE.</span><i className="marquee-mark" aria-hidden="true" /><span>USTED TAMPOCO.</span><i className="marquee-mark" aria-hidden="true" />
          </div>)}</div>
        </div>
        <Product />
        <PortalDemo />
        <StrategySection />
        <OrgSection />
        <Facilities />
        <FAQ />
        <CustomerCare />
      </main>
      <Footer />
    </div>
  )
}
