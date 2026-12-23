"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "@/components/pixel-icons";
import { ProjectCard } from "@/components/ui/project-card";
import { AppHeading } from "@/components/apps/app-heading";
import { ProjectDetails } from "@/components/apps/project-details";
import type { AppProps } from "@/lib/apps";
import { findProject, projects } from "@/lib/projects";

export { projects };


export function WorksApp({ onOpen, arg }: AppProps) {
  const t = useTranslations("Projects");
  const current = findProject(arg);
  const rootRef = useRef<HTMLDivElement>(null);

  // Each view starts at the top, like navigating to a new folder.
  useEffect(() => {
    const body = rootRef.current?.parentElement;
    if (body) body.scrollTop = 0;
  }, [current?.slug]);

  if (current) {
    const back = () => onOpen("works", "");
    return (
      <div ref={rootRef} key={current.slug} className="animate-in fade-in space-y-5 duration-200">
        <nav
          aria-label={t("details.breadcrumb")}
          className="flex items-center gap-2 border-b-[3px] pb-2 font-pixel text-lg sm:text-xl"
        >
          <button
            type="button"
            onClick={back}
            aria-label={t("details.back")}
            title={t("details.back")}
            className="flex size-8 shrink-0 items-center justify-center border-2 bg-background shadow-retro-sm hover:bg-foreground hover:text-background active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <ChevronLeft className="size-5" />
          </button>
          <ol className="flex min-w-0 items-center gap-1.5">
            <li>
              <button
                type="button"
                onClick={back}
                className="px-1 hover:bg-foreground hover:text-background"
              >
                {t("title")}
              </button>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-5" />
            </li>
            <li aria-current="page" className="min-w-0 truncate bg-foreground px-1 text-background">
              {t(`items.${current.id - 1}.title`)}
            </li>
          </ol>
        </nav>
        <ProjectDetails project={current} />
      </div>
    );
  }

  return (
    <div ref={rootRef} className="animate-in fade-in space-y-6 duration-200">
      <AppHeading>{t("title")}</AppHeading>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.id}
            title={t(`items.${project.id - 1}.title`)}
            description={t(`items.${project.id - 1}.description`)}
            tags={project.tags}
            images={project.images}
            githubUrl={project.githubUrl}
            deployUrl={project.deployUrl}
            type={project.type}
            delay={0.1 + i * 0.08}
            onOpenDetails={() => onOpen("works", project.slug)}
            detailsLabel={t("actions.details")}
            codeLabel={t("actions.code")}
            deployLabel={
              project.type === "Mobile"
                ? t("actions.download")
                : t("actions.demo")
            }
          />
        ))}
      </div>
    </div>
  );
}
