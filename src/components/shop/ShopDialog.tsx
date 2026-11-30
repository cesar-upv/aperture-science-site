import { useEffect, useRef, type ReactNode } from "react"
import { useShop } from "../../store/ShopContext"
import { dismissDialog } from "../../utils/dialog-motion"
import ShopToast from "./ShopToast"

export default function ShopDialog({
  open,
  onClose,
  title,
  titleId,
  drawer = false,
  wide = false,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  titleId: string
  drawer?: boolean
  wide?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { registerModal } = useShop()

  useEffect(() => {
    if (!open) return
    return registerModal()
  }, [open, registerModal])

  useEffect(() => {
    const dialog = ref.current!
    if (!open) {
      if (dialog.open) dialog.close()
      return
    }
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    if (!dialog.open) dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus()
    }
  }, [open])

  useEffect(() => {
    if (open && ref.current?.open) {
      ref.current.querySelector<HTMLButtonElement>(".shop-close")?.focus()
    }
  }, [open, title])

  const dismiss = () => dismissDialog(ref.current, onClose)

  return (
    <dialog
      ref={ref}
      className={`shop-dialog${drawer ? " shop-drawer" : ""}${wide ? " shop-dialog-wide" : ""}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        dismiss()
      }}
      onClick={(event) => {
        if (event.target === ref.current) {
          const rect = ref.current!.getBoundingClientRect()
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            dismiss()
          }
        }
      }}
    >
      {open && (
        <>
          <header className="shop-dialog-head">
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="shop-close"
              aria-label={`Cerrar ${title.toLowerCase()}`}
              onClick={dismiss}
              autoFocus
            >
              ×
            </button>
          </header>
          {children}
          <ShopToast modal />
        </>
      )}
    </dialog>
  )
}
