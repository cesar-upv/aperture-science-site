// Keep native focus trapping and Escape behavior until the exit finishes.
export function dismissDialog(dialog: HTMLDialogElement | null, close: () => void) {
  if (!dialog?.open || !dialog.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { close(); return }
  if (dialog.dataset.exiting) return
  dialog.dataset.exiting = "true"
  const end = dialog.classList.contains("shop-drawer") ? "translateX(100%)" : "translateY(7px) scale(.99)"
  const animation = dialog.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: end }], { duration: 135, easing: "ease-in" })
  animation.finished.then(() => {
    delete dialog.dataset.exiting
    if (dialog.isConnected && dialog.open) close()
  }, () => { delete dialog.dataset.exiting })
}
