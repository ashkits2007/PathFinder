import { useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Database,
  FileText,
  GitBranch,
  Globe2,
  Layers,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { HeroLiquidGlass3D } from "./HeroLiquidGlass3D";
import { SpotlightCard } from "./SpotlightCard";

interface LandingPageProps {
  onLaunch: (initialMode?: "git" | "lit") => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const WORKFLOW_STAGES = [
  {
    id: "intent",
    num: "01",
    title: "Intent Classification",
    badge: "analyze_intent",
    desc: "Gemini evaluates the objective and repository link to classify the request as applied software implementation or theoretical synthesis.",
    detail: "Outputs `software` or `theoretical` inside the shared LangGraph state.",
  },
  {
    id: "retrieve",
    num: "02",
    title: "Context Retrieval",
    badge: "fetch_with_tinyfish",
    desc: "For repository workflows, TinyFish fetches clean markdown context from the target URL. For literature mode, uploaded PDF, PPTX, and TXT files are parsed.",
    detail: "Applies explicit timeouts and surfaces clear fallbacks when keys or URLs are absent.",
  },
  {
    id: "route",
    num: "03",
    title: "Domain Routing",
    badge: "route_domain",
    desc: "Conditional LangGraph edges dispatch state to either the codebase action node or the literature synthesis node based on intent.",
    detail: "Separates code-level engineering guidance from conceptual research synthesis.",
  },
  {
    id: "synthesize",
    num: "04",
    title: "Actionable Blueprint",
    badge: "END",
    desc: "Produces a structured roadmap, raw research notes, routing trace, and an exportable Markdown report in 7 supported languages.",
    detail: "Preserves `status`, `domain`, `plan`, and `raw_markdown` across every response.",
  },
];

const SHOWCASE_TABS = [
  {
    id: "codebase",
    label: "Repository Intelligence",
    icon: GitBranch,
    headline: "Ground recommendations inside real repository context.",
    desc: "Provide any GitHub URL alongside an engineering objective. PathFinder fetches markdown context through TinyFish and returns concrete implementation steps with code guidance.",
    bullets: [
      "GitHub URL validation across frontend and backend",
      "Direct Gemini synthesis with configurable GOOGLE_MODEL",
      "Structured Markdown code blocks and GFM tables",
    ],
    mode: "git" as const,
  },
  {
    id: "literature",
    label: "Literature & Documents",
    icon: BookOpen,
    headline: "Turn PDF, PPTX, and TXT papers into structured notes.",
    desc: "Upload multi-format technical documents with an optional reference link. Paired with a configured Ollama endpoint, isolated per-request Chroma collections keep uploads separated.",
    bullets: [
      "Pure-Python PDF extraction via pypdf plus PPTX and TXT parsing",
      "Per-request UUID Chroma collections cleaned up in finally blocks",
      "Explicit 503 reporting when cloud Ollama is not configured",
    ],
    mode: "lit" as const,
  },
  {
    id: "export",
    label: "Multilingual Reports",
    icon: Globe2,
    headline: "Research once, synthesize and export in 7 languages.",
    desc: "Switch response language dynamically across English, Mandarin Chinese, Japanese, Hindi, Spanish, French, and German—then copy or download complete Markdown reports.",
    bullets: [
      "Captures objective, domain classification, roadmap, and raw notes",
      "Local browser session history with Ctrl+K search overlay",
      "Zero external database required for session persistence",
    ],
    mode: "git" as const,
  },
];

const TECH_STACK = [
  { icon: Terminal, name: "FastAPI", role: "Async API layer & validation" },
  { icon: Workflow, name: "LangGraph", role: "Stateful agent orchestration" },
  { icon: Sparkles, name: "Gemini API", role: "Intent & plan synthesis" },
  { icon: Layers, name: "TinyFish API", role: "Repository markdown fetch" },
  { icon: FileText, name: "pypdf & python-pptx", role: "Document parsing pipeline" },
  { icon: Database, name: "Chroma + Ollama", role: "Optional local/remote RAG" },
];

export function LandingPage({ onLaunch }: LandingPageProps) {
  const [activeStage, setActiveStage] = useState(0);
  const [showcaseId, setShowcaseId] = useState(SHOWCASE_TABS[0].id);

  const { scrollYProgress } = useScroll();
  const heroScale = useTransform(scrollYProgress, [0, 0.25], [1, 1.05]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0.35]);

  const activeShowcase = SHOWCASE_TABS.find((t) => t.id === showcaseId) ?? SHOWCASE_TABS[0];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--pf-bg)] text-[var(--pf-text)]">
      {/* Quiet Floating Navigation */}
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6">
        <nav
          aria-label="Primary navigation"
          className="pf-glass-soft mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-5"
        >
          <a href="#top" className="focus:outline-none">
            <BrandLogo compact />
          </a>

          <div className="hidden items-center gap-7 text-[0.85rem] font-medium text-[#92a8a1] md:flex">
            <a href="#intro" className="transition hover:text-white">
              Product
            </a>
            <a href="#workflow" className="transition hover:text-white">
              How it works
            </a>
            <a href="#showcase" className="transition hover:text-white">
              Features
            </a>
            <a href="#stack" className="transition hover:text-white">
              Architecture
            </a>
            <a href="/docs" className="transition hover:text-white">
              Docs
            </a>
          </div>

          <button
            type="button"
            onClick={() => onLaunch("git")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-1.5 text-[0.83rem] font-medium text-emerald-100 transition hover:border-emerald-300/45 hover:bg-emerald-400/18"
          >
            Launch App
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      </header>

      {/* 1. CINEMATIC HERO — Sculptural Optical Glass + Flowing Silk Liquid */}
      <section
        id="top"
        className="relative flex min-h-screen items-center overflow-hidden px-5 pb-20 pt-28 sm:px-8 lg:px-10"
      >
        <motion.div
          style={{ scale: heroScale, opacity: heroOpacity }}
          className="pointer-events-none absolute inset-0"
        >
          {/* Very soft atmospheric backdrop blending seamlessly into obsidian */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_60%_at_76%_50%,rgba(16,130,96,0.16),transparent_68%)]" />
          <HeroLiquidGlass3D />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040607] via-[#040607]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040607] via-transparent to-[#040607]/50" />
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
            className="max-w-2xl"
          >
            <div className="mb-7 inline-flex items-center gap-2.5 text-[0.78rem] font-medium tracking-[0.04em] text-emerald-200/80">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              PathFinder 2.0 · Digital Research Observatory
            </div>

            <h1 className="text-[clamp(2.8rem,6.2vw,5.1rem)] font-bold leading-[1.01] tracking-[-0.044em] text-[#f4faf7]">
              Research isn&apos;t the finish line.{" "}
              <span className="bg-gradient-to-r from-emerald-200 via-teal-200 to-cyan-200 bg-clip-text text-transparent">
                It&apos;s the beginning.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-[1.04rem] leading-[1.72] text-[#94aba4]">
              An autonomous research-to-implementation engine transforming scientific literature,
              technical documentation, and GitHub repositories into actionable engineering plans.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onLaunch("git")}
                className="pf-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3.5 text-[0.92rem] font-semibold"
              >
                Explore PathFinder
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#workflow"
                className="inline-flex items-center gap-2 px-3 py-3 text-[0.92rem] font-medium text-[#b9ccc6] underline decoration-white/15 underline-offset-8 transition hover:text-white hover:decoration-emerald-300/50"
              >
                Discover how it works
              </a>
            </div>
          </motion.div>
        </div>

        {/* Minimal quiet bottom scroll cue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-8 z-10 mx-auto flex max-w-7xl items-center justify-between px-5 text-[0.72rem] font-mono tracking-[0.06em] text-[#6d857e] sm:px-8 lg:px-10"
        >
          <span>LANGGRAPH · GEMINI · TINYFISH</span>
          <span className="hidden sm:inline">SCROLL TO EXPLORE</span>
        </div>
      </section>

      {/* 2. EDITORIAL INTRODUCTION (Asymmetrical) */}
      <section id="intro" className="relative z-10 mx-auto max-w-6xl px-5 py-28 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.75, ease: EASE }}
          className="grid grid-cols-1 gap-12 border-t border-white/8 pt-14 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-emerald-300/80">
              01 · Purpose
            </div>
            <h2 className="mt-4 text-[clamp(1.85rem,3.3vw,2.65rem)] font-bold leading-[1.1] tracking-[-0.032em] text-white">
              Bridge the distance between reading papers and shipping code.
            </h2>
          </div>

          <div className="space-y-8 lg:col-span-7 lg:pl-8">
            <p className="text-[1.02rem] leading-[1.78] text-[#9eb5ae]">
              Generic AI answers rarely reflect the realities of an existing codebase or the nuance
              of primary literature. PathFinder routes each question explicitly—grounding software
              requests in fetched repository context and keeping literature synthesis cleanly
              separated.
            </p>

            <div className="grid grid-cols-1 gap-6 border-t border-white/8 pt-8 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2 text-[0.95rem] font-semibold text-white">
                  <GitBranch className="h-4 w-4 text-emerald-300/90" />
                  Software Track
                </div>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#889f98]">
                  GitHub URL + objective → repository markdown retrieval → staged implementation
                  roadmap.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-[0.95rem] font-semibold text-white">
                  <BookOpen className="h-4 w-4 text-cyan-200/85" />
                  Literature Track
                </div>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#889f98]">
                  PDF, PPTX, or TXT uploads → isolated retrieval pipeline → structured synthesis
                  notes.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 3. INTERACTIVE FOUR-STAGE WORKFLOW */}
      <section id="workflow" className="relative z-10 mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.75, ease: EASE }}
          className="border-t border-white/8 pt-14"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-emerald-300/80">
                02 · Execution Graph
              </div>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.45rem)] font-bold tracking-[-0.03em] text-white">
                Four stages from objective to blueprint.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onLaunch("git")}
              className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-[0.88rem] font-medium text-emerald-200/90 transition hover:text-emerald-100"
            >
              Open workspace <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="divide-y divide-white/8 border-y border-white/8 lg:col-span-5">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const selected = activeStage === idx;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStage(idx)}
                    className={`flex w-full cursor-pointer items-center justify-between py-4 text-left transition ${
                      selected ? "text-white" : "text-[#839a93] hover:text-[#cbdcd6]"
                    }`}
                  >
                    <span className="flex items-center gap-4">
                      <span
                        className={`font-mono text-[0.76rem] ${
                          selected ? "text-emerald-300" : "text-[#5f766f]"
                        }`}
                      >
                        {stage.num}
                      </span>
                      <span className="text-[1rem] font-medium">{stage.title}</span>
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition ${
                        selected ? "bg-emerald-300" : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center lg:col-span-7 lg:pl-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={WORKFLOW_STAGES[activeStage].id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="pf-glass w-full rounded-2xl p-7 sm:p-8"
                >
                  <div className="font-mono text-[0.74rem] text-emerald-300/85">
                    node · {WORKFLOW_STAGES[activeStage].badge}
                  </div>
                  <h3 className="mt-3 text-[1.45rem] font-semibold tracking-[-0.02em] text-white">
                    {WORKFLOW_STAGES[activeStage].title}
                  </h3>
                  <p className="mt-3 text-[0.96rem] leading-[1.72] text-[#a7beb7]">
                    {WORKFLOW_STAGES[activeStage].desc}
                  </p>
                  <p className="mt-5 border-t border-white/8 pt-4 font-mono text-[0.78rem] text-[#8ea69f]">
                    {WORKFLOW_STAGES[activeStage].detail}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 4. FEATURE SHOWCASE */}
      <section id="showcase" className="relative z-10 mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <div className="border-t border-white/8 pt-14">
          <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-emerald-300/80">
              03 · Capabilities
            </div>

            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/8 bg-[#070b0d]/60 p-1">
              {SHOWCASE_TABS.map(({ id, label, icon: Icon }) => {
                const active = showcaseId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setShowcaseId(id)}
                    className={`relative inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-[0.83rem] font-medium transition ${
                      active ? "text-emerald-100" : "text-[#8ea69f] hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="showcase-active"
                        transition={{ type: "spring", stiffness: 280, damping: 30 }}
                        className="absolute inset-0 rounded-lg border border-emerald-300/20 bg-emerald-400/12"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeShowcase.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12"
            >
              <div className="lg:col-span-7">
                <h3 className="text-[clamp(1.6rem,2.9vw,2.35rem)] font-bold leading-tight tracking-[-0.03em] text-white">
                  {activeShowcase.headline}
                </h3>
                <p className="mt-4 max-w-xl text-[0.98rem] leading-[1.74] text-[#9eb5ae]">
                  {activeShowcase.desc}
                </p>
                <ul className="mt-6 space-y-2.5 text-[0.9rem] text-[#cfdfd9]">
                  {activeShowcase.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="mt-1 h-4 w-4 flex-none text-emerald-300/85" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onLaunch(activeShowcase.mode)}
                  className="mt-8 inline-flex cursor-pointer items-center gap-2 text-[0.9rem] font-medium text-emerald-200 underline decoration-emerald-300/35 underline-offset-8 transition hover:text-emerald-100"
                >
                  Open this workflow <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="lg:col-span-5">
                <div className="pf-glass rounded-2xl p-6 font-mono text-[0.78rem] leading-relaxed">
                  <div className="text-emerald-300/80">
                    {activeShowcase.mode === "git"
                      ? "POST /api/research"
                      : "POST /api/literature"}
                  </div>
                  <div className="mt-4 text-[#b8cec7]">
                    {activeShowcase.mode === "git" ? (
                      <>
                        {`{`}
                        <br />
                        &nbsp;&nbsp;&quot;query&quot;: &quot;...&quot;,
                        <br />
                        &nbsp;&nbsp;&quot;repo_link&quot;: &quot;https://github.com/...&quot;,
                        <br />
                        &nbsp;&nbsp;&quot;response_language&quot;: &quot;English&quot;
                        <br />
                        {`}`}
                      </>
                    ) : (
                      <>
                        Content-Type: multipart/form-data
                        <br />
                        <br />
                        query: string
                        <br />
                        response_language: string
                        <br />
                        doc_link?: string
                        <br />
                        files?: (pdf | pptx | txt)[]
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 5. ARCHITECTURE & FINAL CTA */}
      <section id="stack" className="relative z-10 mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="border-t border-white/8 pt-14">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-emerald-300/80">
            04 · Stack
          </div>
          <h2 className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-bold tracking-[-0.03em] text-white">
            Quietly engineered on a transparent stack.
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_STACK.map(({ icon: Icon, name, role }) => (
              <SpotlightCard key={name} className="rounded-2xl p-5">
                <div className="flex items-center gap-3.5">
                  <Icon className="h-4.5 w-4.5 flex-none text-emerald-300/85" />
                  <div>
                    <div className="text-[0.94rem] font-semibold text-white">{name}</div>
                    <div className="text-[0.8rem] text-[#8ca39c]">{role}</div>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-28 pt-16 sm:px-8">
        <div className="pf-glass relative overflow-hidden rounded-3xl px-7 py-16 text-center sm:px-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/35 to-transparent"
          />
          <h2 className="mx-auto max-w-xl text-[clamp(1.9rem,3.6vw,2.9rem)] font-bold tracking-[-0.035em] text-white">
            From complex research to executable ideas.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[0.96rem] text-[#9eb5ae]">
            Step inside the observatory to investigate repositories and synthesize technical
            literature.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onLaunch("git")}
              className="pf-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3.5 text-[0.92rem] font-semibold"
            >
              Launch Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="/docs"
              className="inline-flex items-center gap-1.5 px-3 py-3 text-[0.9rem] font-medium text-[#b9ccc6] underline decoration-white/15 underline-offset-8 transition hover:text-white"
            >
              <Code2 className="h-4 w-4" /> API Docs
            </a>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/8 px-5 py-9 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-[0.8rem] text-[#789089] sm:flex-row">
          <BrandLogo compact />
          <div>PathFinder 2.0 — Research to Implementation Engine</div>
          <div className="flex items-center gap-6">
            <a href="/docs" className="transition hover:text-emerald-200">
              API Docs
            </a>
            <a href="/health" className="transition hover:text-emerald-200">
              Health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
