"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@iconify/react";
import { scrollToPageTop } from "@/components/SmoothScroll";
import { useAuthModal } from "@/context/AuthModalContext";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const pathname = usePathname();
  const { openAuthModal, user, logout } = useAuthModal();
  const { cartCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { name: "Home", href: "/" },
    { name: "About As", href: "/about" },
    { name: "Explore", href: "/explore" },
    { name: "Plan Trip", href: "/plan-trip" },
    { name: "Contact As", href: "/contact" },
  ];

  return (
    <header
      className={`w-full h-16 md:h-[7.5vh] bg-white text-zinc-800 flex items-center justify-between px-4 md:px-[3vw] shadow-md border-b border-zinc-100 sticky top-0 z-50 transition-[border-radius] duration-150 ${
        mobileMenuOpen ? "rounded-none md:rounded-b-[1.2vw]" : "rounded-b-2xl md:rounded-b-[1.2vw]"
      }`}
    >
      {/* Brand Logo & Title */}
      <Link
        href="/"
        onClick={() => {
          setMobileMenuOpen(false);
          scrollToPageTop(true);
        }}
        className="flex items-center gap-1.5 md:gap-[0.15vw] group cursor-pointer shrink-0"
      >
        <div className="relative w-10 h-10 md:w-[3.8vw] md:h-[3.8vw]">
          <Image
            src="/navBar/logo.svg"
            alt="The Wow World Logo"
            fill
            className="object-contain transition-transform duration-300 group-hover:scale-105"
            priority
          />
        </div>
        <div className="flex flex-col text-xs md:text-[0.95vw] font-bold leading-tight">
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
            className="tracking-widest bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(to right, #FC0780 0%, #FB352E 20%, #F6AB03 43%, #0DC36B 64%, #089889 84%, #04ACBF 100%)",
            }}
          >
            WOW WORLD
          </span>
        </div>
      </Link>

      {/* Desktop Navigation Links */}
      <nav className="hidden md:flex items-center gap-[3vw]">
        {navItems.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => scrollToPageTop(true)}
              className="flex items-center font-bold text-[1.02vw] transition-colors duration-200 group"
            >
              {isActive ? (
                <span
                  className="tracking-tight bg-clip-text text-transparent font-bold"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, #FC0780 0%, #FB352E 20%, #F6AB03 43%, #0DC36B 64%, #089889 84%, #04ACBF 100%)",
                  }}
                >
                  {item.name}
                </span>
              ) : (
                <span className="tracking-tight font-semibold text-zinc-800 group-hover:text-black">
                  {item.name}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Right Controls: Cart Icon, User Account & Mobile Menu */}
      <div className="flex items-center gap-2 md:gap-[0.8vw]">
        {/* Cart Icon Button */}
        <button
          type="button"
          onClick={openCart}
          className="relative flex items-center justify-center w-9 h-9 md:w-[2.4vw] md:h-[2.4vw] bg-zinc-50 hover:bg-pink-50/50 text-zinc-800 rounded-full border border-zinc-200 hover:border-pink-200 transition-all duration-200 shadow-xs cursor-pointer active:scale-95"
          aria-label="Open Travel Cart"
          title="Travel Cart"
        >
          <Icon icon="lucide:shopping-cart" className="w-4 h-4 md:w-[1.25vw] md:h-[1.25vw] text-zinc-700" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-[#FF2D75] text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-xs">
              {cartCount}
            </span>
          )}
        </button>

        {user ? (
          <div className="flex items-center gap-2 md:gap-[0.6vw] bg-white text-zinc-800 font-semibold px-3 py-1.5 md:px-[1vw] md:py-[0.55vh] rounded-full border border-pink-200 shadow-xs">
            <Icon
              icon="carbon:user-avatar-filled-alt"
              className="w-4 h-4 md:w-[1.5vw] md:h-[1.5vw] text-[#FF2D75]"
            />
            <span className="text-xs md:text-[0.9vw] font-semibold text-zinc-800 max-w-[90px] md:max-w-[10vw] truncate">
              {user.name}
            </span>
            <button
              type="button"
              onClick={logout}
              className="text-[11px] md:text-[0.8vw] text-[#FF2D75] hover:underline font-semibold pl-2 md:pl-[0.4vw] border-l border-zinc-200 cursor-pointer"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal("signin")}
            suppressHydrationWarning
            className="flex items-center gap-1.5 md:gap-[0.5vw] bg-white hover:bg-pink-50/50 text-[#FF2D75] font-semibold px-3 py-1.5 md:px-[1.2vw] md:py-[0.6vh] rounded-full border border-pink-200 hover:border-pink-300 transition-all duration-200 shadow-xs cursor-pointer active:scale-95"
          >
            <Icon
              icon="carbon:user-avatar-filled-alt"
              className="w-4 h-4 md:w-[1.6vw] md:h-[1.6vw] text-[#FF2D75]"
            />
            <span className="text-xs md:text-[0.95vw] tracking-wide font-semibold text-[#FF2D75]">
              <span className="hidden sm:inline">
                <span className="underline underline-offset-2">Login</span> &{" "}
                <span className="underline underline-offset-2">Register</span>
              </span>
              <span className="sm:hidden">Login</span>
            </span>
          </button>
        )}

        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden w-9 h-9 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          <Icon icon={mobileMenuOpen ? "lucide:x" : "lucide:menu"} className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-zinc-200 shadow-lg px-4 py-3 flex flex-col gap-1 z-50">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToPageTop(true);
                }}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-pink-50 text-[#FF2D75]"
                    : "text-zinc-800 hover:bg-zinc-50"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
