import React from "react";
import { createRoot } from "react-dom/client";
import { PortfolioStory } from "./PortfolioStory.jsx";
import "./styles.css";
import './comic.css';
import './marketing.css';

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PortfolioStory />
  </React.StrictMode>,
);
