import React from "react";

interface MediBricksLogoProps {
  className?: string;
  variant?: "default" | "icon-only" | "text-only";
  size?: "sm" | "md" | "lg";
  /** @deprecated */
  heartColor?: string;
  /** @deprecated */
  textColor?: string;
  /** @deprecated */
  showText?: boolean;
  /** @deprecated */
  ecgColor?: "auto" | "white" | "text";
}

const RED = "#E63946";
const NAVY = "#1D4ED8";
const GOLD = "#F4B942";

const HEIGHT = { sm: 30, md: 38, lg: 46 };
const TEXT = { sm: "text-base", md: "text-lg", lg: "text-xl" };

function HeartIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 28"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <path
        d="M11,23 C11,23 3,16 3,9.5 C3,4.5 6.5,1 11,1 C12.8,1 14,1.8 14.5,3.2 C15,1.8 16.2,1 18,1 C22.5,1 26,4.5 26,9.5 C26,16 18,23 18,23 C17,24 15,25.5 14.5,25.5 C14,25.5 12,24 11,23 Z"
        fill={RED}
      />
      <path
        d="M10,18 L10,8 L14.5,14 L19,8 L19,18"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M19,18 L20.5,18 L21.5,15.5 L22.5,18 L23.5,15.5 L24.5,18 L26,17.5 L27.5,18"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function SplitWordmark({ textClass }: { textClass: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className={`font-heading font-semibold ${textClass} leading-none tracking-tight`}>
        <span style={{ color: NAVY }}>Medi</span>
        <span style={{ color: RED }}>Brick</span>
      </span>
      <svg width={120} height={5} viewBox="0 0 120 5" className="ml-0.5" aria-hidden="true">
        <path
          d="M0,2.5 Q7,0.5 14,2.5 T28,2.5 T42,2 T56,2.8 T70,1.8 T84,2.6 T98,2 T112,2.5 L120,2.5"
          stroke={GOLD}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function MediBricksLogo({
  className = "",
  variant = "default",
  size = "md",
  showText = true,
}: MediBricksLogoProps) {
  const h = HEIGHT[size];
  const textClass = TEXT[size];
  const iconSize = Math.round(h * 0.78);

  if (variant === "icon-only") {
    return (
      <div className={className}>
        <HeartIcon size={iconSize} />
      </div>
    );
  }

  if (variant === "text-only" && showText) {
    return (
      <div className={className}>
        <SplitWordmark textClass={textClass} />
      </div>
    );
  }

  return (
    <img
      src="/brand/founder-logo.png"
      alt="MediBrick"
      className={`object-contain object-left ${className}`}
      style={{ height: h }}
    />
  );
}
