import React, { useRef, useEffect, useState } from "react";

interface MediBricksLogoProps {
  className?: string;
  variant?: "default" | "icon-only" | "text-only";
  size?: "sm" | "md" | "lg";
  heartColor?: string;
  textColor?: string;
  showText?: boolean;
  ecgColor?: "auto" | "white" | "text"; // auto = context-aware, white = always white, text = use text color
}

export default function MediBricksLogo({
  className = "",
  variant = "default",
  size = "md",
  heartColor,
  textColor,
  showText = true,
  ecgColor = "auto",
}: MediBricksLogoProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [textWidth, setTextWidth] = useState(100);

  const sizeMap = {
    sm: { icon: 40, text: "text-base", gap: "-ml-1", svgWidth: 40, svgHeight: 36 },
    md: { icon: 48, text: "text-xl", gap: "-ml-1", svgWidth: 48, svgHeight: 42 },
    lg: { icon: 60, text: "text-2xl", gap: "-ml-0.5", svgWidth: 60, svgHeight: 52 },
  };

  const currentSize = sizeMap[size];
  
  // Medical red/pink for heart
  const defaultHeartColor = heartColor || "#E63946";
  const defaultTextColor = textColor || "hsl(var(--foreground))";
  
  // White for M inside heart (always white for contrast)
  const mColor = "#FFFFFF";
  
  // ECG line color - context-aware by default
  const getEcgLineColor = () => {
    if (ecgColor === "white") return "#FFFFFF";
    if (ecgColor === "text") return defaultTextColor;
    
    // Auto mode: Use text color (dark) for visibility on white backgrounds
    // This will be visible on white/light backgrounds
    return defaultTextColor;
  };
  
  const ecgLineColor = getEcgLineColor();

  // Heart shape SVG path
  const heartPath = "M11,23 C11,23 3,16 3,9.5 C3,4.5 6.5,1 11,1 C12.8,1 14,1.8 14.5,3.2 C15,1.8 16.2,1 18,1 C22.5,1 26,4.5 26,9.5 C26,16 18,23 18,23 C17,24 15,25.5 14.5,25.5 C14,25.5 12,24 11,23 Z";

  // Simple letter M inside heart
  const mPath = "M10,18 L10,8 L14.5,14 L19,8 L19,18";

  // Measure text width for responsive ECG underline
  useEffect(() => {
    if (textRef.current && showText && (variant === "default" || variant === "text-only")) {
      const width = textRef.current.offsetWidth;
      setTextWidth(Math.max(width, 80)); // Minimum width of 80px
    }
  }, [showText, variant, currentSize.text]);

  const shouldShowIcon = variant === "default" || variant === "icon-only";
  const shouldShowText = (variant === "default" || variant === "text-only") && showText;

  return (
    <div className={`flex items-center ${className}`}>
      {shouldShowIcon && (
        <svg
          width={currentSize.svgWidth}
          height={currentSize.svgHeight}
          viewBox="0 0 32 28"
          className="flex-shrink-0"
          aria-label="MediBricks Logo"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Heart shape */}
          <path
            d={heartPath}
            fill={defaultHeartColor}
          />
          
          {/* Simple letter M inside heart */}
          <path
            d={mPath}
            stroke={mColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          
          {/* ECG line starting from M and extending right */}
          <path
            d="M19,18 L20,18 L21,16 L22,18 L23,16 L24,18 L25,17 L26,18 L27,16 L28,18 L29,17 L30,18 L31,18"
            stroke={mColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      )}
      
      {shouldShowText && (
        <div className="flex flex-col items-start relative">
          <span 
            ref={textRef}
            className={`font-bold font-heading ${currentSize.text} leading-tight ${currentSize.gap} relative z-10`} 
            style={{ color: defaultTextColor }}
          >
            ediBricks
          </span>
          {/* ECG underline - responsive width matching text */}
          <svg
            width={textWidth}
            height="6"
            className="absolute -bottom-1"
            style={{ left: '0px' }}
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={`M0,3 L${Math.round(textWidth * 0.1)},3 L${Math.round(textWidth * 0.15)},1 L${Math.round(textWidth * 0.25)},3 L${Math.round(textWidth * 0.35)},1 L${Math.round(textWidth * 0.45)},3 L${Math.round(textWidth * 0.55)},2 L${Math.round(textWidth * 0.65)},3 L${Math.round(textWidth * 0.75)},1 L${Math.round(textWidth * 0.85)},3 L${Math.round(textWidth * 0.9)},2 L${textWidth},3`}
              stroke={ecgLineColor}
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
