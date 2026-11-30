// Keep native focus trapping and Escape behavior until the exit finishes,
// animating both the dialog and its ::backdrop in lockstep with fill: "forwards"
// and closing synchronously before canceling so neither flashes back.
export function dismissDialog(
  dialog: HTMLDialogElement | null,
  close: () => void,
) {
  if (
    !dialog?.open ||
    !dialog.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    close()
    return
  }
  if (dialog.dataset.exiting) return
  dialog.dataset.exiting = "true"
  const isDrawer = dialog.classList.contains("shop-drawer")
  const duration = isDrawer ? 220 : 170
  const easing = isDrawer
    ? "cubic-bezier(0.32, 0.72, 0, 1)"
    : "cubic-bezier(0.23, 1, 0.32, 1)"
  const end = isDrawer ? "translateX(100%)" : "translateY(6px) scale(0.97)"

  const animation = dialog.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: end },
    ],
    { duration, easing, fill: "forwards" },
  )

  let backdropAnimation: Animation | null = null
  try {
    backdropAnimation = dialog.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration, easing, fill: "forwards", pseudoElement: "::backdrop" },
    )
  } catch {
    backdropAnimation = null
  }

  animation.finished.then(
    () => {
      delete dialog.dataset.exiting
      if (dialog.isConnected && dialog.open) {
        dialog.close()
      }
      animation.cancel()
      backdropAnimation?.cancel()
      close()
    },
    () => {
      delete dialog.dataset.exiting
      animation.cancel()
      backdropAnimation?.cancel()
    },
  )
}
