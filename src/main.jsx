import React from "react";
import { createRoot } from "react-dom/client";
import { PunchCity } from "./PunchCity.jsx";
import "./styles.css";
import './comic.css';
import './marketing.css';

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PunchCity />
  </React.StrictMode>,
);
