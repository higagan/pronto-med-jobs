import React from "react";

interface MediBricksLogoProps {
  className?: string;
  variant?: "default" | "icon-only" | "text-only";
  size?: "sm" | "md" | "lg";
  /** Override icon heart color */
  heartColor?: string;
  /** Override text color */
  textColor?: string;
  /** @deprecated — kept for backwards compatibility */
  showText?: boolean;
  /** @deprecated — kept for backwards compatibility */
  ecgColor?: "auto" | "white" | "text";
}

export default function MediBricksLogo({
  className = "",
  variant = "default",
  size = "md",
  heartColor,
  textColor,
  showText = true,
}: MediBricksLogoProps) {
  const sizeMap = {
    sm: { icon: 32, text: "text-base",  gap: "gap-1.5", letterSpacing: "-0.3px" },
    md: { icon: 38, text: "text-xl",    gap: "gap-2",   letterSpacing: "-0.4px" },
    lg: { icon: 48, text: "text-2xl",   gap: "gap-2.5", letterSpacing: "-0.5px" },
  };

  const current = sizeMap[size];

  // Brand tokens — fall back to CSS vars so theme changes propagate
  const heartFill  = heartColor  || "#E63946";          // medical red
  const wordColor  = textColor   || "hsl(224 76% 33%)"; // --primary deep indigo
  const accentGold = "#FFC300";                          // --accent warm gold

  const shouldShowIcon = variant === "default" || variant === "icon-only";
  const shouldShowText = (variant === "default" || variant === "text-only") && showText;

  // Heart SVG path (same as before)
  const heartPath =
    "M11,23 C11,23 3,16 3,9.5 C3,4.5 6.5,1 11,1 C12.8,1 14,1.8 14.5,3.2 C15,1.8 16.2,1 18,1 C22.5,1 26,4.5 26,9.5 C26,16 18,23 18,23 C17,24 15,25.5 14.5,25.5 C14,25.5 12,24 11,23 Z";

  return (
    <div className={`flex items-center ${current.gap} ${className}`}>
      {/* ── Icon ── */}
      {shouldShowIcon && (
        <svg
          width={current.icon}
          height={Math.round(current.icon * 0.875)}
          viewBox="0 0 32 28"
          className="flex-shrink-0"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Heart */}
          <path d={heartPath} fill={heartFill} />

          {/* Bold M — clean, readable at all sizes */}
          <path
            d="M10,18 L10,8 L14.5,14 L19,8 L19,18"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Short ECG pulse clipped inside the heart — subtle, not chaotic */}
          <path
            d="M19,13 L20.5,13 L21.5,10.5 L22.5,15 L23.5,10.5 L24.5,13 L25,13"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      )}

      {/* ── Wordmark ── */}
      {shouldShowText && (
        <div className="flex flex-col items-start">
          {/* Full brand name — no split-M confusion */}
          <span
            className={`font-extrabold font-heading ${current.text} leading-none select-none`}
            style={{ color: wordColor, letterSpacing: current.letterSpacing }}
          >
            Medi<span style={{ color: heartFill }}>Bricks</span>
          </span>

          {/* Gold ECG underline — matches email & brand accent */}
          <svg
            width="100%"
            height="5"
            viewBox="0 0 100 5"
            preserveAspectRatio="none"
            className="mt-0.5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0,2.5 L15,2.5 L22,0.5 L35,2.5 L48,0.5 L58,2.5 L68,1.5 L78,2.5 L88,0.5 L95,2.5 L100,2.5"
              stroke={accentGold}
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
