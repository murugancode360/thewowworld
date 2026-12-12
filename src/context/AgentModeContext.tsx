"use client";

import React, { createContext, useContext, useState } from "react";

interface AgentModeContextType {
  isAgentMode: boolean;
  enterAgentMode: () => void;
  exitAgentMode: () => void;
  toggleAgentMode: () => void;
}

const AgentModeContext = createContext<AgentModeContextType | undefined>(undefined);

export function AgentModeProvider({ children }: { children: React.ReactNode }) {
  // Default to Agent Mode when opening the site
  const [isAgentMode, setIsAgentMode] = useState<boolean>(true);

  const enterAgentMode = () => setIsAgentMode(true);
  const exitAgentMode = () => setIsAgentMode(false);
  const toggleAgentMode = () => setIsAgentMode((prev) => !prev);

  return (
    <AgentModeContext.Provider
      value={{
        isAgentMode,
        enterAgentMode,
        exitAgentMode,
        toggleAgentMode,
      }}
    >
      {children}
    </AgentModeContext.Provider>
  );
}

export function useAgentMode() {
  const ctx = useContext(AgentModeContext);
  if (!ctx) throw new Error("useAgentMode must be used within an AgentModeProvider");
  return ctx;
}
