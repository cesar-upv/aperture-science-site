import { createContext, useContext } from "react"
import type { Customer, Order, PaymentMethod, ShippingMethod, ShopState } from "./commerce"

export type SupportPanel = "orders" | "tracking" | "tickets" | "map" | "policies"
export type SupportView = { panel: SupportPanel; folio: string } | null

type ShopContextValue = {
  state: ShopState; count: number; cartOpen: boolean; setCartOpen: (open: boolean) => void; storageError: string;
  toast: { id: number; text: string } | null; notify: (text: string) => void;
  add: (id: string, quantity?: number) => boolean; quantity: (id: string, amount: number) => void; clear: () => void;
  applyCoupon: (code: string) => boolean; checkout: (customer: Customer, shipping: ShippingMethod, payment: PaymentMethod) => Order | null;
  support: SupportView; openSupport: (panel: SupportPanel, folio?: string) => void; closeSupport: () => void;
}

// Keep context identity stable when React refreshes the provider during local development.
export const ShopContext = createContext<ShopContextValue | null>(null)
export function useShop() {
  const value = useContext(ShopContext)
  if (!value) throw new Error("ShopProvider is required")
  return value
}
