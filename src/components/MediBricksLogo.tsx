import React from "react";

interface MediBricksLogoProps {
  className?: string;
  variant?: "default" | "icon-only" | "text-only";
  size?: "sm" | "md" | "lg";
  /** Override mark color */
  heartColor?: string;
  /** Override text color */
  textColor?: string;
  /** @deprecated */
  showText?: boolean;
  /** @deprecated */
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
    sm: { icon: 28, text: "text-base", gap: "gap-2", letterSpacing: "-0.03em" },
    md: { icon: 34, text: "text-lg", gap: "gap-2.5", letterSpacing: "-0.035em" },
    lg: { icon: 42, text: "text-xl", gap: "gap-3", letterSpacing: "-0.04em" },
  };

  const current = sizeMap[size];
  const brand = heartColor || "hsl(14 65% 47%)";
  const brandDeep = "hsl(13 66% 39%)";
  const wordColor = textColor || "currentColor";

  const uid = React.useId().replace(/[:]/g, "");
  const gradId = `mb-keystone-${uid}`;

  const shouldShowIcon = variant === "default" || variant === "icon-only";
  const shouldShowText = (variant === "default" || variant === "text-only") && showText;

  return (
    <div className={`flex items-center ${current.gap} ${className}`}>
      {shouldShowIcon && (
        <svg
          width={current.icon}
          height={current.icon * 0.85}
          viewBox="0 0 48 40"
          className="flex-shrink-0"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={brand} />
              <stop offset="100%" stopColor={brandDeep} />
            </linearGradient>
          </defs>

          {/* Keystone — wall with open slot; lifted brick completes the course */}
          <g fill={`url(#${gradId})`}>
            <rect x="4" y="26" width="14" height="9" rx="2" />
            <rect x="30" y="26" width="14" height="9" rx="2" />
            <rect x="16" y="10" width="16" height="10" rx="2.2" />
          </g>
          <rect x="18" y="26" width="12" height="9" rx="1.5" fill={brandDeep} opacity="0.45" />
        </svg>
      )}

      {shouldShowText && (
        <span
          className={`font-heading font-semibold ${current.text} leading-none select-none tracking-tight`}
          style={{ color: wordColor, letterSpacing: current.letterSpacing }}
        >
          MediBrick
        </span>
      )}
    </div>
  );
}
