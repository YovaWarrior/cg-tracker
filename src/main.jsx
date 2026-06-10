import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./coach/coach.css";
import { initCoach } from "./coach/coach";

createRoot(document.getElementById("root")).render(<App />);
initCoach();
