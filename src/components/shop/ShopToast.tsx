import { useShop } from "../../store/ShopContext"

export default function ShopToast({ modal = false }: { modal?: boolean }) {
  const { toast } = useShop()
  return <div className={`shop-toast-region ${modal ? "shop-toast-dialog" : "shop-toast-page"}`} role="status" aria-live="polite" aria-atomic="true">
    {toast && <div key={toast.id} className="shop-toast is-visible">{toast.text}</div>}
  </div>
}
