interface QrisLogoProps {
  className?: string;
}

/**
 * Clean geometric QRIS wordmark styled after Indonesia's standard QRIS identity
 * (bold black geometric letterforms with the signature crimson-red corner motif).
 */
export function QrisLogo({ className = 'h-7 w-auto' }: QrisLogoProps) {
  return (
    <svg
      viewBox="0 0 132 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="QRIS"
      className={className}
    >
      {/* White rounded badge frame for crisp legibility on any surface */}
      <rect x="0.75" y="0.75" width="130.5" height="46.5" rx="8" fill="#FFFFFF" stroke="#E2E4EC" strokeWidth="1.5" />

      {/* Top-left red L-corner frame mark */}
      <path d="M11 20V11H20" stroke="#E11D2A" strokeWidth="3.2" strokeLinecap="square" />

      {/* Q */}
      <path
        d="M17.5 16.5H27.5V29.5H22.2V33.5H17.5V16.5Z"
        fill="#111111"
        fillRule="evenodd"
        clipRule="evenodd"
      />
      <rect x="17" y="16" width="14" height="14.5" rx="2.2" fill="#111111" />
      <rect x="20.6" y="19.6" width="6.8" height="7.3" rx="0.8" fill="#FFFFFF" />
      <path d="M25.6 25.4L31.5 31.8H26.9L22.5 26.8L25.6 25.4Z" fill="#111111" />

      {/* R */}
      <path
        d="M35.5 16H47C49.6 16 51.3 17.7 51.3 20.5C51.3 22.8 50.1 24.3 48.1 24.8L51.8 30.5H47L43.9 25.3H39.8V30.5H35.5V16ZM39.8 19.6V22.2H45.4C46.4 22.2 47 21.7 47 20.9C47 20.1 46.4 19.6 45.4 19.6H39.8Z"
        fill="#111111"
      />

      {/* I */}
      <rect x="55.5" y="16" width="4.4" height="14.5" fill="#111111" />

      {/* S */}
      <path
        d="M64.2 26.2H68.4C68.6 27.1 69.5 27.6 71.1 27.6C72.6 27.6 73.5 27.1 73.5 26.3C73.5 25.5 72.7 25.1 70.6 24.7L68.9 24.4C65.7 23.8 64.2 22.4 64.2 20.1C64.2 17.3 66.8 15.6 70.9 15.6C74.8 15.6 77.2 17.3 77.4 20H73.3C73.1 19.1 72.3 18.6 70.9 18.6C69.5 18.6 68.5 19.1 68.5 19.9C68.5 20.7 69.3 21.1 71.2 21.4L72.9 21.7C76.3 22.3 77.8 23.7 77.8 26C77.8 29 75.2 30.8 71 30.8C66.8 30.8 64.4 29 64.2 26.2Z"
        fill="#111111"
      />

      {/* Signature QRIS crimson red geometric accent block (right) */}
      <path d="M84 11H119V22.5H107.5L119 34V37H95.5L84 25.5V11Z" fill="#E11D2A" opacity="0.1" />
      <path d="M90 14H103V27H90V14Z" fill="#111111" />
      <path d="M93.5 17.5H99.5V23.5H93.5V17.5Z" fill="#FFFFFF" />
      <rect x="95.2" y="19.2" width="2.6" height="2.6" fill="#E11D2A" />
      <path d="M106 14H119V27H106V14Z" fill="#E11D2A" />
      <path d="M109.5 17.5H115.5V23.5H109.5V17.5Z" fill="#FFFFFF" />
      <rect x="111.2" y="19.2" width="2.6" height="2.6" fill="#111111" />
      <path d="M119 37H110V33.8H115.8V28H119V37Z" fill="#E11D2A" />

      {/* Crisp bottom descriptor */}
      <text
        x="17"
        y="39.5"
        fill="#52605A"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        fontSize="5.2"
        fontWeight="700"
        letterSpacing="0.45"
      >
        STANDAR PEMBAYARAN NASIONAL
      </text>
    </svg>
  );
}
