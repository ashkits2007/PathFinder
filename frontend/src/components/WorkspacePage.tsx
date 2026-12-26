import { type DragEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Command,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  GitBranch,
  History,
  Home,
  Menu,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  checkHealth,
  getApiBaseUrl,
  runLiterature,
  runResearch,
  setApiBaseUrlOverride,
} from "../lib/api";
import {
  GITHUB_URL_RE,
  LANGUAGE_OPTIONS,
  SUGGESTED_PROMPTS,
  TRANSLATIONS,
} from "../lib/i18n";
import type {
  HealthState,
  HistoryItem,
  ResearchMode,
  ResearchResult,
  ResponseLanguage,
} from "../types";
import { BrandLogo } from "./BrandLogo";
import { EmeraldMoonScene } from "./EmeraldMoonScene";
import { SpotlightCard } from "./SpotlightCard";

type WorkspaceView = "workspace" | "history" | "settings";
type ResultTab = "plan" | "notes" | "trace" | "sources";
type ThemeMode = "obsidian" | "forest";

const HISTORY_KEY = "pf2-history";
const LANG_KEY = "pf2-language";
const THEME_KEY = "pf2-theme";
const EASE = [0.22, 1, 0.36, 1] as const;

interface WorkspacePageProps {
  initialMode?: ResearchMode;
  onGoHome: () => void;
}

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLanguage(): ResponseLanguage {
  try {
    const saved = localStorage.getItem(LANG_KEY) as ResponseLanguage | null;
    if (saved && LANGUAGE_OPTIONS.includes(saved)) return saved;
  } catch {
    // Ignore storage errors.
  }
  return "English";
}

function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "forest" || saved === "obsidian") return saved;
  } catch {
    // Ignore storage errors.
  }
  return "obsidian";
}

