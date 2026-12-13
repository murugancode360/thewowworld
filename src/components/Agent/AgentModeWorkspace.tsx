"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { useAgentMode } from "@/context/AgentModeContext";
import { useCart } from "@/context/CartContext";
import { useAuthModal } from "@/context/AuthModalContext";
import ChatCarousel, { CarouselCardItem } from "./ChatCarousel";
import ChatChart, { ChartData } from "./ChatChart";
import ChatList from "./ChatList";
import ChatDetailCard from "./ChatDetailCard";

interface UIPayload {
  layout?: "carousel" | "list" | "detail" | "chart_only";
  cards?: CarouselCardItem[];
  chart?: ChartData | null;
}

interface Message {
  id: string;
  role: "user" | "concierge";
  content: string;
  cartCount?: number;
  cartAction?: boolean;
  uiPayload?: UIPayload | null;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/wow";

const QUICK_PROMPTS = [
  {
    icon: "lucide:sparkles",
    title: "Tour Packages",
    desc: "Compare Dubai, Switzerland, Bali & Maldives",
    prompt: "What curated tour packages do you have?",
  },
  {
    icon: "lucide:compass",
    title: "Dubai Adventures",
    desc: "Top-rated thrills & luxury experiences",
    prompt: "Recommend 4 adventure attractions in Dubai",
  },
  {
    icon: "lucide:globe",
    title: "Global Hotspots",
    desc: "Explore iconic heritage & scenic destinations",
    prompt: "Recommend 4 heritage spots in India",
  },
  {
    icon: "lucide:shopping-bag",
    title: "My Travel Cart",
    desc: "Review items, quantities & cost breakdown",
    prompt: "What is currently inside my cart?",
  },
];

export default function AgentModeWorkspace() {
  const { isAgentMode, enterAgentMode, exitAgentMode } = useAgentMode();
  const { sessionId, cartCount, cartSummary, openCart, refreshCart } = useCart();
  const { user, openAuthModal, logout } = useAuthModal();

  const [threadSuffix, setThreadSuffix] = useState<string>("main");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeThreadId = `${sessionId}_${threadSuffix}`;

  useEffect(() => {
    if (isAgentMode) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isThinking, isAgentMode]);

  // Resume queued cart/booking prompt automatically right after login
  useEffect(() => {
    if (user && pendingPrompt) {
      const queued = pendingPrompt;
      setPendingPrompt(null);
      sendPrompt(queued, true);
    }
  }, [user, pendingPrompt]);

  const handleNewChat = () => {
    setMessages([]);
    setThreadSuffix(Date.now().toString(36));
    setIsMobileSidebarOpen(false);
  };

  const sendPrompt = async (customPrompt?: string, bypassAuthGate = false) => {
    const text = (customPrompt ?? input).trim();
    if (!text || isThinking) return;

    setIsMobileSidebarOpen(false);

    // Require login before adding to cart, booking, or checking out
    if (!bypassAuthGate && !user && /\b(add|book|reserve|checkout|buy)\b/i.test(text)) {
      setPendingPrompt(text);
      if (!customPrompt) setInput("");
      setMessages((prev) => [
        ...prev,
        { id: `u_${Date.now()}`, role: "user", content: text },
        {
          id: `auth_${Date.now()}`,
          role: "concierge",
          content:
            "Please sign in or register to add items to your cart—I will automatically complete your request once you're logged in.",
        },
      ]);
      openAuthModal("signin");
      return;
    }

    const userMsg: Message = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text,
    };

    if (!bypassAuthGate) {
      setMessages((prev) => [...prev, userMsg]);
    }
    if (!customPrompt) setInput("");
    setIsThinking(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          thread_id: activeThreadId,
          session_id: sessionId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Server error (${res.status})`);
      }

      const replyMsg: Message = {
        id: `c_${Date.now()}`,
        role: "concierge",
        content: data.reply || "Done.",
        cartCount: data.cart_items_count,
        cartAction: Boolean(data.cart_action),
        uiPayload: data.ui_payload || null,
      };

      setMessages((prev) => [...prev, replyMsg]);
      await refreshCart();
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "concierge",
          content: err?.message || "Unable to connect to the server right now.",
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendPrompt();
    }
  };

  const renderConciseText = (text: string) => {
    return text.split("\n").map((line, i) => {
      if (!line.trim()) return null;
      const bolded = line.replace(
        /\*\*(.*?)\*\*/g,
        '<strong class="text-white font-semibold">$1</strong>'
      );
      if (line.startsWith("- ") || line.startsWith("• ")) {
        return (
          <li
            key={i}
            className="ml-4 list-disc text-[#D4D4D8] my-0.5 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: bolded.slice(2) }}
          />
        );
      }
      return (
        <p
          key={i}
          className="text-[#E4E4E7] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: bolded }}
        />
      );
    });
  };

  if (!mounted) {
    return isAgentMode ? <div className="fixed inset-0 z-[9000] bg-[#09090B]" /> : null;
  }

  if (!isAgentMode) {
    return (
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-[9000]">
        <style>{`
          @keyframes wowRobotFloat {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-4px) rotate(-2deg); }
          }
          @keyframes wowRobotWave {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-16deg); }
            75% { transform: rotate(12deg); }
          }
          @keyframes wowRobotBlink {
            0%, 92%, 100% { transform: scaleY(1); }
            96% { transform: scaleY(0.1); }
          }
          .wow-robot-float {
            animation: wowRobotFloat 2.8s ease-in-out infinite;
          }
          .wow-robot-wave {
            transform-origin: 48px 34px;
            animation: wowRobotWave 2.2s ease-in-out infinite;
          }
          .wow-robot-eye {
            transform-origin: center;
            animation: wowRobotBlink 4s ease-in-out infinite;
          }
        `}</style>
        <button
          type="button"
          onClick={enterAgentMode}
          className="group flex items-center gap-2 sm:gap-2.5 pl-2.5 pr-4 sm:pl-3 sm:pr-5 py-1.5 sm:py-2 rounded-full bg-[#09090B] hover:bg-[#18181B] text-white border border-[#27272A] hover:border-[#FF2D75]/70 shadow-[0_12px_35px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
          aria-label="Ask Concierge"
        >
          <svg
            viewBox="0 0 64 64"
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 wow-robot-float drop-shadow-[0_4px_12px_rgba(255,45,117,0.35)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line x1="32" y1="8" x2="32" y2="16" stroke="#A1A1AA" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="32" cy="7" r="3.5" fill="#FF2D75" className="animate-pulse" />
            <rect x="14" y="16" width="36" height="26" rx="10" fill="#18181B" stroke="#E4E4E7" strokeWidth="2.2" />
            <rect x="9.5" y="24" width="4.5" height="10" rx="2.2" fill="#FF2D75" />
            <rect x="50" y="24" width="4.5" height="10" rx="2.2" fill="#FF2D75" />
            <rect x="19" y="21" width="26" height="14" rx="5" fill="#09090B" stroke="#27272A" strokeWidth="1.5" />
            <circle cx="26.5" cy="27.5" r="2.6" fill="#FBCFE8" className="wow-robot-eye" />
            <circle cx="37.5" cy="27.5" r="2.6" fill="#FBCFE8" className="wow-robot-eye" />
            <path d="M28 32C29.5 33.8 34.5 33.8 36 32" stroke="#FF85B3" strokeWidth="2" strokeLinecap="round" />
            <rect x="20" y="44" width="24" height="13" rx="6" fill="#18181B" stroke="#A1A1AA" strokeWidth="2" />
            <circle cx="32" cy="50.5" r="2.5" fill="#FF2D75" />
            <path d="M20 47C15 47 13 51 15 54" stroke="#E4E4E7" strokeWidth="2.4" strokeLinecap="round" />
            <g className="wow-robot-wave">
              <path d="M44 47C49 45 53 40 53 35" stroke="#FBCFE8" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="53" cy="34" r="2.3" fill="#FF2D75" />
            </g>
          </svg>

          <div className="flex flex-col items-start leading-tight">
            <span className="text-xs sm:text-sm font-bold tracking-wide bg-gradient-to-r from-white via-[#FBCFE8] to-[#FF85B3] bg-clip-text text-transparent">
              Ask ?
            </span>
            <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA] font-medium">
              Support
            </span>
          </div>
        </button>
      </div>
    );
  }

  const SidebarContent = () => (
    <div className="h-full flex flex-col justify-between p-4">
      <div className="space-y-6">
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white border border-[#27272A] text-xs font-medium transition-colors cursor-pointer"
        >
          <Icon icon="lucide:square-pen" className="w-4 h-4 text-[#A1A1AA]" />
          <span>New Conversation</span>
        </button>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#71717A] px-2 pb-1">
            Discover
          </p>
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => sendPrompt(item.prompt)}
              className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#18181B] text-[#A1A1AA] hover:text-white text-xs transition-colors cursor-pointer"
            >
              <Icon icon={item.icon} className="w-4 h-4 text-[#71717A] shrink-0" />
              <span className="truncate">{item.title}</span>
            </button>
          ))}
        </div>

        {/* Mobile-only Website & Account Quick Links */}
        <div className="md:hidden pt-4 border-t border-[#27272A] space-y-2">
          <button
            type="button"
            onClick={() => {
              setIsMobileSidebarOpen(false);
              exitAgentMode();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#141417] text-[#E4E4E7] border border-[#27272A] text-xs font-medium cursor-pointer"
          >
            <Icon icon="lucide:globe" className="w-4 h-4 text-[#A1A1AA]" />
            <span>Explore Website</span>
          </button>

          {user ? (
            <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#141417] border border-[#27272A] text-xs">
              <span className="font-medium text-white truncate">{user.name}</span>
              <button
                type="button"
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  logout();
                }}
                className="text-[#FF85B3] font-semibold cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsMobileSidebarOpen(false);
                openAuthModal("signin");
              }}
              className="w-full py-2.5 rounded-xl bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold cursor-pointer"
            >
              Login & Register
            </button>
          )}
        </div>
      </div>

      {/* Cart Summary */}
      <div className="pt-4 border-t border-[#27272A] space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-[0.15em] text-[10px] text-[#71717A]">
            Travel Cart
          </span>
          <span className="text-[#D4D4D8] font-medium">
            {cartCount} {cartCount === 1 ? "item" : "items"}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-[#71717A]">Subtotal</span>
          <span className="text-base font-semibold text-white">
            ₹{(cartSummary?.subtotal || 0).toLocaleString("en-IN")}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsMobileSidebarOpen(false);
            openCart();
          }}
          className="w-full py-2.5 rounded-xl bg-[#FF2D75] hover:bg-[#FC0780] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          Review & Checkout
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[9000] h-[100dvh] w-full bg-[#09090B] text-[#E4E4E7] flex flex-col overflow-hidden overscroll-none">
      {/* ChatGPT-Inspired Clean Top Bar (locked at top) */}
      <header className="h-14 sm:h-16 px-3.5 sm:px-6 bg-[#09090B]/95 backdrop-blur-md border-b border-[#1E1E22] flex items-center justify-between shrink-0 z-20">
        {/* Left: Mobile Drawer Button + Website Logo & Text */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="md:hidden w-9 h-9 rounded-xl hover:bg-[#18181B] flex items-center justify-center text-[#D4D4D8] cursor-pointer"
            aria-label="Open menu"
          >
            <Icon icon="lucide:panel-left" className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={exitAgentMode}
            className="flex items-center gap-2 group cursor-pointer text-left"
            title="Go to Website Home"
          >
            <div className="relative w-8 h-8 sm:w-9 sm:h-9">
              <Image
                src="/navBar/logo.svg"
                alt="The Wow World Logo"
                fill
                className="object-contain transition-transform duration-300 group-hover:scale-105"
                priority
              />
            </div>
            <div className="flex flex-col text-[10px] sm:text-xs font-bold leading-tight">
              <span
                className="tracking-widest uppercase bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #FC0780 0%, #FB352E 20%, #F6AB03 43%, #0DC36B 64%, #089889 84%, #04ACBF 100%)",
                }}
              >
                THE
              </span>
              <span
                className="tracking-widest uppercase bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #FC0780 0%, #FB352E 20%, #F6AB03 43%, #0DC36B 64%, #089889 84%, #04ACBF 100%)",
                }}
              >
                WOW WORLD
              </span>
            </div>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile New Chat Icon (like ChatGPT mobile header) */}
          <button
            type="button"
            onClick={handleNewChat}
            className="md:hidden w-9 h-9 rounded-full hover:bg-[#18181B] flex items-center justify-center text-[#D4D4D8] cursor-pointer"
            aria-label="New conversation"
            title="New Conversation"
          >
            <Icon icon="lucide:square-pen" className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={exitAgentMode}
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141417] hover:bg-[#1F1F24] text-[#D4D4D8] hover:text-white border border-[#27272A] text-xs font-medium transition-colors cursor-pointer"
          >
            <Icon icon="lucide:globe" className="w-3.5 h-3.5 text-[#A1A1AA]" />
            <span>Explore Website</span>
          </button>

          <button
            type="button"
            onClick={openCart}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#141417] hover:bg-[#1F1F24] text-[#D4D4D8] hover:text-white border border-[#27272A] text-xs font-medium transition-colors cursor-pointer"
            aria-label="Open Cart"
          >
            <Icon icon="lucide:shopping-bag" className="w-4 h-4 text-[#A1A1AA]" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="text-[11px] font-bold text-[#FF85B3]">({cartCount})</span>
            )}
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#141417] border border-[#27272A] text-xs">
              <Icon icon="carbon:user-avatar-filled-alt" className="w-4 h-4 text-[#A1A1AA]" />
              <span className="font-medium text-white max-w-[110px] truncate">{user.name}</span>
              <button
                type="button"
                onClick={logout}
                className="text-[#FF85B3] hover:text-[#FF2D75] font-medium pl-2.5 border-l border-[#27272A] cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="px-3.5 sm:px-4 py-1.5 rounded-full bg-[#FF2D75] hover:bg-[#FC0780] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="sm:hidden">Sign In</span>
              <span className="hidden sm:inline">Login & Register</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-[9500] bg-black/70 backdrop-blur-xs md:hidden flex"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <aside
            className="w-72 max-w-[82vw] h-full bg-[#0D0D10] border-r border-[#27272A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 bg-[#0D0D10] border-r border-[#1E1E22] flex-col shrink-0">
          <SidebarContent />
        </aside>

        {/* ChatGPT-Style Centered Conversation Stream */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#09090B] overflow-hidden">
          <div
            className="flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-6 md:px-8 py-5 sm:py-6"
            style={{ scrollbarColor: "#27272A #09090B", scrollbarWidth: "thin" }}
          >
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.length === 0 ? (
                <div className="py-8 sm:py-16 flex flex-col items-center text-center space-y-6 sm:space-y-8">
                  <div className="space-y-2.5 px-2">
                    <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-[#FF85B3] font-medium">
                      The Wow World Concierge
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-light tracking-tight text-white">
                      Where shall we{" "}
                      <span className="font-semibold bg-gradient-to-r from-[#FF2D75] to-[#FBCFE8] bg-clip-text text-transparent">
                        journey next
                      </span>
                      ?
                    </h1>
                    <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-md mx-auto leading-relaxed">
                      Explore curated packages, filter Dubai experiences, or add reservations directly to your cart.
                    </p>
                  </div>

                  {/* Mobile: Compact 2-col or scrollable chips; Desktop: 2x2 cards */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
                    {QUICK_PROMPTS.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => sendPrompt(item.prompt)}
                        className="text-left p-3 sm:p-4 rounded-2xl bg-[#141417] hover:bg-[#1C1C21] border border-[#27272A] hover:border-[#3F3F46] transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Icon
                            icon={item.icon}
                            className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#FF85B3] transition-colors shrink-0"
                          />
                          <span className="text-xs sm:text-sm font-semibold text-white truncate">
                            {item.title}
                          </span>
                        </div>
                        <p className="hidden sm:block text-xs text-[#71717A]">{item.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    {msg.role === "user" ? (
                      <div className="max-w-[85%] sm:max-w-[75%] rounded-3xl px-4 py-2.5 bg-[#27272A] text-white text-sm font-normal leading-relaxed">
                        {msg.content}
                      </div>
                    ) : (
                      /* ChatGPT-style clean assistant block with subtle icon */
                      <div className="w-full flex items-start gap-3">
                        <div className="hidden sm:flex w-7 h-7 rounded-full bg-[#18181B] border border-[#27272A] items-center justify-center shrink-0 mt-0.5">
                          <Icon icon="lucide:sparkles" className="w-3.5 h-3.5 text-[#FF85B3]" />
                        </div>

                        <div className="flex-1 min-w-0 text-sm space-y-2">
                          <div className="space-y-1.5">{renderConciseText(msg.content)}</div>

                          {msg.uiPayload?.layout === "detail" &&
                            msg.uiPayload.cards &&
                            msg.uiPayload.cards[0] && (
                              <ChatDetailCard item={msg.uiPayload.cards[0]} />
                            )}

                          {msg.uiPayload?.layout === "list" &&
                            msg.uiPayload.cards &&
                            msg.uiPayload.cards.length > 0 && (
                              <ChatList
                                items={msg.uiPayload.cards}
                                onAskDetails={(q) => sendPrompt(q)}
                              />
                            )}

                          {(msg.uiPayload?.layout === "carousel" || !msg.uiPayload?.layout) &&
                            msg.uiPayload?.cards &&
                            msg.uiPayload.cards.length > 0 && (
                              <ChatCarousel
                                cards={msg.uiPayload.cards}
                                onAskDetails={(q) => sendPrompt(q)}
                              />
                            )}

                          {msg.uiPayload?.chart && <ChatChart chart={msg.uiPayload.chart} />}

                          {msg.cartAction && typeof msg.cartCount === "number" && msg.cartCount > 0 && (
                            <div className="pt-2 flex items-center justify-between text-xs border-t border-[#1E1E22]">
                              <span className="text-[#A1A1AA]">
                                Cart updated ·{" "}
                                <span className="text-white font-semibold">{msg.cartCount}</span>{" "}
                                {msg.cartCount === 1 ? "item" : "items"}
                              </span>
                              <button
                                type="button"
                                onClick={openCart}
                                className="text-[#FF85B3] hover:text-[#FF2D75] font-semibold cursor-pointer"
                              >
                                Open Cart →
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}

              {/* Smooth 3-Dot Typing Animation */}
              {isThinking && (
                <div className="flex items-start gap-3">
                  <style>{`
                    @keyframes wowTypingDot {
                      0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
                      30% { transform: translateY(-5px); opacity: 1; }
                    }
                    .wow-typing-dot {
                      animation: wowTypingDot 1.2s ease-in-out infinite;
                    }
                  `}</style>
                  <div className="hidden sm:flex w-7 h-7 rounded-full bg-[#18181B] border border-[#27272A] items-center justify-center shrink-0 mt-0.5">
                    <Icon icon="lucide:sparkles" className="w-3.5 h-3.5 text-[#FF85B3]" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-[#141417] border border-[#27272A] flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full bg-[#D4D4D8] wow-typing-dot"
                      style={{ animationDelay: "0s" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-[#D4D4D8] wow-typing-dot"
                      style={{ animationDelay: "0.2s" }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-[#FF85B3] wow-typing-dot"
                      style={{ animationDelay: "0.4s" }}
                    />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          </div>

          {/* ChatGPT-Style Mobile-Friendly Bottom Composer + Mobile Explore Website Link */}
          <div className="px-3 sm:px-6 md:px-8 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#09090B] shrink-0">
            <div className="max-w-3xl mx-auto flex items-center gap-2.5 bg-[#141417] border border-[#27272A] focus-within:border-[#52525B] rounded-3xl pl-4 pr-2 py-2 shadow-xl transition-colors">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isThinking}
                placeholder="Message The Wow Concierge..."
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-white placeholder-[#71717A] focus:outline-none py-1 leading-normal"
              />
              <button
                type="button"
                onClick={() => sendPrompt()}
                disabled={!input.trim() || isThinking}
                className="w-9 h-9 rounded-full bg-[#FF2D75] hover:bg-[#FC0780] text-white flex items-center justify-center transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
                aria-label="Send message"
              >
                <Icon icon="lucide:arrow-up" className="w-4 h-4" />
              </button>
            </div>
            {/* Mobile quick Explore Website link below composer */}
            <div className="md:hidden flex justify-center mt-2">
              <button
                type="button"
                onClick={exitAgentMode}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA] hover:text-[#FBCFE8] transition-colors cursor-pointer py-0.5"
              >
                <Icon icon="lucide:globe" className="w-3.5 h-3.5 text-[#FF85B3]" />
                <span>Explore Website →</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
