"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { useAuthModal } from "@/context/AuthModalContext";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/wow";

interface SignupProps {
  onSwitchToSignin?: () => void;
  onSuccess?: () => void;
}

export default function Signup({ onSwitchToSignin, onSuccess }: SignupProps) {
  const { setAuthSession } = useAuthModal();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!formData.email.trim()) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (formData.password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (!agreedToTerms) {
      setErrorMsg("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "Unable to register account.");
        return;
      }

      setAuthSession(data.user, data.access_token);
      if (onSuccess) onSuccess();
    } catch {
      setErrorMsg("Unable to reach registration server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-between py-3 md:py-[0.8vw]">
      {/* 1. Header Section with Website Branding */}
      <div className="text-center flex flex-col items-center">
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
          Create Your Account
        </h1>
        <p className="text-[clamp(12px,0.8vw,14px)] text-gray-500 mt-1 md:mt-[0.2vw]">
          Join The Wow World and explore extraordinary journeys
        </p>
      </div>

      {/* 2. Registration Form (Google Signup Disabled) */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col justify-center gap-2.5 md:gap-[0.7vw] mt-2 md:mt-[0.3vw]"
        noValidate
      >
        {errorMsg && (
          <div className="text-[clamp(11px,0.75vw,13px)] text-red-600 bg-red-50 border border-red-200 rounded-lg md:rounded-[0.6vw] px-3.5 md:px-[0.8vw] py-2 md:py-[0.45vw]">
            {errorMsg}
          </div>
        )}

        {/* Full Name */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.8vw] flex items-center pointer-events-none text-gray-400">
            <Icon icon="lucide:user" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
          </div>
          <input
            type="text"
            name="name"
            autoComplete="name"
            disabled={isLoading}
            value={formData.name}
            onChange={handleChange}
            placeholder="Full Name"
            required
            className="w-full pl-11 md:pl-[2.4vw] pr-3 md:pr-[0.8vw] py-2 md:py-[0.6vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.65vw] text-[clamp(12px,0.8vw,14px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
          />
        </div>

        {/* Email Address */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.8vw] flex items-center pointer-events-none text-gray-400">
            <Icon icon="codicon:mail" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
          </div>
          <input
            type="email"
            name="email"
            autoComplete="email"
            disabled={isLoading}
            value={formData.email}
            onChange={handleChange}
            placeholder="Email Address"
            required
            className="w-full pl-11 md:pl-[2.4vw] pr-3 md:pr-[0.8vw] py-2 md:py-[0.6vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.65vw] text-[clamp(12px,0.8vw,14px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
          />
        </div>

        {/* Password */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.8vw] flex items-center pointer-events-none text-gray-400">
            <Icon icon="ep:lock" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
          </div>
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="new-password"
            disabled={isLoading}
            value={formData.password}
            onChange={handleChange}
            placeholder="Password (min. 6 characters)"
            required
            className="w-full pl-11 md:pl-[2.4vw] pr-10 md:pr-[2.4vw] py-2 md:py-[0.6vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.65vw] text-[clamp(12px,0.8vw,14px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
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

        {/* Confirm Password */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-[0.8vw] flex items-center pointer-events-none text-gray-400">
            <Icon icon="ep:lock" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
          </div>
          <input
            type={showConfirmPassword ? "text" : "password"}
            name="confirmPassword"
            autoComplete="new-password"
            disabled={isLoading}
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Confirm Password"
            required
            className="w-full pl-11 md:pl-[2.4vw] pr-10 md:pr-[2.4vw] py-2 md:py-[0.6vw] bg-white border border-gray-200 rounded-xl md:rounded-[0.65vw] text-[clamp(12px,0.8vw,14px)] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF2D75] focus:ring-2 focus:ring-pink-100 transition-all disabled:opacity-60 shadow-xs"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute inset-y-0 right-0 pr-3 md:pr-[0.8vw] flex items-center text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
          >
            {showConfirmPassword ? (
              <Icon icon="lucide:eye-off" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
            ) : (
              <Icon icon="lucide:eye" className="w-[1.1vw] h-[1.1vw] min-w-[16px] min-h-[16px]" />
            )}
          </button>
        </div>

        {/* Terms Checkbox */}
        <label className="flex items-start gap-2 md:gap-[0.4vw] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="mt-[0.1vw] h-[0.9vw] w-[0.9vw] min-w-[14px] min-h-[14px] rounded-[0.2vw] border-gray-300 text-[#FF2D75] focus:ring-pink-200 cursor-pointer accent-[#FF2D75]"
          />
          <span className="text-[clamp(11px,0.72vw,13px)] text-gray-500 leading-tight">
            I agree to the{" "}
            <span className="text-[#FF2D75] font-medium hover:underline">Terms of Service</span>
            {" "}and{" "}
            <span className="text-[#FF2D75] font-medium hover:underline">Privacy Policy</span>
          </span>
        </label>

        {/* Submit Button */}
        <div>
          <button
            type="submit"
            disabled={isLoading || !formData.name || !formData.email || !formData.password || !formData.confirmPassword}
            className="w-full py-2.5 md:py-[0.7vw] px-3.5 md:px-[0.8vw] bg-gradient-to-r from-[#FF2D75] to-[#FF5E97] hover:from-[#e62066] hover:to-[#ff4785] active:opacity-95 text-white font-semibold text-[clamp(13px,0.85vw,15px)] rounded-xl md:rounded-[0.65vw] shadow-[0_0.3vw_1vw_rgba(255,45,117,0.35)] hover:shadow-[0_0.4vw_1.2vw_rgba(255,45,117,0.45)] transition-all flex items-center justify-center gap-2 md:gap-[0.4vw] disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <Icon icon="lucide:loader-2" className="w-4 h-4 md:w-[0.9vw] md:h-[0.9vw] animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <span>Create Account</span>
                <Icon icon="lucide:arrow-right" className="w-4 h-4 md:w-[0.9vw] md:h-[0.9vw]" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* 3. Footer Switcher */}
      <div className="text-center text-[clamp(12px,0.8vw,14px)] text-gray-500 pt-3 md:pt-[0.4vw]">
        Already have an Account ?{" "}
        <button
          type="button"
          onClick={onSwitchToSignin}
          className="font-semibold text-[#FF2D75] hover:text-[#e62066] hover:underline cursor-pointer"
        >
          Sign in
        </button>
      </div>
    </div>
  );
}