export function WorkspacePage({ initialMode = "git", onGoHome }: WorkspacePageProps) {
  const [view, setView] = useState<WorkspaceView>("workspace");
  const [mode, setMode] = useState<ResearchMode>(initialMode);
  const [language, setLanguage] = useState<ResponseLanguage>(loadLanguage);
  const [theme, setTheme] = useState<ThemeMode>(loadTheme);

  const [query, setQuery] = useState("");
  const [repoLink, setRepoLink] = useState("");
  const [docLink, setDocLink] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("plan");
  const [resultExpanded, setResultExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);
  const [commandOpen, setCommandOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [health, setHealth] = useState<HealthState>({ state: "checking" });
  const [apiBaseInput, setApiBaseInput] = useState(() => getApiBaseUrl());

  const cmdInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queryRef = useRef<HTMLTextAreaElement | null>(null);

  const t = TRANSLATIONS[language];

  const pingHealth = useCallback(async () => {
    setHealth({ state: "checking" });
    try {
      const res = await checkHealth();
      setHealth({ state: "online", service: res.service || "PATHFINDER API" });
    } catch (err) {
      setHealth({
        state: "offline",
        message: err instanceof Error ? err.message : "Backend unreachable",
      });
    }
  }, []);

  useEffect(() => {
    void pingHealth();
  }, [pingHealth]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
    } catch {
      // Ignore quota errors.
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // Ignore storage errors.
    }
  }, [language]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((open) => !open);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (commandOpen) {
      window.setTimeout(() => cmdInputRef.current?.focus(), 40);
    }
  }, [commandOpen]);

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.query.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        (item.data.repo_link || "").toLowerCase().includes(q)
    );
  }, [history, searchTerm]);

  const handleNewSession = () => {
    setView("workspace");
    setResult(null);
    setErrorMsg(null);
    setQuery("");
    setRepoLink("");
    setDocLink("");
    setFiles([]);
    setActiveTab("plan");
    setSidebarOpen(false);
    setCommandOpen(false);
    window.setTimeout(() => queryRef.current?.focus(), 40);
  };

  const handleOpenHistoryItem = (item: HistoryItem) => {
    setResult(item.data);
    setQuery(item.query);
    setMode(item.mode);
    if (item.mode === "git") setRepoLink(item.data.repo_link || "");
    else setDocLink(item.data.repo_link || "");
    setErrorMsg(null);
    setActiveTab("plan");
    setResultExpanded(true);
    setView("workspace");
    setSidebarOpen(false);
    setCommandOpen(false);
  };

  const addSelectedFiles = (incoming: FileList | File[]) => {
    const allowed = [".pdf", ".txt", ".pptx"];
    const next: File[] = [];
    for (const file of Array.from(incoming)) {
      const lower = file.name.toLowerCase();
      if (allowed.some((ext) => lower.endsWith(ext))) next.push(file);
    }
    if (next.length !== Array.from(incoming).length) {
      setErrorMsg("Only PDF, TXT, and PPTX files are supported.");
    } else {
      setErrorMsg(null);
    }
    setFiles((prev) => [...prev, ...next]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) addSelectedFiles(e.dataTransfer.files);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const queryClean = query.trim();
    const repoClean = repoLink.trim();
    const docClean = docLink.trim();

    if (!queryClean) {
      setErrorMsg(t.emptyPrompt);
      return;
    }
    if (mode === "git" && repoClean && !GITHUB_URL_RE.test(repoClean)) {
      setErrorMsg(t.badRepo);
      return;
    }

    setIsLoading(true);
    try {
      const payload =
        mode === "git"
          ? await runResearch({
              query: queryClean,
              repo_link: repoClean,
              response_language: language,
            })
          : await runLiterature({
              query: queryClean,
              response_language: language,
              doc_link: docClean,
              files,
            });

      const parsedFiles =
        mode === "lit"
          ? [...files.map((f) => f.name), ...(docClean ? [docClean] : [])]
          : [];

      const now = new Date();
      const formattedResult: ResearchResult = {
        ...payload,
        query: queryClean,
        repo_link: mode === "git" ? repoClean : docClean,
        parsed_files: parsedFiles,
        mode,
        language,
        created_at: now.toISOString(),
      };

      const item: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        query: queryClean,
        time: now.toLocaleString([], {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
        domain: formattedResult.domain || "theoretical",
        mode,
        data: formattedResult,
      };

      setResult(formattedResult);
      setResultExpanded(true);
      setHistory((prev) => [item, ...prev.slice(0, 29)]);
      setActiveTab("plan");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const buildReportMarkdown = (res: ResearchResult): string => {
    const domainLabel = res.domain === "software" ? t.software : t.theoretical;
    return [
      "# PATHFINDER 2.0 — Research Synthesis Report",
      "",
      `- **Date:** ${res.created_at}`,
      `- **Query:** ${res.query}`,
      `- **Target Domain:** ${domainLabel}`,
      `- **Language:** ${res.language}`,
      `- **Repository/Source:** ${res.repo_link || "None Provided"}`,
      "",
      "---",
      "",
      `## ${t.planTab}`,
      "",
      res.plan || "No synthesis roadmap returned.",
      "",
      "---",
      "",
      `## ${t.notesTab}`,
      "",
      res.raw_markdown || "No auxiliary research notes attached.",
    ].join("\n");
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([buildReportMarkdown(result)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pathfinder-plan-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(buildReportMarkdown(result));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg("Clipboard access is unavailable in this browser.");
    }
  };

  const handleSaveApiBase = () => {
    setApiBaseUrlOverride(apiBaseInput);
    void pingHealth();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onGoHome}
          className="cursor-pointer focus:outline-none"
          title="Back to landing page"
        >
          <BrandLogo compact />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#8ea39d] hover:bg-white/5 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Understated secondary button so Synthesize Plan remains the single primary CTA */}
      <button
        type="button"
        onClick={handleNewSession}
        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[0.85rem] font-medium text-[#e4f0ec] transition hover:border-emerald-300/28 hover:bg-emerald-400/10"
      >
        <Plus className="h-4 w-4 text-emerald-300" />
        {t.newSession}
      </button>

      <nav className="space-y-0.5 text-[0.87rem]" aria-label="Workspace navigation">
        {[
          { id: "workspace" as const, label: "Workspace", icon: Home },
          { id: "history" as const, label: "Research History", icon: History },
          { id: "settings" as const, label: t.settings, icon: Settings },
        ].map(({ id, label, icon: Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setView(id);
                setSidebarOpen(false);
              }}
              className={`relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-medium transition ${
                active
                  ? "text-[#f2f7f5]"
                  : "text-[#839992] hover:bg-white/[0.03] hover:text-[#d7e5e0]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.055]"
                  transition={{ type: "spring", stiffness: 280, damping: 30 }}
                />
              )}
              <Icon className={`relative z-10 h-4 w-4 ${active ? "text-emerald-300" : ""}`} />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.07] pt-4">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.1em] text-[#6d847d]">
            {t.recentSessions}
          </span>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setView("history")}
              className="cursor-pointer text-[0.72rem] text-emerald-300/85 hover:text-emerald-200"
            >
              View all
            </button>
          )}
        </div>

        <div className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
          {history.length === 0 ? (
            <p className="px-1 text-[0.78rem] leading-relaxed text-[#647b74]">
              {t.noHistory}
            </p>
          ) : (
            history.slice(0, 7).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenHistoryItem(item)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.8rem] text-[#9eb5ae] transition hover:bg-white/[0.04] hover:text-white"
              >
                <span
                  className={`h-1.5 w-1.5 flex-none rounded-full ${
                    item.domain === "software" ? "bg-emerald-300/85" : "bg-cyan-200/75"
                  }`}
                />
                <span className="truncate">{item.query}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Bottom Health & Links */}
      <div className="mt-auto space-y-2.5 border-t border-white/[0.07] pt-4">
        <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[0.73rem] text-[#839a93]">API Health</span>
            <button
              type="button"
              onClick={() => void pingHealth()}
              className="cursor-pointer text-[0.72rem] text-emerald-300/85 hover:text-emerald-200"
            >
              Check
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[0.78rem]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health.state === "online"
                  ? "bg-emerald-400"
                  : health.state === "checking"
                  ? "bg-amber-300"
                  : "bg-rose-400"
              }`}
            />
            <span className="truncate text-[#cddcd7]">
              {health.state === "online"
                ? health.service
                : health.state === "checking"
                ? "Checking /health…"
                : "Offline / unreachable"}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between px-1 text-[0.78rem] text-[#788f88]">
          <a
            href="/docs"
            className="inline-flex items-center gap-1 transition hover:text-emerald-200"
          >
            API Docs <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex cursor-pointer items-center gap-1 transition hover:text-emerald-200"
          >
            <ArrowLeft className="h-3 w-3" /> Home
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen overflow-x-clip bg-[var(--pf-bg)] text-[var(--pf-text)]">
      {/* Stationary Emerald Moon + Continuously Flowing Silk Liquid */}
      <EmeraldMoonScene />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-r from-[#040607]/84 via-[#040607]/50 to-transparent"
      />

      {/* Desktop Sidebar */}
      <aside className="sticky top-0 z-20 hidden h-screen w-[264px] flex-none border-r border-white/[0.07] bg-[#040708]/72 backdrop-blur-2xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-[276px] border-r border-white/10 bg-[#050809]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Ctrl+K Command Palette */}
      <AnimatePresence>
        {commandOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-24 backdrop-blur-sm"
            onClick={() => setCommandOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.22, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="pf-glass w-full max-w-xl overflow-hidden rounded-2xl"
            >
              <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3.5">
                <Search className="h-4 w-4 text-emerald-300/85" />
                <input
                  ref={cmdInputRef}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search saved sessions or jump to an action…"
                  className="flex-1 bg-transparent text-[0.92rem] text-white placeholder-[#6f867f] outline-none"
                />
                <kbd className="rounded border border-white/12 px-1.5 py-0.5 font-mono text-[0.68rem] text-[#9eb5ae]">
                  ESC
                </kbd>
              </div>
              <div className="max-h-72 overflow-y-auto p-2">
                <div className="px-2 py-1.5 text-[0.68rem] font-medium uppercase tracking-[0.08em] text-[#6d847d]">
                  Quick Actions
                </div>
                {[
                  { label: "New Research Session", action: handleNewSession },
                  {
                    label: "Switch to GitHub Codebase Mode",
                    action: () => {
                      setMode("git");
                      setView("workspace");
                      setCommandOpen(false);
                    },
                  },
                  {
                    label: "Switch to Literature & Documents Mode",
                    action: () => {
                      setMode("lit");
                      setView("workspace");
                      setCommandOpen(false);
                    },
                  },
                  {
                    label: "Open Settings & Environment",
                    action: () => {
                      setView("settings");
                      setCommandOpen(false);
                    },
                  },
                ].map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={a.action}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-[0.86rem] text-[#d5e3df] transition hover:bg-white/[0.06]"
                  >
                    {a.label}
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-300/80" />
                  </button>
                ))}

                {filteredHistory.length > 0 && (
                  <>
                    <div className="mt-2 px-2 py-1.5 text-[0.68rem] font-medium uppercase tracking-[0.08em] text-[#6d847d]">
                      Saved Sessions
                    </div>
                    {filteredHistory.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenHistoryItem(item)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[0.84rem] text-[#b9ccc6] transition hover:bg-white/[0.05]"
                      >
                        <span className="truncate">{item.query}</span>
                        <span className="flex-none font-mono text-[0.68rem] text-[#738a83]">
                          {item.time}
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/[0.07] bg-[#040607]/62 px-4 py-3 backdrop-blur-xl sm:px-7">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-white/10 p-2 text-[#a7beb7] hover:bg-white/5 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex max-w-sm flex-1 cursor-pointer items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2 text-[0.83rem] text-[#7b928b] transition hover:border-white/16 hover:text-[#cbdcd6]"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5" />
              Search or jump…
            </span>
            <kbd className="hidden items-center gap-0.5 rounded border border-white/10 px-1.5 py-0.5 font-mono text-[0.66rem] sm:inline-flex">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "obsidian" ? "forest" : "obsidian"))}
              title="Toggle workspace atmosphere"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-[0.78rem] text-[#9eb5ae] transition hover:border-white/18 hover:text-white"
            >
              <Palette className="h-3.5 w-3.5 text-emerald-300/80" />
              <span className="hidden capitalize sm:inline">{theme}</span>
            </button>
            <select
              aria-label={t.language}
              value={language}
              onChange={(e) => setLanguage(e.target.value as ResponseLanguage)}
              className="hidden rounded-xl border border-white/[0.08] bg-[#070b0d] px-3 py-2 text-[0.78rem] text-[#cbdcd6] outline-none focus:border-emerald-300/35 sm:block"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-7 lg:py-12">
          {view === "workspace" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <div className="mb-8 max-w-xl">
                <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-emerald-300/80">
                  {t.tagline}
                </div>
                <h1 className="mt-3 text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.036em] text-[#f4faf7]">
                  {t.welcomeHeading}
                </h1>
                <p className="mt-2.5 text-[0.96rem] leading-relaxed text-[#94aba4]">
                  {t.welcomeSub}
                </p>
              </div>

              {/* Sliding Optical Glass Mode Switch */}
              <div
                role="tablist"
                aria-label="Research mode"
                className="pf-glass-soft mb-5 inline-flex w-full flex-col gap-1 rounded-2xl p-1 sm:w-auto sm:flex-row"
              >
                {[
                  { id: "git" as const, label: t.gitMode, icon: GitBranch },
                  { id: "lit" as const, label: t.litMode, icon: BookOpen },
                ].map(({ id, label, icon: Icon }) => {
                  const active = mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMode(id);
                        setErrorMsg(null);
                      }}
                      className={`relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-[0.86rem] font-medium transition ${
                        active ? "text-[#effaf6]" : "text-[#8ca39c] hover:text-[#d9e7e2]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="pf-mode-pill"
                          transition={{ type: "spring", stiffness: 290, damping: 32 }}
                          className="absolute inset-0 rounded-xl border border-emerald-300/24 bg-gradient-to-r from-emerald-500/20 to-teal-400/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-4 w-4 ${active ? "text-emerald-300" : ""}`}
                      />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quiet Integrated Glass Composer */}
              <form onSubmit={handleSubmit} className="pf-composer rounded-3xl p-5 sm:p-6">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="pf-query"
                    className="text-[0.76rem] font-medium uppercase tracking-[0.09em] text-[#9bb1aa]"
                  >
                    {t.promptLabel}
                  </label>
                  <span className="font-mono text-[0.7rem] text-[#789189]">
                    {mode === "git" ? "Gemini · TinyFish" : "Parser · Ollama RAG"}
                  </span>
                </div>

                <textarea
                  ref={queryRef}
                  id="pf-query"
                  rows={4}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.promptPlaceholder}
                  className="w-full resize-y rounded-2xl border border-white/[0.08] bg-black/35 p-4 text-[0.95rem] leading-relaxed text-white placeholder-[#5c736c] outline-none transition focus:border-emerald-300/32"
                />

                <AnimatePresence mode="wait">
                  {mode === "git" ? (
                    <motion.div
                      key="git-panel"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.24, ease: EASE }}
                      className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
                    >
                      <div className="flex-1">
                        <label
                          htmlFor="pf-repo"
                          className="mb-1.5 block text-[0.78rem] text-[#90a7a0]"
                        >
                          {t.repoLabel}
                        </label>
                        <div className="relative">
                          <FolderGit2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647b74]" />
                          <input
                            id="pf-repo"
                            type="url"
                            value={repoLink}
                            onChange={(e) => setRepoLink(e.target.value)}
                            placeholder="https://github.com/owner/repository"
                            className="w-full rounded-xl border border-white/[0.08] bg-black/35 py-2.5 pl-10 pr-3 text-[0.9rem] text-white placeholder-[#566d66] outline-none transition focus:border-emerald-300/32"
                          />
                        </div>
                        <p className="mt-1.5 text-[0.74rem] text-[#6d847d]">{t.repoOptional}</p>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="pf-btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-[0.9rem] font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:mb-6"
                      >
                        <Sparkles className="h-4 w-4" />
                        {t.runCta}
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="lit-panel"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.24, ease: EASE }}
                      className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12"
                    >
                      <div className="md:col-span-7">
                        <div className="mb-1.5 text-[0.78rem] text-[#90a7a0]">
                          {t.uploadLabel}
                        </div>
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragActive(true);
                          }}
                          onDragLeave={() => setDragActive(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-5 text-center transition ${
                            dragActive
                              ? "border-emerald-300/45 bg-emerald-400/10"
                              : "border-white/12 bg-black/30 hover:border-emerald-300/30"
                          }`}
                        >
                          <Upload className="mb-2 h-4.5 w-4.5 text-emerald-300/85" />
                          <span className="text-[0.83rem] text-[#c2d6cf]">
                            Drop PDF, PPTX, or TXT files here, or click to browse
                          </span>
                          <span className="mt-1 text-[0.72rem] text-[#6d847d]">
                            Requires OLLAMA_BASE_URL · Vercel uploads capped at 4.5 MB
                          </span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.txt,.pptx"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.length) addSelectedFiles(e.target.files);
                              e.target.value = "";
                            }}
                          />
                        </div>

                        {files.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {files.map((file, idx) => (
                              <span
                                key={`${file.name}-${idx}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[0.76rem] text-[#d3e5df]"
                              >
                                <FileText className="h-3.5 w-3.5 text-emerald-300/85" />
                                {file.name}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFiles((prev) => prev.filter((_, i) => i !== idx));
                                  }}
                                  aria-label={`Remove ${file.name}`}
                                  className="cursor-pointer hover:text-white"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col justify-between gap-3 md:col-span-5">
                        <div>
                          <label
                            htmlFor="pf-doc-link"
                            className="mb-1.5 block text-[0.78rem] text-[#90a7a0]"
                          >
                            {t.docLinkLabel}
                          </label>
                          <input
                            id="pf-doc-link"
                            type="url"
                            value={docLink}
                            onChange={(e) => setDocLink(e.target.value)}
                            placeholder="https://arxiv.org/abs/..."
                            className="w-full rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5 text-[0.9rem] text-white placeholder-[#566d66] outline-none transition focus:border-emerald-300/32"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isLoading}
                          className="pf-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-[0.9rem] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Sparkles className="h-4 w-4" />
                          {t.runCta}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {isLoading && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-5 rounded-2xl border border-emerald-300/18 bg-emerald-400/[0.06] p-4"
                  >
                    <div className="flex items-center justify-between gap-3 text-[0.86rem] font-medium text-emerald-100">
                      <span>{t.running}</span>
                      <span className="font-mono text-[0.7rem] text-emerald-200/75">
                        Awaiting API response
                      </span>
                    </div>
                    <div className="pf-progress-beam mt-3 h-1 w-full rounded-full bg-white/[0.08]" />
                    <p className="mt-2.5 text-[0.75rem] text-[#8ea69f]">
                      {mode === "git"
                        ? "Backend executes intent classification, TinyFish context retrieval, and Gemini plan synthesis in one request."
                        : "Backend parses uploaded documents and invokes the configured Ollama RAG endpoint in one request."}
                    </p>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-3.5 text-[0.86rem] text-rose-200"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-rose-300" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </form>

              {/* Editorial Starting Point List (quiet, cohesive) */}
              {!result && (
                <section className="mt-10">
                  <div className="mb-3 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-[#738a83]">
                    Templates
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SUGGESTED_PROMPTS.map((item) => (
                      <SpotlightCard
                        key={item.id}
                        asButton
                        onClick={() => {
                          setQuery(item.desc);
                          setMode(item.mode);
                          setErrorMsg(null);
                          queryRef.current?.focus();
                        }}
                        className="rounded-2xl p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-emerald-300/80">
                            {item.tag}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#6f867f] transition group-hover:translate-x-0.5 group-hover:text-emerald-200" />
                        </div>
                        <h3 className="mt-2 text-[0.92rem] font-semibold text-[#f1f7f4]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[0.8rem] leading-relaxed text-[#859c95]">
                          {item.desc}
                        </p>
                      </SpotlightCard>
                    ))}
                  </div>
                </section>
              )}

              {/* Results Workspace */}
              {result && (
                <motion.section
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="mt-9 space-y-5"
                >
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="pf-glass rounded-2xl p-4 md:col-span-6">
                      <div className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[#748b84]">
                        Objective
                      </div>
                      <div className="mt-1 text-[0.94rem] font-medium text-white">
                        {result.query}
                      </div>
                      {result.repo_link && (
                        <div className="mt-1 truncate font-mono text-[0.74rem] text-emerald-300/80">
                          {result.repo_link}
                        </div>
                      )}
                    </div>
                    <div className="pf-glass rounded-2xl p-4 md:col-span-3">
                      <div className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[#748b84]">
                        {t.domainLabel}
                      </div>
                      <div className="mt-1.5 text-[0.96rem] font-medium text-emerald-200">
                        {result.domain === "software" ? t.software : t.theoretical}
                      </div>
                    </div>
                    <div className="pf-glass rounded-2xl p-4 md:col-span-3">
                      <div className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[#748b84]">
                        {t.statusLabel}
                      </div>
                      <div className="mt-1.5 text-[0.96rem] font-medium capitalize text-white">
                        {result.status}
                      </div>
                    </div>
                  </div>

                  <div className="pf-glass rounded-3xl p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                      <div role="tablist" aria-label="Results" className="flex flex-wrap gap-1">
                        {[
                          { id: "plan" as const, label: t.planTab, icon: Code2 },
                          { id: "notes" as const, label: t.notesTab, icon: FileText },
                          { id: "trace" as const, label: t.traceTab, icon: Activity },
                          { id: "sources" as const, label: t.sourcesTab, icon: BookOpen },
                        ].map(({ id, label, icon: Icon }) => {
                          const active = activeTab === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => {
                                setActiveTab(id);
                                setResultExpanded(true);
                              }}
                              className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-[0.82rem] font-medium transition ${
                                active ? "text-emerald-100" : "text-[#839a93] hover:text-white"
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="pf-result-tab"
                                  transition={{ type: "spring", stiffness: 290, damping: 32 }}
                                  className="absolute inset-0 rounded-xl border border-emerald-300/20 bg-emerald-400/12"
                                />
                              )}
                              <Icon className="relative z-10 h-3.5 w-3.5" />
                              <span className="relative z-10">{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setResultExpanded((v) => !v)}
                          aria-expanded={resultExpanded}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[0.78rem] text-[#b4cbc4] transition hover:border-white/20"
                        >
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition ${resultExpanded ? "rotate-180" : ""}`}
                          />
                          {resultExpanded ? "Collapse" : "Expand"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.78rem] font-medium text-[#d5e3df] transition hover:border-white/20"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownload}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300/24 bg-emerald-400/10 px-3 py-1.5 text-[0.78rem] font-medium text-emerald-100 transition hover:bg-emerald-400/18"
                        >
                          <Download className="h-3.5 w-3.5" /> {t.exportMd}
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {resultExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3, ease: EASE }}
                          className="overflow-hidden"
                        >
                          {activeTab === "plan" && (
                            <div className="pf-prose">
                              {result.plan ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {result.plan}
                                </ReactMarkdown>
                              ) : (
                                <p className="text-[#8aa19a]">
                                  No synthesis roadmap returned by model.
                                </p>
                              )}
                            </div>
                          )}

                          {activeTab === "notes" && (
                            <div className="pf-prose">
                              {result.raw_markdown ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {result.raw_markdown}
                                </ReactMarkdown>
                              ) : (
                                <p className="text-[#8aa19a]">
                                  No auxiliary research notes were retrieved for this query.
                                </p>
                              )}
                            </div>
                          )}

                          {activeTab === "trace" && (
                            <div className="space-y-3">
                              {[
                                {
                                  num: "1",
                                  title: "Intent & Domain Classification",
                                  desc: `Classified as "${result.domain}" by the LangGraph intent analyzer.`,
                                },
                                {
                                  num: "2",
                                  title: "Context Retrieval",
                                  desc:
                                    result.mode === "git"
                                      ? "Fetched repository markdown context via TinyFish (when TINYFISH_API_KEY and repo URL were provided)."
                                      : "Extracted uploaded PDF, PPTX, and TXT contents for literature context.",
                                },
                                {
                                  num: "3",
                                  title: "Engineering Roadmap Synthesis",
                                  desc: `Generated response in ${result.language} via the routed LangGraph synthesis node.`,
                                },
                              ].map((step) => (
                                <div
                                  key={step.num}
                                  className="flex items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-black/25 p-4"
                                >
                                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full border border-emerald-300/20 bg-emerald-400/10 font-mono text-[0.74rem] text-emerald-200">
                                    {step.num}
                                  </span>
                                  <div>
                                    <div className="text-[0.9rem] font-medium text-white">
                                      {step.title}
                                    </div>
                                    <p className="mt-1 text-[0.83rem] text-[#8ca39c]">{step.desc}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {activeTab === "sources" && (
                            <div className="space-y-2.5">
                              {result.parsed_files && result.parsed_files.length > 0 ? (
                                result.parsed_files.map((src) => (
                                  <div
                                    key={src}
                                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-black/25 px-4 py-3 font-mono text-[0.8rem] text-[#cfe3dc]"
                                  >
                                    <FileText className="h-4 w-4 flex-none text-emerald-300/80" />
                                    <span className="truncate">{src}</span>
                                  </div>
                                ))
                              ) : result.repo_link ? (
                                <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-black/25 px-4 py-3 font-mono text-[0.8rem] text-[#cfe3dc]">
                                  <FolderGit2 className="h-4 w-4 flex-none text-emerald-300/80" />
                                  <span className="truncate">{result.repo_link}</span>
                                </div>
                              ) : (
                                <p className="text-[0.9rem] text-[#8aa19a]">
                                  No dedicated documents or repository links were attached to this
                                  session.
                                </p>
                              )}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.section>
              )}
            </motion.div>
          )}

          {view === "history" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-[1.8rem] font-bold tracking-[-0.03em] text-white">
                    Research History
                  </h1>
                  <p className="mt-1 text-[0.9rem] text-[#8ca39c]">
                    Saved locally in your browser. Click any session to restore its full report.
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2 text-[0.82rem] font-medium text-rose-200 transition hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear History
                  </button>
                )}
              </div>

              {filteredHistory.length === 0 ? (
                <div className="pf-glass rounded-3xl p-12 text-center">
                  <Clock className="mx-auto mb-3 h-6 w-6 text-[#698079]" />
                  <p className="text-[0.94rem] text-[#9eb5ae]">
                    {searchTerm.trim() ? "No sessions matched your search." : t.noHistory}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredHistory.map((item) => (
                    <SpotlightCard
                      key={item.id}
                      asButton
                      onClick={() => handleOpenHistoryItem(item)}
                      className="rounded-2xl p-4"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-[0.68rem] uppercase ${
                                item.domain === "software"
                                  ? "text-emerald-300/85"
                                  : "text-cyan-200/80"
                              }`}
                            >
                              {item.domain}
                            </span>
                            <span className="text-[0.74rem] text-[#6d847d]">· {item.time}</span>
                          </div>
                          <div className="mt-1 truncate text-[0.94rem] font-medium text-white">
                            {item.query}
                          </div>
                          {item.data.repo_link && (
                            <div className="mt-0.5 truncate font-mono text-[0.74rem] text-[#7c938c]">
                              {item.data.repo_link}
                            </div>
                          )}
                        </div>
                        <ArrowRight className="h-4 w-4 flex-none text-[#7b928b] transition group-hover:text-emerald-200" />
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {view === "settings" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="space-y-6"
            >
              <div>
                <h1 className="text-[1.8rem] font-bold tracking-[-0.03em] text-white">
                  {t.settings}
                </h1>
                <p className="mt-1 text-[0.9rem] text-[#8ca39c]">
                  Configure language, atmosphere, and your FastAPI backend endpoint.
                </p>
              </div>

              <div className="pf-glass space-y-5 rounded-3xl p-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-lang"
                      className="mb-1.5 block text-[0.82rem] font-medium text-[#c5dbd4]"
                    >
                      {t.language}
                    </label>
                    <select
                      id="settings-lang"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as ResponseLanguage)}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-[0.9rem] text-white outline-none focus:border-emerald-300/35"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="settings-theme"
                      className="mb-1.5 block text-[0.82rem] font-medium text-[#c5dbd4]"
                    >
                      Workspace Atmosphere
                    </label>
                    <select
                      id="settings-theme"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value as ThemeMode)}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-[0.9rem] text-white outline-none focus:border-emerald-300/35"
                    >
                      <option value="obsidian">Obsidian Dark</option>
                      <option value="forest">Deep Emerald Forest</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-white/[0.08] pt-5">
                  <label
                    htmlFor="settings-api-base"
                    className="mb-1.5 block text-[0.82rem] font-medium text-[#c5dbd4]"
                  >
                    FastAPI Backend Base URL Override
                  </label>
                  <p className="mb-2.5 text-[0.78rem] text-[#789089]">
                    Leave blank to use same-origin routes (<code>/api/research</code>,{" "}
                    <code>/api/literature</code>, <code>/health</code>) or{" "}
                    <code>VITE_API_BASE_URL</code>.
                  </p>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      id="settings-api-base"
                      type="url"
                      value={apiBaseInput}
                      onChange={(e) => setApiBaseInput(e.target.value)}
                      placeholder="https://your-backend.example.com"
                      className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 font-mono text-[0.86rem] text-white placeholder-[#566d66] outline-none focus:border-emerald-300/35"
                    />
                    <button
                      type="button"
                      onClick={handleSaveApiBase}
                      className="pf-btn-primary cursor-pointer rounded-xl px-5 py-2.5 text-[0.86rem] font-semibold"
                    >
                      Save &amp; Check
                    </button>
                  </div>
                  <div className="mt-3 text-[0.8rem] text-[#9eb5ae]">
                    Active endpoints:{" "}
                    <code className="text-emerald-200/90">
                      {getApiBaseUrl() || "(same origin)"}/api/research
                    </code>{" "}
                    ·{" "}
                    <code className="text-emerald-200/90">
                      {getApiBaseUrl() || "(same origin)"}/api/literature
                    </code>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
