import React from 'react';
import { cn } from '@/lib/utils';

interface SearchyLogoProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  size?: number;
  withContainer?: boolean;
}

export const SearchyLogo: React.FC<SearchyLogoProps> = ({
  className = 'h-5 w-5',
  size,
  withContainer = false,
  ...props
}) => {
  const width = size || undefined;
  const height = size || undefined;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      className={cn('shrink-0 select-none', className)}
      aria-label="Searchy Logo"
      {...props}
    >
      <defs>
        {/* Background container glow for withContainer mode */}
        <radialGradient id="searchy-em-bg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#064e3b" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#09090b" />
        </radialGradient>

        {/* Top Plate: Mint to Emerald */}
        <linearGradient
          id="searchy-em-1"
          x1="6"
          y1="5"
          x2="26"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        {/* Middle Plate: Emerald to Teal */}
        <linearGradient
          id="searchy-em-2"
          x1="8"
          y1="12"
          x2="24"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>

        {/* Bottom Plate: Forest to Cyber Mint */}
        <linearGradient
          id="searchy-em-3"
          x1="6"
          y1="20"
          x2="26"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>

        {/* Drop shadow for 3D depth */}
        <filter
          id="searchy-em-shadow"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          filterUnits="userSpaceOnUse"
        >
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1"
            floodColor="#000000"
            floodOpacity="0.45"
          />
        </filter>
      </defs>

      {/* Optional Squircle Badge Background */}
      {withContainer && (
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="7"
          fill="url(#searchy-em-bg)"
          stroke="#10b98133"
          strokeWidth="1"
        />
      )}

      {/* Plate 1 (Top Vault Tab) */}
      <rect x="7" y="5" width="18" height="6.5" rx="3.25" fill="url(#searchy-em-1)" />

      {/* Plate 2 (Center Fold Shifted Right) */}
      <rect
        x="11"
        y="13"
        width="15"
        height="6.5"
        rx="3.25"
        fill="url(#searchy-em-2)"
        filter="url(#searchy-em-shadow)"
      />

      {/* Plate 3 (Bottom Vault Tab Shifted Left) */}
      <rect x="6" y="21" width="18" height="6.5" rx="3.25" fill="url(#searchy-em-3)" />

      {/* Indexing Track */}
      <path
        d="M10 8 L22 16 L10 24"
        stroke="#6EE7B7"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.8"
        strokeDasharray="2 3"
      />

      {/* Search Spark Pin */}
      <circle cx="22" cy="16" r="2" fill="#34D399" />
      <circle cx="22" cy="16" r="1" fill="#FFFFFF" />
    </svg>
  );
};
