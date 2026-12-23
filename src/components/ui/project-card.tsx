"use client";

import Image from "next/image";
import {
  ArrowUpRight,
  Github,
  Globe,
  Maximize2,
  Smartphone,
  FolderGit2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProjectProps {
  title: string;
  description: string;
  tags: string[];
  images?: string[];
  githubUrl?: string;
  deployUrl?: string;
  type?: "Mobile" | "Web" | "Research";
  codeLabel?: string;
  deployLabel?: string;
  delay?: number;
  onOpenDetails?: () => void;
  detailsLabel?: string;
}

const tagTones = [
  "bg-foreground text-background",
  "bg-secondary text-secondary-foreground",
  "bg-background text-foreground",
  "bg-accent text-accent-foreground",
];

export function ProjectCard({
  title,
  description,
  tags,
  images = [],
  githubUrl,
  deployUrl,
  type = "Web",
  codeLabel = "Code",
  deployLabel,
  delay = 0,
  onOpenDetails,
  detailsLabel = "Details",
}: ProjectProps) {
  const TypeIcon = {
    Mobile: Smartphone,
    Web: Globe,
    Research: FolderGit2,
  }[type];

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((i) => (i + 1) % images.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <article
      style={{ animationDelay: `${delay}s` }}
      className="animate-rise-in group/card relative flex h-full flex-col gap-4 rounded-3xl border-2 bg-background p-3 shadow-retro transition-[translate,box-shadow] duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-retro-lg"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 bg-muted">
        {images.length > 0 ? (
          <>
            <div
              className="flex h-full transition-transform duration-700 ease-in-out"
              style={{
                width: `${images.length * 100}%`,
                transform: `translateX(-${(currentIndex * 100) / images.length}%)`,
              }}
            >
              {images.map((src, i) => (
                <div
                  key={i}
                  className="relative h-full shrink-0"
                  style={{ width: `${100 / images.length}%` }}
                >
                  <Image
                    src={src}
                    alt={`${title} ${i + 1}`}
                    fill
                    sizes="(min-width: 768px) 576px, 100vw"
                    className="object-contain"
                  />
                </div>
              ))}
            </div>
            {images.length > 1 && (
              <div
                aria-hidden
                className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border-2 bg-background px-2 py-1"
              >
                {images.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "block h-1.5 rounded-full transition-all duration-300",
                      i === currentIndex
                        ? "w-4 bg-foreground"
                        : "w-1.5 bg-muted-foreground/40",
                    )}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <TypeIcon className="size-12 opacity-30" />
          </div>
        )}

        {onOpenDetails && (
          <span
            aria-hidden
            className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full border-2 bg-background opacity-0 shadow-retro-sm transition-opacity group-hover/card:opacity-100"
          >
            <Maximize2 className="size-4" strokeWidth={2.5} />
          </span>
        )}

        <div className="absolute top-2 left-2">
          <Badge variant="secondary" className="shadow-retro-sm">
            <TypeIcon />
            {type}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-2 pb-2">
        <h3 className="text-xl leading-tight font-bold">
          {onOpenDetails ? (
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`${detailsLabel}: ${title}`}
              className="text-left after:absolute after:inset-0 after:rounded-3xl after:content-[''] hover:underline hover:decoration-2 hover:underline-offset-4"
            >
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="flex grow flex-wrap content-start gap-1.5">
          {tags.map((tag, i) => (
            <Badge key={tag} className={tagTones[i % tagTones.length]}>
              {tag}
            </Badge>
          ))}
        </div>

        {(githubUrl || deployUrl || onOpenDetails) && (
          <div className="relative z-10 flex flex-wrap gap-3 pt-2">
            {onOpenDetails && (
              <Button
                variant="outline"
                size="sm"
                className="max-sm:h-10"
                onClick={onOpenDetails}
                tabIndex={-1}
              >
                <Maximize2 /> {detailsLabel}
              </Button>
            )}

            {githubUrl && (
              <Button variant="outline" size="sm" className="max-sm:h-10" asChild>
                <a href={githubUrl} target="_blank" rel="noopener noreferrer">
                  <Github /> {codeLabel}
                </a>
              </Button>
            )}

            {deployUrl && (
              <Button size="sm" className="max-sm:h-10" asChild>
                <a href={deployUrl} target="_blank" rel="noopener noreferrer">
                  {deployLabel ??
                    (type === "Mobile" ? "APK / Demo" : "Live Demo")}
                  <span className="flex size-5 items-center justify-center rounded-full border-2 bg-background text-foreground">
                    <ArrowUpRight className="size-3" strokeWidth={3} />
                  </span>
                </a>
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
