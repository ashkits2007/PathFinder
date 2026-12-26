import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Waypoints,
} from "lucide-react";
import { getEndpointUrl } from "../lib/api";
import { BrandLogo } from "./BrandLogo";

type Method = "GET" | "POST";

interface EndpointDoc {
  id: string;
  method: Method;
  path: string;
  summary: string;
  description: string;
  parameters: { name: string; type: string; required: boolean; detail: string }[];
  response: string;
  safeToTry: boolean;
}

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "authentication", label: "Authentication" },
  { id: "endpoints", label: "API endpoints" },
  { id: "errors", label: "Error codes" },
];

const SUCCESS_RESPONSE = `{
  "status": "success",
  "domain": "software",
  "plan": "A structured implementation roadmap...",
  "raw_markdown": "Repository context and research notes..."
}`;

const LITERATURE_RESPONSE = `{
  "status": "success",
  "domain": "theoretical",
  "plan": "A structured literature synthesis...",
  "raw_markdown": "Extracted document text and research notes..."
}`;

const ENDPOINTS: EndpointDoc[] = [
  {
    id: "root",
    method: "GET",
    path: "/",
    summary: "Service information",
    description: "Returns a small status object when the request asks for JSON. Requests with an HTML Accept header may receive the legacy UI document instead.",
    parameters: [
      { name: "Accept", type: "header", required: false, detail: "Send application/json to receive the JSON response shown here." },
    ],
    response: `{
  "status": "online",
  "message": "Pathfinder API is active"
}`,
    safeToTry: true,
  },
  {
    id: "health",
    method: "GET",
    path: "/health",
    summary: "Health check",
    description: "Checks that the FastAPI service is responding. This endpoint does not start a research workflow or access uploaded data.",
    parameters: [],
    response: `{
  "status": "ok",
  "service": "PATHFINDER API"
}`,
    safeToTry: true,
  },
  {
    id: "research",
    method: "POST",
    path: "/api/research",
    summary: "Research and repository workflow",
    description: "Runs the LangGraph research workflow. It may call configured model and repository services, so this page shows the contract without sending a live request.",
    parameters: [
      { name: "query", type: "string", required: true, detail: "Research objective. 1–10,000 characters." },
      { name: "repo_link", type: "string | null", required: false, detail: "Repository or reference URL. Defaults to an empty string." },
      { name: "response_language", type: "string", required: false, detail: "Requested response language. Defaults to English." },
    ],
    response: SUCCESS_RESPONSE,
    safeToTry: false,
  },
  {
    id: "literature",
    method: "POST",
    path: "/api/literature",
    summary: "Literature and document workflow",
    description: "Accepts a multipart form, parses optional documents, and runs literature synthesis. It can process uploaded files and contact the configured analysis service, so it is documented without a live Try It action.",
    parameters: [
      { name: "query", type: "string (form)", required: true, detail: "Research question. Must not be blank." },
      { name: "response_language", type: "string (form)", required: false, detail: "Requested response language. Defaults to English." },
      { name: "doc_link", type: "string | null (form)", required: false, detail: "Optional reference URL." },
      { name: "files", type: "UploadFile[] (form)", required: false, detail: "Optional PDF, TXT, or PPTX files. Combined upload limit is 20 MB." },
    ],
    response: LITERATURE_RESPONSE,
    safeToTry: false,
  },
];

function CodeBlock({ code, label = "JSON" }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const tokenPattern = /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b|[{}\[\],:])/g;
  const tokens = code.split(tokenPattern);

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#030607]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
        <span className="font-mono text-[0.67rem] uppercase tracking-[0.13em] text-[#748b84]">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[0.72rem] text-[#9db2ab] transition hover:bg-emerald-300/[0.08] hover:text-emerald-100"
          aria-label="Copy code example"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[0.76rem] leading-[1.75] sm:text-[0.8rem]"><code>{tokens.map((token, index) => {
        let tokenClass = "text-[#d8e4df]";
        if (/^"/.test(token)) tokenClass = /^"(?:\\.|[^"\\])*"\s*:$/.test(token) ? "text-emerald-200" : "text-cyan-200/90";
        else if (/^(true|false|null)$/.test(token)) tokenClass = "text-violet-200";
        else if (/^-?\d/.test(token)) tokenClass = "text-amber-200";
        else if (/^[{}\[\],:]$/.test(token)) tokenClass = "text-[#71877f]";
        return <span className={tokenClass} key={index}>{token}</span>;
      })}</code></pre>
    </div>
  );
}

