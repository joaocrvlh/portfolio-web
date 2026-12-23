"use client";

import type { IconType } from "@/components/pixel-icons";
import { cn } from "@/lib/utils";

interface DesktopIconProps {
  label: string;
  icon: IconType;
  onClick: () => void;
  active?: boolean;
  className?: string;
  delay?: number;
}

export function DesktopIcon({
  label,
  icon: Icon,
  onClick,
  active,
  className,
  delay = 0,
}: DesktopIconProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}s` }}
      className={cn(
        "group animate-pop-in flex w-16 flex-col items-center gap-1.5 text-center outline-offset-4 sm:w-20",
        className,
      )}
    >
      <span
        className={cn(
          "relative flex size-14 items-center justify-center border-2 shadow-retro-sm transition-[translate] duration-150 group-hover:-translate-y-0.5 group-active:translate-y-px",
          active ? "bg-foreground text-background" : "bg-background text-foreground",
        )}
      >
        <Icon className="size-12" aria-hidden />
      </span>
      <span
        className={cn(
          "px-1.5 font-pixel text-xs leading-tight sm:text-sm",
          active
            ? "bg-foreground text-background"
            : "bg-background text-foreground group-hover:bg-foreground group-hover:text-background",
        )}
      >
        {label}
      </span>
    </button>
  );
}
