import React from "react";
import { createRoot } from "react-dom/client";
import { RongawiExplorer } from "../src/explorer/RongawiExplorer";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <RongawiExplorer />
    </React.StrictMode>,
  );
}
