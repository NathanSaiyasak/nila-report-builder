"use client";

import Image from "next/image";
import { useState } from "react";

interface NilaLogoProps {
  height?: number;
  className?: string;
  variant?: "default" | "light";
}

export function NilaLogo({
  height = 36,
  className = "",
  variant = "default",
}: NilaLogoProps) {
  const [error, setError] = useState(false);
  const width = Math.round((height * 49) / 78);

  if (error) {
    return (
      <span
        className={`font-bold tracking-wide ${
          variant === "light" ? "text-white" : "text-[#0869D8]"
        } ${className}`}
        style={{ fontSize: height * 0.45 }}
      >
        NILA Solutions
      </span>
    );
  }

  return (
    <Image
      src="/brand/nila-logo.svg"
      alt="NILA Solutions"
      width={width}
      height={height}
      className={`object-contain ${variant === "light" ? "brightness-0 invert" : ""} ${className}`}
      onError={() => setError(true)}
      priority
    />
  );
}
