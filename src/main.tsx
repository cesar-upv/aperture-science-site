import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import { ShopProvider } from "./store/ShopProvider"
import ShopUI from "./components/shop/ShopUI"
import "./index.css"
import "./styles/aperture.css"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ShopProvider>
      <App />
      <ShopUI />
    </ShopProvider>
  </React.StrictMode>,
)
