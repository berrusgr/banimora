import React, { useId } from 'react';

export interface BanimoraLandingLogoProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Banimora Landing Page Brand Logo Variant:
 * - Rounded square badge with Purple (#7C3AED) -> Magenta (#B34ACB) -> Coral (#FF6474) gradient
 * - Crisp white stylized Banimora "B" monogram with negative-space play triangle cutout
 */
export const BanimoraLandingLogo: React.FC<BanimoraLandingLogoProps> = ({
  size = 40,
  className = '',
  title = 'Banimora',
}) => {
  const gradId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label={title}
      className={`shrink-0 select-none ${className}`.trim()}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="50%" stopColor="#B34ACB" />
          <stop offset="100%" stopColor="#FF6474" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="28"
        fill={`url(#${gradId})`}
      />
      <rect
        x="4.75"
        y="4.75"
        width="110.5"
        height="110.5"
        rx="27.25"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M36 28H61.5C72.2 28 79.8 34.8 79.8 43.8C79.8 49 77 53.3 72.4 55.8L63.8 50.2C66.1 48.9 67.5 46.7 67.5 44.1C67.5 40.3 64.2 37.7 59.8 37.7H47.6V89H36V28Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M51 41L74.8 56.4C81.2 60.6 84.8 65.8 84.8 72C84.8 81.2 77 89 65.8 89H51V41ZM60.8 56.4V76.6L76.2 66.5L60.8 56.4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};
