"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useLocale, useTranslations } from "next-intl";
import { stackCategories } from "@/components/apps/stack";
import { projects } from "@/lib/projects";
import type { AppId, AppProps } from "@/lib/apps";
import { socials } from "@/lib/links";

type Line = { id: number; kind: "cmd" | "out"; text: string; prompt?: string };

type Target = { app: AppId; arg?: string } | { href: string };

type FsNode =
  | { name: string; dir: true; children: FsNode[]; open?: Target }
  | { name: string; dir?: false; content?: string; exec?: boolean; open?: Target };

const COMMANDS = [
  "help",
  "about",
  "projects",
  "experience",
  "stack",
  "contact",
  "ls",
  "cd",
  "pwd",
  "cat",
  "open",
  "play",
  "theme",
  "lang",
  "whoami",
  "date",
  "echo",
  "clear",
];

const HELP_USAGE: Record<string, string> = {
  ls: "ls [dir]",
  cd: "cd <dir>",
  cat: "cat <file>",
  open: "open [path]",
  play: "play [game]",
  lang: "lang <pt|en>",
  echo: "echo <text>",
};

const PATH_COMMANDS = new Set(["ls", "cd", "cat", "open"]);

const GAMES = ["snake", "memory", "tictactoe", "runner"];

const OPEN_TARGETS: Record<string, Target> = {
  about: { app: "profile" },
  profile: { app: "profile" },
  projects: { app: "works", arg: "" },
  works: { app: "works", arg: "" },
  experience: { app: "experience" },
  stack: { app: "stack" },
  contact: { app: "contact" },
  terminal: { app: "terminal" },
  arcade: { app: "game" },
  game: { app: "game" },
  ...Object.fromEntries(GAMES.map((g) => [g, { app: "game" as AppId, arg: g }])),
  ...Object.fromEntries(
    projects.map((p) => [p.slug, { app: "works" as AppId, arg: p.slug }]),
  ),
};

