// Keep native focus trapping and Escape behavior until the exit finishes.
export function dismissDialog(dialog: HTMLDialogElement | null, close: () => void) {
  if (!dialog?.open || !dialog.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    close()
    return
  }
  if (dialog.dataset.exiting) return
  dialog.dataset.exiting = "true"
  const isDrawer = dialog.classList.contains("shop-drawer")
  const end = isDrawer ? "translateX(100%)" : "translateY(6px) scale(0.97)"
  const animation = dialog.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: isDrawer ? 0.92 : 0, transform: end },
    ],
    {
      duration: isDrawer ? 220 : 160,
      easing: isDrawer
        ? "cubic-bezier(0.32, 0.72, 0, 1)"
        : "cubic-bezier(0.23, 1, 0.32, 1)",
    },
  )
  animation.finished.then(
    () => {
      delete dialog.dataset.exiting
      if (dialog.isConnected && dialog.open) close()
    },
    () => {
      delete dialog.dataset.exiting
    },
  )
}
