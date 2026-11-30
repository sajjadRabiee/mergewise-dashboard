import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/martian-mono/standard.css";
import "./ui/tokens.css";
import { App } from "./app/App";
import { canonicalLocation } from "./lib/route";

// A path deep link (/reviews/41) becomes the app's hash route (/#reviews/41) before the first render.
const canonical = canonicalLocation(location.pathname, location.hash);
if (canonical) history.replaceState(null, "", canonical);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
