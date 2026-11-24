import { useEffect } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

gsap.registerPlugin(ScrollTrigger)
export function useLabMotion() {
  useEffect(() => {
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const scroll = new Lenis({
        lerp: 0.15,
        smoothWheel: true,
        syncTouch: false,
        prevent: (node) =>
          !!node.closest(
            "dialog,.care-chat-log,textarea,select,[data-lenis-prevent]",
          ),
        virtualScroll: () => !document.querySelector("dialog[open]"),
      })
      scroll.on("scroll", ScrollTrigger.update)
      const tick = (t: number) => scroll.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.to(".reading-progress",{scaleX:1,ease:"none",scrollTrigger:{start:0,end:"max",scrub:true}})
      const connections=document.querySelector(".org-branches")
      if(connections)gsap.fromTo(connections,{"--org-links":0},{"--org-links":1,duration:.7,ease:"power2.out",scrollTrigger:{trigger:connections,start:"top 95%",once:true}})
      for (const heading of document.querySelectorAll(
        "main h2,.hero-edition,.catalog-eyebrow",
      )) {
        gsap.from(heading, {
          clipPath: "inset(0% 0% 85% 0%)",
          y: 12,
          duration: 0.54,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger: heading, start: "top 97%", once: true },
        })
      }
      ScrollTrigger.batch(
        ".feature-row,.philosophy-statement,.company-card,.care-channel,.facility-card,.offer-tile,.org-node",
        {
          once: true,
          start: "top 97%",
          onEnter: (items) =>
            gsap.from(items, {
              y: 18,
              opacity: 0.25,
              duration: 0.52,
              stagger: 0.045,
              clearProps: "transform,opacity",
              overwrite: "auto",
            }),
        },
      )
      for (const line of document.querySelectorAll(
        ".section-label .label-line,.product-details,.story-side",
      )) {
        if (line.matches(".label-line"))
          gsap.from(line, {
            scaleX: 0.04,
            transformOrigin: "left",
            scrollTrigger: {
              trigger: line,
              start: "top 94%",
              end: "top 66%",
              scrub: 0.35,
            },
          })
        else
          gsap.fromTo(
            line,
            { "--chapter-progress": 0 },
            {
              "--chapter-progress": 1,
              scrollTrigger: {
                trigger: line,
                start: "top 85%",
                end: "bottom 40%",
                scrub: 0.25,
              },
            },
          )
      }
      for (const image of document.querySelectorAll(
        ".strategy-cover-image,.panorama-window img,.strategy-card-photo img",
      )) {
        gsap.fromTo(
          image,
          { yPercent: -2 },
          {
            yPercent: 2,
            scrollTrigger: {
              trigger: image.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          },
        )
      }
      const restore: (() => void)[] = []
      for (const element of document.querySelectorAll<HTMLElement>(
        ".company-metric,.catalog-hero-facts dd,.hero-facts strong",
      )) {
        const final = element.textContent || "",
          value = final.match(/\d+/)
        if (!value) continue
        const state = { n: 0 }
        restore.push(() => {
          element.textContent = final
        })
        gsap.to(state, {
          n: Number(value[0]),
          duration: 0.82,
          ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 98%", once: true },
          onUpdate: () => {
            element.textContent = final.replace(
              value[0],
              String(Math.round(state.n)).padStart(value[0].length, "0"),
            )
          },
        })
      }
      const belt = document.querySelector<HTMLElement>(".marquee-belt")
      let offset = 0,
        velocity = 0,
        direction = 1,
        width = 0,
        beltVisible = false
      const observer = belt
        ? new IntersectionObserver(([entry]) => {
            beltVisible = entry.isIntersecting
          })
        : null
      const resize = belt
        ? new ResizeObserver(() => {
            width = belt.firstElementChild?.getBoundingClientRect().width || 0
          })
        : null
      if (belt) {
        observer?.observe(belt)
        resize?.observe(belt)
      }
      scroll.on("scroll", ({ velocity: v }) => {
        if (Math.abs(v) > 0.12) {
          direction = Math.sign(v)
          velocity = Math.min(5, Math.abs(v) * 0.1)
        }
      })
      const marquee = (_: number, delta: number) => {
        if (!belt || !width || !beltVisible) return
        velocity *= 0.96
        offset =
          (offset +
            direction * Math.min(50, delta) * (0.027 + velocity * 0.03) +
            width) %
          width
        belt.style.transform = `translate3d(${-offset}px,0,0)`
        belt.style.setProperty("--spin", offset * 0.65 + "deg")
      }
      if (belt) gsap.ticker.add(marquee)
      const refresh = () => ScrollTrigger.refresh()
      window.addEventListener("load", refresh)
      return () => {
        window.removeEventListener("load", refresh)
        observer?.disconnect()
        resize?.disconnect()
        gsap.ticker.remove(tick)
        gsap.ticker.remove(marquee)
        scroll.destroy()
        restore.forEach((fn) => fn())
        belt?.style.removeProperty("transform")
      }
    })
    return () => media.revert()
  }, [])
}
