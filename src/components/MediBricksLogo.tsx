import React from "react";

interface MediBricksLogoProps {
  className?: string;
  variant?: "default" | "icon-only" | "text-only";
  size?: "sm" | "md" | "lg";
  /** Override icon brand color */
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
    sm: { icon: 30, text: "text-base", gap: "gap-2", letterSpacing: "-0.45px" },
    md: { icon: 36, text: "text-xl", gap: "gap-2.5", letterSpacing: "-0.55px" },
    lg: { icon: 46, text: "text-2xl", gap: "gap-3", letterSpacing: "-0.65px" },
  };

  const current = sizeMap[size];

  const brand = heartColor || "hsl(14 74% 53%)";
  const brandDeep = "hsl(13 64% 43%)";
  const brandLift = "hsl(15 82% 62%)";
  const wordColor = textColor || "currentColor";

  const uid = React.useId().replace(/[:]/g, "");
  const gradId = `mb-tile-${uid}`;

  const shouldShowIcon = variant === "default" || variant === "icon-only";
  const shouldShowText = (variant === "default" || variant === "text-only") && showText;

  return (
    <div className={`flex items-center ${current.gap} ${className}`}>
      {shouldShowIcon && (
        <svg
          width={current.icon}
          height={current.icon}
          viewBox="0 0 44 44"
          className="flex-shrink-0"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={brandLift} />
              <stop offset="100%" stopColor={brandDeep} />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="44" height="44" rx="11" fill={`url(#${gradId})`} />

          {/* Sharp geometric M with a mortar-notch at the valley (brick detail) */}
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            d="
              M10 34V10h6.5L22 19.8 27.5 10H34v24h-6.5V18.2L22 22.8 16.5 18.2V34H10z
              M19.1 19.35h5.8v2.1h-5.8z
            "
          />
        </svg>
      )}

      {shouldShowText && (
        <span
          className={`font-heading leading-none select-none ${current.text}`}
          style={{ color: wordColor, letterSpacing: current.letterSpacing }}
        >
          <span className="font-semibold">Medi</span>
          <span className="font-extrabold" style={{ color: brand }}>
            Brick
          </span>
        </span>
      )}
    </div>
  );
}
