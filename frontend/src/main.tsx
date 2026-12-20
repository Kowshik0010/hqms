import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// PrimeReact
import { PrimeReactProvider } from "primereact/api";
import "primeicons/primeicons.css";
import { ptConfig } from "../theme_config.ts";

import "./index.css";
import App from "./App.tsx";


createRoot(document.getElementById("root")!).render(
  <PrimeReactProvider value={{ unstyled: true, pt: ptConfig, ripple: true }}>
    <StrictMode>
      <App />
    </StrictMode>
  </PrimeReactProvider>,
);
