"use client";

import React, { useEffect } from "react";
import Navbar from "@/app/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import { AuthModal } from "@/components/Login";
import CartDrawer from "@/components/Cart/CartDrawer";
import AgentModeWorkspace from "@/components/Agent/AgentModeWorkspace";
import { useAgentMode } from "@/context/AgentModeContext";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isAgentMode } = useAgentMode();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isAgentMode) {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }
    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [isAgentMode]);

  return (
    <>
      {!isAgentMode && (
        <SmoothScroll>
          <Navbar />
          <main id="main-content" className="flex-1 -mt-[2vh] flex flex-col relative w-full">
            {children}
          </main>
          <Footer />
        </SmoothScroll>
      )}
      <AgentModeWorkspace />
      <CartDrawer />
      <AuthModal />
    </>
  );
}