function TryIt({ endpoint }: { endpoint: EndpointDoc }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  const run = async () => {
    setBusy(true);
    setResult("");
    try {
      const response = await fetch(getEndpointUrl(endpoint.path), {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const body = await response.text();
      let pretty = body;
      try {
        pretty = JSON.stringify(JSON.parse(body), null, 2);
      } catch {
        // Preserve a non-JSON response exactly as returned.
      }
      setResult(`HTTP ${response.status}\n${pretty}`);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-emerald-300/[0.12] bg-emerald-400/[0.035] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[0.78rem] font-medium text-emerald-100">Try this safe GET endpoint</div>
          <div className="mt-1 text-[0.72rem] text-[#829890]">Sends one read-only request to the configured API base.</div>
        </div>
        <button type="button" onClick={run} disabled={busy} className="pf-btn-primary inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-[0.76rem] font-semibold disabled:cursor-wait disabled:opacity-60">
          <Activity className="h-3.5 w-3.5" /> {busy ? "Requesting…" : "Send request"}
        </button>
      </div>
      {result && <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-white/[0.07] bg-[#030607]/75 p-3 font-mono text-[0.72rem] leading-relaxed text-[#c8d8d1]">{result}</pre>}
    </div>
  );
}

function EndpointCard({ endpoint, defaultOpen = false }: { endpoint: EndpointDoc; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <article id={endpoint.id} className="scroll-mt-28 overflow-hidden rounded-2xl border border-white/[0.09] bg-[linear-gradient(150deg,rgba(18,28,28,0.56),rgba(7,11,12,0.72))] shadow-[inset_0_1px_0_rgba(255,255,255,0.035),0_16px_42px_rgba(0,0,0,0.2)] backdrop-blur-xl">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer flex-wrap items-center gap-3 px-4 py-4 text-left sm:px-5">
        <span className={`rounded-md border px-2 py-1 font-mono text-[0.68rem] font-semibold tracking-wide ${endpoint.method === "GET" ? "border-teal-300/20 bg-teal-300/[0.07] text-teal-200" : "border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200"}`}>{endpoint.method}</span>
        <code className="font-mono text-[0.82rem] text-[#e4eee9] sm:text-[0.88rem]">{endpoint.path}</code>
        <span className="min-w-0 flex-1 text-[0.79rem] text-[#8fa69e] sm:ml-2">{endpoint.summary}</span>
        {open ? <ChevronDown className="h-4 w-4 text-emerald-200/80" /> : <ChevronRight className="h-4 w-4 text-[#71877f]" />}
      </button>
      {open && (
        <div className="border-t border-white/[0.07] px-4 pb-5 pt-4 sm:px-5">
          <p className="max-w-3xl text-[0.84rem] leading-[1.75] text-[#9bb0a9]">{endpoint.description}</p>
          {endpoint.parameters.length > 0 && (
            <div className="mt-5">
              <h4 className="mb-2 font-mono text-[0.68rem] uppercase tracking-[0.13em] text-[#71877f]">Parameters</h4>
              <div className="overflow-hidden rounded-xl border border-white/[0.07]">
                {endpoint.parameters.map((parameter) => (
                  <div key={parameter.name} className="grid gap-1 border-b border-white/[0.055] px-3.5 py-3 last:border-0 sm:grid-cols-[150px_145px_1fr] sm:items-start">
                    <code className="text-[0.76rem] text-emerald-100">{parameter.name}</code>
                    <span className="font-mono text-[0.69rem] text-[#839990]">{parameter.type}{parameter.required ? " · required" : " · optional"}</span>
                    <span className="text-[0.76rem] leading-relaxed text-[#9aafa8]">{parameter.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="mt-5">
            <h4 className="mb-2 font-mono text-[0.68rem] uppercase tracking-[0.13em] text-[#71877f]">Example response</h4>
            <CodeBlock code={endpoint.response} />
          </div>
          {endpoint.safeToTry && <TryIt endpoint={endpoint} />}
        </div>
      )}
    </article>
  );
}

export function ApiDocsPage() {
  const [activeSection, setActiveSection] = useState("overview");

  useEffect(() => {
    const nodes = SECTIONS.map(({ id }) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveSection(visible[0].target.id);
    }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[var(--pf-bg)] text-[var(--pf-text)]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-52 h-[620px] w-[620px] rounded-full bg-emerald-400/[0.055] blur-[120px]" />
        <div className="absolute -bottom-64 left-[30%] h-[520px] w-[520px] rounded-full bg-teal-400/[0.035] blur-[130px]" />
      </div>
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070b0c]/75 px-4 backdrop-blur-2xl sm:px-7">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between">
          <a href="/" aria-label="PathFinder home"><BrandLogo compact /></a>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-emerald-300/[0.12] bg-emerald-300/[0.045] px-3 py-1 font-mono text-[0.65rem] tracking-wide text-emerald-100/80 sm:inline-flex">API REFERENCE</span>
            <a href="/" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.78rem] text-[#9bb0a9] transition hover:bg-white/[0.04] hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Back to PathFinder</span><span className="sm:hidden">Back</span></a>
          </div>
        </div>
      </header>

      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-24 pt-9 sm:px-7 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 lg:pt-12">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="mb-3 hidden px-3 font-mono text-[0.66rem] uppercase tracking-[0.16em] text-[#688078] lg:block">On this page</div>
          <nav aria-label="Documentation sections" className="flex gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-[#0a1011]/65 p-1.5 backdrop-blur-xl lg:block lg:space-y-1 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
            {SECTIONS.map((section) => (
              <a key={section.id} href={`#${section.id}`} onClick={() => setActiveSection(section.id)} className={`shrink-0 rounded-lg px-3 py-2 text-[0.78rem] transition lg:flex lg:items-center lg:gap-2.5 ${activeSection === section.id ? "bg-emerald-300/[0.09] text-emerald-100 shadow-[inset_0_0_0_1px_rgba(110,231,183,0.1)]" : "text-[#82978f] hover:bg-white/[0.035] hover:text-[#d5e2dd]"}`}>
                <span className={`hidden h-1.5 w-1.5 rounded-full lg:inline-block ${activeSection === section.id ? "bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.7)]" : "bg-[#53655f]"}`} />
                {section.label}
              </a>
            ))}
          </nav>
          <div className="mt-7 hidden rounded-xl border border-white/[0.07] bg-white/[0.018] p-3.5 lg:block">
            <div className="flex items-center gap-2 text-[0.72rem] font-medium text-[#c7d7d1]"><ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> No API key required</div>
            <p className="mt-1.5 text-[0.69rem] leading-relaxed text-[#788d85]">Requests use the configured API base URL.</p>
          </div>
        </aside>

        <main className="min-w-0">
          <motion.section id="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="scroll-mt-28">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/[0.14] bg-emerald-300/[0.045] px-3 py-1.5 font-mono text-[0.65rem] tracking-[0.11em] text-emerald-100/85"><Sparkles className="h-3 w-3" /> PATHFINDER 2.0 · FASTAPI</div>
            <h1 className="max-w-3xl text-[clamp(2rem,5vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-[#f0f7f3]">API documentation<span className="text-emerald-300">.</span></h1>
            <p className="mt-4 max-w-2xl text-[0.91rem] leading-[1.8] text-[#94aaa2]">A clear reference for the PathFinder service: research requests, document synthesis, and lightweight service checks. Contracts below reflect the FastAPI routes currently implemented.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Base URL", value: "Same origin by default" },
                { label: "Content types", value: "JSON · multipart/form-data" },
                { label: "API version", value: "2.1" },
              ].map((item) => <div key={item.label} className="rounded-xl border border-white/[0.075] bg-[linear-gradient(145deg,rgba(18,27,28,0.5),rgba(8,12,13,0.64))] px-4 py-3.5 backdrop-blur-xl"><div className="font-mono text-[0.64rem] uppercase tracking-[0.12em] text-[#71877f]">{item.label}</div><div className="mt-1.5 text-[0.78rem] text-[#d3e0da]">{item.value}</div></div>)}
            </div>
          </motion.section>

          <section id="authentication" className="mt-14 scroll-mt-28">
            <div className="mb-3 flex items-center gap-2 text-emerald-200/80"><KeyRound className="h-4 w-4" /><span className="font-mono text-[0.68rem] uppercase tracking-[0.14em]">Access</span></div>
            <h2 className="text-[1.45rem] font-semibold tracking-[-0.03em] text-white">Authentication</h2>
            <div className="pf-glass mt-4 rounded-2xl p-5 sm:p-6">
              <p className="text-[0.84rem] leading-[1.78] text-[#a2b6af]">The inspected FastAPI routes do not require an API key, bearer token, cookie, or other caller authentication. Send requests directly to the route. Provider credentials used by research workflows are configured on the server and are not request headers.</p>
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-300/[0.11] bg-teal-300/[0.035] p-3.5 text-[0.75rem] leading-relaxed text-[#9eb3ab]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /><span>Cross-origin access is controlled separately by the backend&apos;s <code className="font-mono text-emerald-100">ALLOWED_ORIGINS</code> setting. CORS is not authentication.</span></div>
            </div>
          </section>

          <section id="endpoints" className="mt-14 scroll-mt-28">
            <div className="mb-3 flex items-center gap-2 text-emerald-200/80"><Waypoints className="h-4 w-4" /><span className="font-mono text-[0.68rem] uppercase tracking-[0.14em]">Reference</span></div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="text-[1.45rem] font-semibold tracking-[-0.03em] text-white">API endpoints</h2><p className="mt-1.5 text-[0.8rem] text-[#879c94]">Expand a route to view its parameters and response shape.</p></div>
              <a href="#errors" className="inline-flex items-center gap-1 text-[0.75rem] text-emerald-200/80 transition hover:text-emerald-100">Error reference <ExternalLink className="h-3 w-3" /></a>
            </div>
            <div className="mt-5 space-y-3">{ENDPOINTS.map((endpoint, index) => <EndpointCard key={endpoint.id} endpoint={endpoint} defaultOpen={index === 0} />)}</div>
          </section>

          <section className="mt-9 grid gap-4 lg:grid-cols-2">
            <div className="pf-glass rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2"><span className="rounded-md border border-emerald-300/20 bg-emerald-300/[0.07] px-2 py-1 font-mono text-[0.66rem] text-emerald-200">POST</span><code className="text-[0.76rem] text-[#d8e4de]">/api/research</code></div>
              <CodeBlock label="Request · application/json" code={`{
  "query": "Plan a caching layer for this repository",
  "repo_link": "https://github.com/example/project",
  "response_language": "English"
}`} />
            </div>
            <div className="pf-glass rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2"><span className="rounded-md border border-emerald-300/20 bg-emerald-300/[0.07] px-2 py-1 font-mono text-[0.66rem] text-emerald-200">POST</span><code className="text-[0.76rem] text-[#d8e4de]">/api/literature</code></div>
              <CodeBlock label="Multipart fields" code={`query=Summarize the uploaded study
response_language=English
doc_link=https://example.org/paper
files=@paper.pdf`} />
            </div>
          </section>

          <section id="errors" className="mt-14 scroll-mt-28">
            <div className="mb-3 flex items-center gap-2 text-emerald-200/80"><Activity className="h-4 w-4" /><span className="font-mono text-[0.68rem] uppercase tracking-[0.14em]">Responses</span></div>
            <h2 className="text-[1.45rem] font-semibold tracking-[-0.03em] text-white">Error codes</h2>
            <p className="mt-2 max-w-2xl text-[0.82rem] leading-relaxed text-[#94aaa2]">Errors follow FastAPI&apos;s JSON format. Application errors use a string <code className="font-mono text-emerald-100">detail</code>; request validation can return a list of field errors.</p>
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/[0.08] bg-[linear-gradient(150deg,rgba(17,26,27,0.52),rgba(7,11,12,0.7))]">
              {[
                ["400", "Not emitted by the inspected routes."],
                ["404", "Route not found; /ui can also return 404 when its legacy HTML asset is absent."],
                ["413", "Literature upload exceeds the 20 MB combined limit."],
                ["415", "Literature upload contains a file type other than PDF, TXT, or PPTX."],
                ["422", "Invalid request fields, blank query, or unreadable/corrupt uploaded documents."],
                ["500", "Research workflow failed; provider details are kept out of the response."],
                ["503", "Literature analysis service is missing configuration, unavailable, or failed."],
              ].map(([code, detail]) => <div key={code} className="grid gap-1 border-b border-white/[0.055] px-4 py-3.5 last:border-0 sm:grid-cols-[62px_1fr] sm:gap-4"><code className={`font-mono text-[0.77rem] ${code === "400" ? "text-[#778b84]" : "text-emerald-200"}`}>{code}</code><span className="text-[0.78rem] leading-relaxed text-[#9aafa8]">{detail}</span></div>)}
            </div>
            <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.018] px-4 py-3 text-[0.74rem] leading-relaxed text-[#82978f]">A server or proxy can also return errors outside the route handlers. Those responses are not defined by the PathFinder route code.</div>
          </section>

          <footer className="mt-14 border-t border-white/[0.08] pt-5 text-[0.72rem] text-[#70857d]">
            <div className="flex flex-wrap items-center justify-between gap-3"><span>PathFinder API · FastAPI version 2.1</span><a href="#overview" className="inline-flex items-center gap-1 text-emerald-200/75 hover:text-emerald-100">Back to overview <ChevronDown className="h-3 w-3 rotate-180" /></a></div>
          </footer>
        </main>
      </div>
    </div>
  );
}