const HOME = "/home/joao";

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function commonPrefix(words: string[]) {
  let prefix = words[0] ?? "";
  for (const w of words) {
    while (!w.toLowerCase().startsWith(prefix.toLowerCase())) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

const displayPath = (parts: string[]) =>
  parts.length ? `~/${parts.join("/")}` : "~";

const promptFor = (parts: string[]) => `joao@portfolio:${displayPath(parts)}$`;

export function TerminalApp({ onOpen }: AppProps) {
  const t = useTranslations("Terminal");
  const tAbout = useTranslations("About");
  const tProjects = useTranslations("Projects");
  const tExperience = useTranslations("Experience");
  const tStack = useTranslations("Stack");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  const nextId = useRef(2);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useRef<string[]>([]);
  const cursor = useRef(0);
  const prevCwd = useRef<string[]>([]);

  const [value, setValue] = useState("");
  const [cwd, setCwd] = useState<string[]>([]);
  const [lines, setLines] = useState<Line[]>(() => [
    { id: 0, kind: "out", text: t("welcome") },
    { id: 1, kind: "out", text: t("hint") },
  ]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const push = (kind: Line["kind"], text: string, prompt?: string) =>
    setLines((ls) => [...ls, { id: nextId.current++, kind, text, prompt }]);

  const projectReadme = (p: (typeof projects)[number]) => {
    const key = `items.${p.id - 1}` as const;
    const highlights =
      (tProjects.raw(`${key}.highlights`) as string[] | undefined) ?? [];
    return [
      `# ${tProjects(`${key}.title`)} (${p.type})`,
      "",
      tProjects(`${key}.description`),
      ...(highlights.length
        ? ["", `${tProjects("details.highlights")}:`, ...highlights.map((h) => `  - ${h}`)]
        : []),
      "",
      `${tProjects("details.stack")}: ${p.tags.join(", ")}`,
      p.deployUrl ? `demo: ${p.deployUrl}` : "",
      p.githubUrl ? `code: ${p.githubUrl}` : "",
    ]
      .filter((l, i, arr) => l !== "" || arr[i - 1] !== "")
      .join("\n")
      .trimEnd();
  };

  const root: FsNode = {
    name: "~",
    dir: true,
    children: [
      {
        name: "profile",
        dir: true,
        open: { app: "profile" },
        children: [{ name: "about.txt", content: tAbout("description1") }],
      },
      {
        name: "works",
        dir: true,
        open: { app: "works", arg: "" },
        children: projects.map((p) => ({
          name: p.slug,
          dir: true as const,
          open: { app: "works" as AppId, arg: p.slug },
          children: [
            { name: "README.md", content: projectReadme(p) },
            ...(p.deployUrl
              ? [{ name: "demo.url", content: p.deployUrl, open: { href: p.deployUrl } }]
              : []),
            ...(p.githubUrl
              ? [{ name: "code.url", content: p.githubUrl, open: { href: p.githubUrl } }]
              : []),
          ],
        })),
      },
      {
        name: "experience",
        dir: true,
        open: { app: "experience" },
        children: [
          {
            name: `${slugify(tExperience("items.0.company"))}.txt`,
            content: [
              `${tExperience("items.0.role")} @ ${tExperience("items.0.company")}`,
              tExperience("items.0.date"),
              "",
              tExperience("items.0.description"),
            ].join("\n"),
          },
        ],
      },
      {
        name: "stack",
        dir: true,
        open: { app: "stack" },
        children: stackCategories.map((c) => ({
          name: `${c.key}.txt`,
          content: [
            tStack(`categories.${c.key}` as Parameters<typeof tStack>[0]),
            ...c.items.map((i) => `  - ${i.name}`),
          ].join("\n"),
        })),
      },
      {
        name: "contact",
        dir: true,
        open: { app: "contact" },
        children: [
          { name: "github.url", content: socials.github, open: { href: socials.github } },
          { name: "linkedin.url", content: socials.linkedin, open: { href: socials.linkedin } },
          {
            name: "email.txt",
            content: socials.email.replace("mailto:", ""),
            open: { href: socials.email },
          },
        ],
      },
      {
        name: "arcade",
        dir: true,
        open: { app: "game" },
        children: GAMES.map((g) => ({
          name: g,
          exec: true,
          open: { app: "game" as AppId, arg: g },
        })),
      },
      { name: "terminal", exec: true, open: { app: "terminal" } },
    ],
  };

  /** Walks from home, matching names case-insensitively; returns canonical parts. */
  const walk = (parts: string[]) => {
    let node: FsNode = root;
    const canonical: string[] = [];
    for (const seg of parts) {
      if (!node.dir) return null;
      const child: FsNode | undefined = node.children.find(
        (c) => c.name.toLowerCase() === seg.toLowerCase(),
      );
      if (!child) return null;
      node = child;
      canonical.push(child.name);
    }
    return { node, parts: canonical };
  };

  const resolve = (path: string) => {
    const absolute = path === "~" || path.startsWith("~/") || path.startsWith("/");
    const rest = absolute
      ? path.replace(/^~/, "").replace(HOME, "").replace(/^\/+/, "")
      : path;
    const parts = absolute ? [] : [...cwd];
    for (const seg of rest.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") parts.pop();
      else parts.push(seg);
    }
    return walk(parts);
  };

  const launch = (target: Target, name: string) => {
    push("out", t("opening", { name }));
    if ("href" in target) {
      window.open(target.href, "_blank", "noopener,noreferrer");
    } else {
      onOpen(target.app, target.arg);
    }
  };

  const listing = (node: FsNode) =>
    node.dir
      ? node.children.map((c) => (c.dir ? `${c.name}/` : c.name)).join("  ")
      : node.name;

  const execute = (raw: string) => {
    const [name = "", ...rest] = raw.trim().split(/\s+/);
    const cmd = name.toLowerCase();
    const arg = rest.join(" ");
    const path = rest.find((a) => a === "-" || !a.startsWith("-")) ?? "";

    if (name.startsWith("./") || name.startsWith("~/") || name.startsWith("/")) {
      const found = resolve(name);
      if (!found) return push("out", t("fs.missing", { cmd: name, path: name }));
      if (found.node.dir) return push("out", t("fs.isDir", { cmd: name, path: name }));
      if (!found.node.exec || !found.node.open) {
        return push("out", t("fs.denied", { path: name }));
      }
      return launch(found.node.open, found.node.name);
    }

    switch (cmd) {
      case "":
        return;
      case "clear":
        setLines([]);
        return;
      case "help": {
        const rows = COMMANDS.map(
          (c) => `  ${(HELP_USAGE[c] ?? c).padEnd(16)}${t(`help.${c}`)}`,
        );
        return push("out", [t("help.title"), ...rows].join("\n"));
      }
      case "about":
        return push("out", tAbout("description1"));
      case "projects": {
        const rows = projects.map((p, i) => {
          const url = p.deployUrl ?? p.githubUrl;
          return [
            `[${i + 1}] ${tProjects(`items.${p.id - 1}.title`)} (${p.type})`,
            `    ${tProjects(`items.${p.id - 1}.description`)}`,
            url ? `    ${url}` : "",
          ]
            .filter(Boolean)
            .join("\n");
        });
        return push("out", [...rows, t("projectsHint")].join("\n\n"));
      }
      case "experience":
        return push(
          "out",
          [
            `${tExperience("items.0.role")} @ ${tExperience("items.0.company")}`,
            tExperience("items.0.date"),
            "",
            tExperience("items.0.description"),
          ].join("\n"),
        );
      case "stack": {
        const rows = stackCategories.map(
          (c) =>
            `${tStack(`categories.${c.key}` as Parameters<typeof tStack>[0]).padEnd(14)}${c.items
              .map((i) => i.name)
              .join(", ")}`,
        );
        return push("out", rows.join("\n"));
      }
      case "contact":
        return push(
          "out",
          [
            `github    ${socials.github}`,
            `linkedin  ${socials.linkedin}`,
            `email     ${socials.email.replace("mailto:", "")}`,
          ].join("\n"),
        );
      case "ls": {
        const found = resolve(path || ".");
        if (!found) return push("out", t("fs.missing", { cmd, path }));
        return push("out", listing(found.node));
      }
      case "cd": {
        let target: string[];
        if (!path || path === "~") {
          target = [];
        } else if (path === "-") {
          target = prevCwd.current;
        } else {
          const found = resolve(path);
          if (!found) return push("out", t("fs.missing", { cmd, path }));
          if (!found.node.dir) return push("out", t("fs.notDir", { cmd, path }));
          target = found.parts;
        }
        prevCwd.current = cwd;
        setCwd(target);
        return;
      }
      case "pwd":
        return push("out", cwd.length ? `${HOME}/${cwd.join("/")}` : HOME);
      case "cat": {
        if (!path) return push("out", t("catUsage"));
        const found = resolve(path);
        if (!found) return push("out", t("fs.missing", { cmd, path }));
        const node = found.node;
        if (node.dir) return push("out", t("fs.isDir", { cmd, path }));
        if (node.exec) return push("out", t("fs.binary", { name: node.name }));
        return push("out", node.content ?? "");
      }
      case "open": {
        if (!path) {
          const here = walk(cwd);
          if (cwd.length && here?.node.open) {
            return launch(here.node.open, displayPath(cwd));
          }
          return push("out", t("openUsage"));
        }
        const found = resolve(path);
        if (found?.node.open) return launch(found.node.open, found.node.name);
        const alias = OPEN_TARGETS[path.toLowerCase()];
        if (alias) return launch(alias, path.toLowerCase());
        if (found) {
          if (found.node.dir) return push("out", t("openUsage"));
          return push("out", found.node.content ?? "");
        }
        return push("out", t("fs.missing", { cmd, path }));
      }
      case "play": {
        const game = arg.toLowerCase();
        if (game && !GAMES.includes(game)) return push("out", t("playUsage"));
        push("out", t("playStart", { name: game || "snake" }));
        return onOpen("game", game || undefined);
      }
      case "theme": {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        setTheme(next);
        return push("out", t("themeSet", { mode: next }));
      }
      case "lang": {
        const next = arg.toLowerCase();
        if (next !== "pt" && next !== "en") return push("out", t("langUsage"));
        if (next === locale) return push("out", t("langSame"));
        push("out", t("langSwitching"));
        const p = pathname.replace(/^\/(en|pt)/, "") || "/";
        return router.push(`/${next}${p}`);
      }
      case "whoami":
        return push("out", "joao");
      case "date":
        return push("out", new Date().toLocaleString(locale));
      case "echo":
        return push("out", arg);
      case "sudo":
        return push("out", t("sudo"));
      case "rm":
        return push("out", t("rm"));
      default:
        return push("out", t("notFound", { cmd: name }));
    }
  };

  const submit = () => {
    const raw = value;
    push("cmd", raw, promptFor(cwd));
    if (raw.trim()) history.current.push(raw);
    cursor.current = history.current.length;
    setValue("");
    execute(raw);
  };

  const complete = () => {
    const tokens = value.split(" ");
    const token = tokens[tokens.length - 1];
    const head = tokens.slice(0, -1).join(" ");
    const first = tokens[0].toLowerCase();
    const isPath =
      tokens.length > 1
        ? PATH_COMMANDS.has(first)
        : /^(\.\/|~\/|\/)/.test(token);

    let options: string[];
    let base = "";
    if (isPath) {
      const slash = token.lastIndexOf("/");
      base = token.slice(0, slash + 1);
      const prefix = token.slice(slash + 1).toLowerCase();
      const dir = resolve(base || ".");
      if (!dir?.node.dir) return;
      options = dir.node.children
        .filter((c) => (first === "cd" ? c.dir : true))
        .filter((c) => c.name.toLowerCase().startsWith(prefix))
        .map((c) => (c.dir ? `${c.name}/` : c.name));
    } else if (tokens.length === 1 && token) {
      options = COMMANDS.filter((c) => c.startsWith(token.toLowerCase()));
    } else {
      return;
    }

    if (!options.length) return;
    const join = (s: string) => (head ? `${head} ${base}${s}` : `${base}${s}`);
    if (options.length === 1) {
      const done = options[0];
      setValue(join(done.endsWith("/") || isPath ? done : `${done} `));
      return;
    }
    const shared = commonPrefix(options);
    if (shared.length > token.length - base.length) {
      setValue(join(shared));
    } else {
      push("cmd", value, promptFor(cwd));
      push("out", options.join("  "));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cursor.current > 0) {
        cursor.current -= 1;
        setValue(history.current[cursor.current] ?? "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cursor.current < history.current.length) {
        cursor.current += 1;
        setValue(history.current[cursor.current] ?? "");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div
      ref={scrollRef}
      onClick={() => inputRef.current?.focus({ preventScroll: true })}
      className="h-[min(28rem,60dvh)] cursor-text overflow-y-auto overscroll-contain bg-black p-4 font-mono text-[13px] leading-relaxed text-neutral-100 group-data-[snapped]/window:h-full max-sm:h-full sm:text-sm"
    >
      {lines.map((line) => (
        <p key={line.id} className="break-words whitespace-pre-wrap">
          {line.kind === "cmd" ? (
            <>
              <span className="font-bold">{line.prompt} </span>
              {line.text}
            </>
          ) : (
            <span className="text-neutral-300">{line.text}</span>
          )}
        </p>
      ))}
      <label className="flex items-center gap-2">
        <span className="shrink-0 font-bold">{promptFor(cwd)}</span>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="terminal"
          className="min-w-0 flex-1 bg-transparent text-base text-neutral-100 caret-white outline-none sm:text-sm"
        />
      </label>
    </div>
  );
}
