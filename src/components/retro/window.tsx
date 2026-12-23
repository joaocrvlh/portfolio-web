import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RetroWindowProps {
  title: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  actions?: ReactNode;
}

export function RetroWindow({
  title,
  children,
  className,
  bodyClassName,
  actions,
}: RetroWindowProps) {
  return (
    <div
      className={cn(
        "animate-window-in flex flex-col overflow-hidden border-2 bg-background text-foreground shadow-retro-lg",
        className,
      )}
    >
      <div className="title-stripes flex h-9 shrink-0 items-center border-b-2 px-2">
        <span aria-hidden className="size-5 shrink-0 border-2 bg-background" />
        <span className="min-w-3 flex-1" />
        <span className="min-w-0 truncate bg-background px-2 font-pixel text-sm font-semibold sm:text-base">
          {title}
        </span>
        <span className="min-w-3 flex-1" />
        <div className="flex min-w-5 justify-end bg-background">{actions}</div>
      </div>
      <div className={cn("flex-1 p-5 md:p-8", bodyClassName)}>{children}</div>
    </div>
  );
}
