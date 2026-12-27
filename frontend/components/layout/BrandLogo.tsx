import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md";
}

/**
 * EquiLens v6 Institutional Brand Monogram & Wordmark:
 * Precision optical-lens + market vector emblem with subtle gold/emerald sheen.
 */
export function BrandLogo({ className, size = "md" }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap select-none",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex items-center justify-center rounded-lg border border-border-strong bg-elevated/90 shadow-xs",
          size === "sm" ? "h-6 w-6" : "h-7 w-7"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")}
          fill="none"
        >
          <circle
            cx="11.5"
            cy="11.5"
            r="7.25"
            stroke="currentColor"
            strokeWidth="1.6"
            className="text-ink opacity-85"
          />
          <path
            d="M8 13.5L10.6 10.7L12.6 12.2L15.6 8.5"
            stroke="#10B981"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 17L20.5 20.5"
            stroke="var(--accent-brand)"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={cn(
            "font-display font-bold tracking-[-0.03em] text-ink leading-none",
            size === "sm" ? "text-[16px]" : "text-[18px]"
          )}
        >
          EquiLens
        </span>
        <span className="hidden font-mono text-[9px] font-semibold tracking-[0.16em] text-accent uppercase sm:inline">
          PRO
        </span>
      </span>
    </span>
  );
}
