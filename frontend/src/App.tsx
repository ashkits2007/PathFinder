import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LandingPage } from "./components/LandingPage";
import { WorkspacePage } from "./components/WorkspacePage";
import { ApiDocsPage } from "./components/ApiDocsPage";
import type { ResearchMode } from "./types";

type Route = "landing" | "workspace" | "docs";

function readRoute(): Route {
  const path = window.location.pathname.toLowerCase();
  if (path === "/app" || path.startsWith("/app/") || window.location.hash === "#workspace") {
    return "workspace";
  }
  if (path === "/docs" || path.startsWith("/docs/")) return "docs";
  return "landing";
}

export function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [launchMode, setLaunchMode] = useState<ResearchMode>("git");

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const navigate = (next: Route, mode?: ResearchMode) => {
    if (mode) setLaunchMode(mode);
    setRoute(next);
    const targetPath = next === "workspace" ? "/app" : "/";
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, "", targetPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AnimatePresence mode="wait">
      {route === "landing" ? (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <LandingPage onLaunch={(mode) => navigate("workspace", mode)} />
        </motion.div>
      ) : route === "workspace" ? (
        <motion.div
          key="workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <WorkspacePage initialMode={launchMode} onGoHome={() => navigate("landing")} />
        </motion.div>
      ) : (
        <motion.div
          key="docs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <ApiDocsPage />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default App;
