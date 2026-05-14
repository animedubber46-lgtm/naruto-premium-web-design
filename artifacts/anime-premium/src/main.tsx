import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setAuthTokenGetter } from "@workspace/api-client-react";

// Wire up JWT token getter so all API calls include the auth header
setAuthTokenGetter(() => localStorage.getItem("authToken"));

createRoot(document.getElementById("root")!).render(<App />);
