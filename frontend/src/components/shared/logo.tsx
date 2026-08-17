'use client';

interface LogoIconProps {
  size?: number;
  className?: string;
}

/**
 * BizLink Logo — A modern "B" with interconnected link/chain motif
 * representing business connections and deals.
 */
export function LogoIcon({ size = 20, className }: LogoIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Two interlinked rings representing "Link" */}
      <circle
        cx="9"
        cy="12"
        r="5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle
        cx="15"
        cy="12"
        r="5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Center overlap highlight — the "connection" */}
      <path
        d="M12 8.35C13.1 9.3 13.8 10.6 13.8 12c0 1.4-.7 2.7-1.8 3.65"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Full BizLink Logo with text
 */
export function LogoFull({ iconSize = 20, className }: { iconSize?: number; className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className || ''}`}>
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-gray-900 to-gray-700 shadow-sm">
        <LogoIcon size={iconSize} className="text-white" />
      </div>
      <span className="text-[15px] font-bold tracking-tight text-gray-900">
        Biz<span className="text-blue-600">Link</span>
      </span>
    </div>
  );
}
