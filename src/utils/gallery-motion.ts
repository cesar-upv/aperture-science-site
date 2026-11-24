export const canAnimate = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches

export function imageTransfer(
  image: HTMLElement | null,
  from: DOMRect | undefined,
  reverse = false,
) {
  if (!canAnimate() || !image || !from?.width) return
  const to = image.getBoundingClientRect()
  if (!to.width || !to.height) return
  const dx = from.left + from.width / 2 - to.left - to.width / 2
  const dy = from.top + from.height / 2 - to.top - to.height / 2
  const small = {
    transform: `translate(${dx}px,${dy}px) scale(${from.width / to.width},${from.height / to.height})`,
    opacity: 0.68,
  }
  const large = { transform: "none", opacity: 1 }
  return image.animate(reverse ? [large, small] : [small, large], {
    duration: reverse ? 220 : 440,
    easing: "cubic-bezier(.18,.76,.19,1)",
    fill: "backwards",
  })
}

// Use a top-layer image for the shared element, so the native dialog's
// clipping boundary cannot cut off the part of the path above the card.
const imageFlights=new WeakMap<HTMLElement,()=>void>()

export function flyProduct(
  source: HTMLElement | null,
  destination: HTMLElement | null,
  back = false,
) {
  if (!source || !destination || !canAnimate()) return
  const img = (root: HTMLElement) =>
    root instanceof HTMLImageElement ? root : root.querySelector("img")
  const from = source.getBoundingClientRect(),
    to = destination.getBoundingClientRect()
  const thumb = img(source),
    target = img(destination)
  if (
    !thumb ||
    !target ||
    !from.width ||
    !to.width ||
    from.bottom <= 0 || from.right <= 0 || from.left >= innerWidth ||
    from.top >= innerHeight
  )
    return
  const copy = document.createElement("div")
  if (!("showPopover" in copy)) return imageTransfer(destination, from, back)
  copy.setAttribute("popover", "manual")
  copy.setAttribute("aria-hidden", "true")
  copy.className = "product-flight"
  const artwork = (back ? target : thumb).cloneNode(false) as HTMLImageElement
  artwork.alt = ""
  copy.append(artwork)
  Object.assign(copy.style, {
    width: to.width + "px",
    height: to.height + "px",
    top: to.top + "px",
    left: to.left + "px",
  })
  document.body.append(copy)
  copy.showPopover()
  const miniature = {
    transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`,
    opacity: 0.93,
  }
  const imageLayer=target.closest<HTMLElement>(".inspection,.bundle-art") ?? target
  imageFlights.get(imageLayer)?.()
  const visibleStyle=imageLayer.style.visibility
  imageLayer.style.visibility="hidden"
  const expanded = { transform: "none", opacity: 1 }
  const fx = copy.animate(
    back ? [expanded, miniature] : [miniature, expanded],
    { duration: back ? 230 : 420, easing: "cubic-bezier(.24,.74,.26,1)" },
  )
  const restore=()=>{imageLayer.style.visibility=visibleStyle;copy.remove();imageFlights.delete(imageLayer)}
  imageFlights.set(imageLayer,restore)
  const finish=()=>{
    if(imageFlights.get(imageLayer)!==restore)return
    restore()
    if(!back && destination.isConnected) {
      const rim=document.createElement("i");rim.className="gallery-handoff";rim.setAttribute("aria-hidden","true");destination.append(rim)
      const pulse=rim.animate([{opacity:.95,scale:".8"},{opacity:0,scale:"1.24"}],{duration:320,easing:"ease-out"})
      pulse.finished.then(()=>rim.remove(),()=>rim.remove())
    }
  }
  fx.finished.then(finish,finish)
  return fx
}

export function teleportToCart(button: HTMLElement, source: string) {
  if (!canAnimate()) return
  const cart = document.querySelector<HTMLElement>(".shop-cart-button")
  if (!cart) return
  const start = button.getBoundingClientRect(),
    end = cart.getBoundingClientRect()
  const particle = document.createElement("div")
  particle.className = "cart-transfer"
  particle.setAttribute("aria-hidden", "true")
  const img = new Image()
  img.src = source
  img.alt = ""
  particle.append(img)
  // A manual popover keeps the trajectory visible above native modal dialogs.
  const layer = "showPopover" in particle
  if (layer) particle.setAttribute("popover", "manual")
  document.body.append(particle)
  if (layer) particle.showPopover()
  const x = start.left + start.width / 2 - 22,
    y = start.top + start.height / 2 - 22
  const tx = end.left + end.width / 2 - 22,
    ty = end.top + end.height / 2 - 22
  const effect = particle.animate(
    [
      { transform: `translate(${x}px,${y}px) scale(.25)`, opacity: 0.1 },
      {
        transform: `translate(${x}px,${y - 34}px) scale(1)`,
        opacity: 1,
        offset: 0.18,
      },
      { transform: `translate(${tx}px,${ty}px) scale(.25)`, opacity: 0.2 },
    ],
    { duration: 540, easing: "cubic-bezier(.2,.65,.3,1)" },
  )
  effect.onfinish = () => {
    particle.remove()
    cart.animate([{ scale: "1" }, { scale: "1.09" }, { scale: "1" }], {
      duration: 270,
    })
  }
  effect.oncancel = () => particle.remove()
}
