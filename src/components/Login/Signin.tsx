"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { useAuthModal } from "@/context/AuthModalContext";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/wow";

interface SigninProps {
  onSwitchToSignup?: () => void;
  onSwitchToForgotPassword?: (email?: string) => void;
  onSuccess?: () => void;
}

export default function Signin({
  onSwitchToSignup,
  onSwitchToForgotPassword,
  onSuccess,
}: SigninProps) {
  const { setAuthSession } = useAuthModal();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [formData, setFormData] = useState({
    emailId: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleForgotPasswordClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onSwitchToForgotPassword) {
      onSwitchToForgotPassword(formData.emailId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!formData.emailId.trim() || !formData.password) {
      setErrorMsg("Please enter your email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.emailId.trim(),
          password: formData.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "Invalid email or password.");
        return;
      }

      setAuthSession(data.user, data.access_token);
      if (onSuccess) onSuccess();
    } catch {
      setErrorMsg("Unable to reach authentication server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-between py-3 md:py-[0.8vw]">
      {/* 1. Header Section with Website Branding */}
      <div className="text-center flex flex-col items-center">
        {/* Website Logo & Name */}
        <div className="flex items-center gap-2 md:gap-[0.4vw] mb-[0.6vh]">
          <div className="relative w-[2.2vw] h-[2.2vw] min-w-[28px] min-h-[28px]">
            <Image
              src="/navBar/logo.svg"
              alt="The Wow World Logo"
              fill
              className="object-contain drop-shadow-xs"
              priority
            />
          </div>
          <div className="flex flex-col text-xs md:text-[0.85vw] font-bold leading-none items-start">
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
              className="tracking-widest uppercase bg-clip-text text-transparent font-black mt-[1px]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #FC0780 0%, #FB352E 20%, #F6AB03 43%, #0DC36B 64%, #089889 84%, #04ACBF 100%)",
              }}
            >
              WOW WORLD
            </span>
          </div>
        </div>

        <h1 className="text-[clamp(19px,1.5vw,25px)] font-bold tracking-tight text-gray-900 uppercase leading-tight font-sans">
          WELCOME BACK
        </h1>
        <p className="text-[clamp(12px,0.8vw,14px)] text-gray-500 mt-1 md:mt-[0.2vw]">
          Sign in to continue to The Wow World
        </p>
      </div>

      {/* 2. Inputs Form */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col justify-center gap-3.5 md:gap-[1.1vw] mt-3 md:mt-[0.5vw]"
        noValidate
      >
        {errorMsg && (
          <div className="text-[clamp(11px,0.78vw,13px)] text-red-600 bg-red-50 border border-red-200 rounded-lg md:rounded-[0.6vw] px-3.5 md:px-[0.8vw] py-2 md:py-[0.45vw]">
            {errorMsg}
          </div>
        )}

        {/* Email Address */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.9vw] flex items-center pointer-events-none text-gray-400">
            <Icon icon="codicon:mail" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
          </div>
          <input
            type="email"
            name="emailId"
            autoComplete="email"
            disabled={isLoading}
            value={formData.emailId}
            onChange={handleChange}
            placeholder="Email Address"
            required
            className="w-full pl-11 md:pl-[2.6vw] pr-3 md:pr-[0.8vw] py-2.5 md:py-[0.7vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.7vw] text-[clamp(13px,0.82vw,15px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
          />
        </div>

        {/* Password */}
        <div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.9vw] flex items-center pointer-events-none text-gray-400">
              <Icon icon="ep:lock" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              disabled={isLoading}
              value={formData.password}
              onChange={handleChange}
              placeholder="Password"
              required
              className="w-full pl-11 md:pl-[2.6vw] pr-10 md:pr-[2.4vw] py-2.5 md:py-[0.7vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.7vw] text-[clamp(13px,0.82vw,15px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 md:pr-[0.8vw] flex items-center text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
            >
              {showPassword ? (
                <Icon icon="lucide:eye-off" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
              ) : (
                <Icon icon="lucide:eye" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
              )}
            </button>
          </div>

          <div className="flex justify-end pt-1.5 md:pt-[0.6vw]">
            <button
              type="button"
              onClick={handleForgotPasswordClick}
              disabled={isLoading}
              className="text-[clamp(12px,0.8vw,14px)] text-[#FF2D75] hover:text-[#e62066] font-semibold hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>
        </div>

        {/* 3. Sign In Button */}
        <div>
          <button
            type="submit"
            disabled={isLoading || !formData.emailId || !formData.password}
            className="w-full py-2.5 md:py-[0.7vw] px-3.5 md:px-[0.8vw] bg-gradient-to-r from-[#FF2D75] to-[#FF5E97] hover:from-[#e62066] hover:to-[#ff4785] active:opacity-95 text-white font-semibold text-[clamp(13px,0.88vw,15px)] rounded-xl md:rounded-[0.7vw] shadow-[0_0.3vw_1vw_rgba(255,45,117,0.35)] hover:shadow-[0_0.4vw_1.2vw_rgba(255,45,117,0.45)] transition-all flex items-center justify-center gap-2 md:gap-[0.5vw] disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <Icon icon="lucide:loader-2" className="w-4 h-4 md:w-[1vw] md:h-[1vw] animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <Icon icon="lucide:arrow-right" className="w-4 h-4 md:w-[1vw] md:h-[1vw]" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* 6. Footer Switcher */}
      <div className="text-center text-[clamp(12px,0.8vw,14px)] text-gray-500 pt-3 md:pt-[0.4vw]">
        Don't have an Account ?{" "}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="font-semibold text-[#FF2D75] hover:text-[#e62066] hover:underline cursor-pointer"
        >
          Sign up
        </button>
      </div>
    </div>
  );
}
