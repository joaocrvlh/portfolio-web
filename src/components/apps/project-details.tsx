"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  Github,
  Globe,
  Smartphone,
  X,
} from "lucide-react";
import { projects } from "@/components/apps/works";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AppProps } from "@/lib/apps";
import { cn } from "@/lib/utils";

const roundButton =
  "flex size-9 shrink-0 items-center justify-center rounded-full border-2 bg-background text-foreground shadow-retro-sm transition-[translate,box-shadow,background-color] hover:bg-accent active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40";

export function ProjectDetailsApp({ arg, onOpen }: AppProps) {
  const t = useTranslations("Projects");
  const project = projects.find((p) => p.slug === arg) ?? projects[0];
  const key = `items.${project.id - 1}` as const;
  const title = t(`${key}.title`);
  const highlights = (t.raw(`${key}.highlights`) as string[] | undefined) ?? [];
  const mobile = project.type === "Mobile";
  const TypeIcon = mobile ? Smartphone : Globe;

  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState(project.slug);
  const [lightbox, setLightbox] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);

  if (seen !== project.slug) {
    setSeen(project.slug);
    setIndex(0);
    setLightbox(false);
  }

  const count = project.images.length;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    galleryRef.current?.focus({ preventScroll: true });
  }, [project.slug]);

  useEffect(() => {
    const thumb = thumbsRef.current?.children[index] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [index]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "Enter" && e.target === e.currentTarget) {
      setLightbox(true);
    }
  };

  const deployLabel = mobile ? t("actions.download") : t("actions.demo");

  return (
    <div className="@container space-y-6">
      <div
        className={cn(
          "grid gap-6",
          mobile && "@2xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] @2xl:items-start",
        )}
      >
        <div className="min-w-0 space-y-3">
          <div
            ref={galleryRef}
            tabIndex={0}
            role="group"
            aria-roledescription="carousel"
            aria-label={t("details.gallery", { title })}
            onKeyDown={onKeyDown}
            className={cn(
              "group/gallery relative w-full overflow-hidden rounded-2xl border-2 bg-muted shadow-retro",
              mobile
                ? "h-[min(34rem,60dvh)] group-data-[snapped]/window:h-[min(46rem,70dvh)]"
                : "aspect-video",
            )}
          >
            {count > 0 ? (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setLightbox(true)}
                aria-label={t("details.expand")}
                className="absolute inset-0 cursor-zoom-in"
              >
                <Image
                  key={project.images[index]}
                  src={project.images[index]}
                  alt={t("details.image", { title, n: index + 1, total: count })}
                  fill
                  sizes="(min-width: 1024px) 60rem, 100vw"
                  className="animate-in fade-in object-contain duration-300"
                />
              </button>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <TypeIcon className="size-12 opacity-30" />
              </div>
            )}

            <Badge variant="secondary" className="absolute top-2 left-2 shadow-retro-sm">
              <TypeIcon />
              {project.type}
            </Badge>

            {count > 0 && (
              <span className="absolute top-2 right-2 rounded-full border-2 bg-background px-2 py-0.5 font-mono text-xs font-bold">
                {index + 1}/{count}
              </span>
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={t("details.prev")}
                  onClick={() => go(-1)}
                  className={cn(roundButton, "absolute top-1/2 left-2 -translate-y-1/2")}
                >
                  <ChevronLeft className="size-5" strokeWidth={3} />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={t("details.next")}
                  onClick={() => go(1)}
                  className={cn(roundButton, "absolute top-1/2 right-2 -translate-y-1/2")}
                >
                  <ChevronRight className="size-5" strokeWidth={3} />
                </button>
              </>
            )}

            {count > 0 && (
              <span
                aria-hidden
                className="pointer-events-none absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full border-2 bg-background opacity-0 transition-opacity group-hover/gallery:opacity-100"
              >
                <Expand className="size-4" strokeWidth={2.5} />
              </span>
            )}
          </div>

          {count > 1 && (
            <div
              ref={thumbsRef}
              className="flex gap-2 overflow-x-auto overscroll-x-contain p-1 pb-2"
            >
              {project.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={t("details.image", { title, n: i + 1, total: count })}
                  aria-current={i === index}
                  onClick={() => setIndex(i)}
                  className={cn(
                    "relative shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-[opacity,translate,box-shadow]",
                    mobile ? "h-20 w-10" : "h-12 w-20",
                    i === index
                      ? "-translate-y-0.5 shadow-retro-sm"
                      : "opacity-50 hover:opacity-100",
                  )}
                >
                  <Image src={src} alt="" fill sizes="80px" className="object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <div className="space-y-2">
            <h2 className="border-b-[3px] border-border pb-2 text-2xl leading-tight font-bold @lg:text-3xl">
              {title}
            </h2>
            <p className="leading-relaxed text-muted-foreground">{t(`${key}.description`)}</p>
          </div>

          {highlights.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-mono text-xs font-bold tracking-widest uppercase">
                {t("details.highlights")}
              </h3>
              <ul className="space-y-1.5">
                {highlights.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed">
                    <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full border-2 bg-foreground" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-2">
            <h3 className="font-mono text-xs font-bold tracking-widest uppercase">
              {t("details.stack")}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap gap-3 border-t-2 border-dashed pt-4">
            {project.githubUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                  <Github /> {t("actions.code")}
                </a>
              </Button>
            )}
            {project.deployUrl && (
              <Button size="sm" asChild>
                <a href={project.deployUrl} target="_blank" rel="noopener noreferrer">
                  {deployLabel}
                  <span className="flex size-5 items-center justify-center rounded-full border-2 bg-background text-foreground">
                    <ArrowUpRight className="size-3" strokeWidth={3} />
                  </span>
                </a>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onOpen("works")}>
              <ChevronLeft /> {t("details.all")}
            </Button>
          </div>
        </div>
      </div>

      {lightbox &&
        count > 0 &&
        createPortal(
          <Lightbox
            src={project.images[index]}
            alt={t("details.image", { title, n: index + 1, total: count })}
            caption={`${title} · ${index + 1}/${count}`}
            multiple={count > 1}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            onClose={() => {
              setLightbox(false);
              galleryRef.current?.focus({ preventScroll: true });
            }}
            labels={{
              close: t("details.close"),
              prev: t("details.prev"),
              next: t("details.next"),
            }}
          />,
          document.body,
        )}
    </div>
  );
}

function Lightbox({
  src,
  alt,
  caption,
  multiple,
  onPrev,
  onNext,
  onClose,
  labels,
}: {
  src: string;
  alt: string;
  caption: string;
  multiple: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  labels: { close: string; prev: string; next: string };
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal
      aria-label={caption}
      tabIndex={-1}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
        else if (e.key === "ArrowLeft") onPrev();
        else if (e.key === "ArrowRight") onNext();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-in fade-in fixed inset-0 z-[1000] flex flex-col bg-black/90 p-3 outline-none duration-200 sm:p-6"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 pb-3 text-white">
        <span className="truncate font-mono text-sm font-bold">{caption}</span>
        <button
          type="button"
          aria-label={labels.close}
          onClick={onClose}
          className={cn(roundButton, "border-white bg-black text-white hover:bg-white hover:text-black")}
        >
          <X className="size-5" strokeWidth={3} />
        </button>
      </div>
      <div
        className="relative min-h-0 flex-1"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <Image
          key={src}
          src={src}
          alt={alt}
          fill
          sizes="100vw"
          className="animate-in fade-in zoom-in-95 object-contain duration-200"
        />
        {multiple && (
          <>
            <button
              type="button"
              aria-label={labels.prev}
              onClick={onPrev}
              className={cn(roundButton, "absolute top-1/2 left-0 size-11 -translate-y-1/2 sm:left-2")}
            >
              <ChevronLeft className="size-6" strokeWidth={3} />
            </button>
            <button
              type="button"
              aria-label={labels.next}
              onClick={onNext}
              className={cn(roundButton, "absolute top-1/2 right-0 size-11 -translate-y-1/2 sm:right-2")}
            >
              <ChevronRight className="size-6" strokeWidth={3} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
