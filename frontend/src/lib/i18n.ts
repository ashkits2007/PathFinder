import type { ResearchMode, ResponseLanguage } from "../types";

export const LANGUAGE_OPTIONS: ResponseLanguage[] = [
  "English",
  "Mandarin Chinese",
  "Japanese",
  "Hindi",
  "Spanish",
  "French",
  "German",
];

export interface TranslationPack {
  tagline: string;
  welcomeHeading: string;
  welcomeSub: string;
  promptLabel: string;
  promptPlaceholder: string;
  repoLabel: string;
  repoOptional: string;
  docLinkLabel: string;
  uploadLabel: string;
  runCta: string;
  running: string;
  newSession: string;
  recentSessions: string;
  noHistory: string;
  settings: string;
  language: string;
  gitMode: string;
  litMode: string;
  gitModeDesc: string;
  litModeDesc: string;
  planTab: string;
  notesTab: string;
  traceTab: string;
  sourcesTab: string;
  exportMd: string;
  domainLabel: string;
  statusLabel: string;
  software: string;
  theoretical: string;
  emptyPrompt: string;
  badRepo: string;
}

export const TRANSLATIONS: Record<ResponseLanguage, TranslationPack> = {
  English: {
    tagline: "Research to Implementation Engine",
    welcomeHeading: "Where should curiosity take you today?",
    welcomeSub: "Explore scientific literature, investigate codebases, and turn complex research into actionable engineering plans.",
    promptLabel: "Research Objective or Hypothesis",
    promptPlaceholder: "e.g. Implement late-interaction ColBERT retrieval with hybrid BM25 re-ranking and evaluate recall latency...",
    repoLabel: "Target GitHub Repository",
    repoOptional: "Optional for purely theoretical or literature requests.",
    docLinkLabel: "Direct Paper / Document URL",
    uploadLabel: "Upload Reference Papers / Notes (PDF, PPTX, TXT)",
    runCta: "Synthesize Plan",
    running: "Submitting request to the PathFinder LangGraph pipeline…",
    newSession: "New Session",
    recentSessions: "Recent Sessions",
    noHistory: "Your recent research sessions will appear here.",
    settings: "Settings & Environment",
    language: "Response Language",
    gitMode: "GitHub Codebase",
    litMode: "Literature & Documents",
    gitModeDesc: "Analyze a repository with Gemini + TinyFish context retrieval and generate a concrete implementation plan.",
    litModeDesc: "Synthesize uploaded PDF, PPTX, or TXT references with an optional document URL (requires Ollama endpoint).",
    planTab: "Implementation Roadmap",
    notesTab: "Retrieved Research Notes",
    traceTab: "Agent Reasoning & Routing",
    sourcesTab: "Source Files",
    exportMd: "Export Report (.md)",
    domainLabel: "Classified Intent",
    statusLabel: "Pipeline Status",
    software: "Software Implementation",
    theoretical: "Theoretical Research",
    emptyPrompt: "Please define a research objective or question before proceeding.",
    badRepo: "Invalid repository format. Provide a standard GitHub URL (e.g., https://github.com/owner/repo).",
  },
  Hindi: {
    tagline: "रिसर्च से इम्प्लीमेंटेशन तक",
    welcomeHeading: "आज रिसर्च आपको कहाँ ले जाएगी?",
    welcomeSub: "अपने रिसर्च प्रश्न को GitHub repository से जोड़ें और उपयोगी implementation plan पाएँ।",
    promptLabel: "रिसर्च उद्देश्य या परिकल्पना",
    promptPlaceholder: "जैसे hybrid search से retrieval accuracy बेहतर करना...",
    repoLabel: "GitHub repository (ज़रूरी नहीं)",
    repoOptional: "थ्योरी वाले प्रश्नों के लिए repository ज़रूरी नहीं है।",
    docLinkLabel: "दस्तावेज़ लिंक (URL)",
    uploadLabel: "रेफरेंस डाक्यूमेंट्स अपलोड करें (PDF, PPTX, TXT)",
    runCta: "प्लान तैयार करें",
    running: "PathFinder आपके अनुरोध का विश्लेषण कर रहा है…",
    newSession: "नया सत्र",
    recentSessions: "हाल के सत्र",
    noHistory: "हाल के सत्र यहाँ दिखेंगे।",
    settings: "सेटिंग्स",
    language: "जवाब की भाषा",
    gitMode: "गिटहब असेसमेंट",
    litMode: "रिसर्च पेपर असेसमेंट",
    gitModeDesc: "Gemini और TinyFish के साथ GitHub repository का विश्लेषण करें।",
    litModeDesc: "PDF, PPTX या TXT दस्तावेज़ों का विश्लेषण करें (Ollama endpoint आवश्यक)।",
    planTab: "तैयार किया गया प्लान",
    notesTab: "रिसर्च नोट्स",
    traceTab: "Agent Route & Reasoning",
    sourcesTab: "Source Files",
    exportMd: "रिपोर्ट डाउनलोड करें (.md)",
    domainLabel: "अनुरोध का प्रकार",
    statusLabel: "स्थिति",
    software: "सॉफ्टवेयर / इम्प्लीमेंटेशन",
    theoretical: "रिसर्च / थ्योरी",
    emptyPrompt: "Agent चलाने से पहले prompt लिखें।",
    badRepo: "GitHub repository URL सही नहीं लग रहा।",
  },
  Spanish: {
    tagline: "De la investigación a la implementación",
    welcomeHeading: "¿Hacia dónde te llevará la curiosidad hoy?",
    welcomeSub: "Sintetiza artículos científicos y repositorios en planes de implementación prácticos.",
    promptLabel: "Objetivo de investigación o hipótesis",
    promptPlaceholder: "p. ej., Búsqueda híbrida con BM25 y embeddings densos...",
    repoLabel: "Repositorio GitHub",
    repoOptional: "Opcional para preguntas teóricas.",
    docLinkLabel: "Enlace del documento (URL)",
    uploadLabel: "Subir referencias (PDF, PPTX, TXT)",
    runCta: "Sintetizar plan",
    running: "Analizando solicitud y diseñando plan…",
    newSession: "Nueva sesión",
    recentSessions: "Sesiones recientes",
    noHistory: "No hay sesiones previas.",
    settings: "Ajustes",
    language: "Idioma de respuesta",
    gitMode: "Repositorio GitHub",
    litMode: "Literatura y Documentos",
    gitModeDesc: "Analiza un repositorio con Gemini + TinyFish para generar un plan de ingeniería.",
    litModeDesc: "Analiza PDF, PPTX o TXT con un endpoint de Ollama configurado.",
    planTab: "Plan de implementación",
    notesTab: "Notas de investigación",
    traceTab: "Ruta y razonamiento",
    sourcesTab: "Archivos fuente",
    exportMd: "Descargar informe (.md)",
    domainLabel: "Intención clasificada",
    statusLabel: "Estado",
    software: "Implementación de Software",
    theoretical: "Investigación Teórica",
    emptyPrompt: "Escribe una solicitud antes de continuar.",
    badRepo: "URL de GitHub no válida.",
  },
  French: {
    tagline: "De la recherche à l’implémentation",
    welcomeHeading: "Où votre curiosité vous mènera-t-elle aujourd'hui ?",
    welcomeSub: "Transformez des articles scientifiques ou des dépôts en plans d’ingénierie prêts à l’emploi.",
    promptLabel: "Objectif de recherche",
    promptPlaceholder: "ex. Implémenter un reranker cross-encoder sur un index dense...",
    repoLabel: "Dépôt GitHub",
    repoOptional: "Optionnel pour les demandes théoriques.",
    docLinkLabel: "Lien vers document (URL)",
    uploadLabel: "Documents de référence (PDF, PPTX, TXT)",
    runCta: "Générer le plan",
    running: "Synthèse et recherche en cours…",
    newSession: "Nouvelle session",
    recentSessions: "Historique des sessions",
    noHistory: "Aucun historique disponible.",
    settings: "Paramètres",
    language: "Langue de réponse",
    gitMode: "Dépôt GitHub",
    litMode: "Documents & Littérature",
    gitModeDesc: "Analysez un dépôt avec Gemini + TinyFish pour obtenir un plan d’action.",
    litModeDesc: "Analysez des fichiers PDF, PPTX ou TXT via un endpoint Ollama.",
    planTab: "Plan d’action",
    notesTab: "Notes et contexte",
    traceTab: "Raisonnement de l’agent",
    sourcesTab: "Fichiers sources",
    exportMd: "Exporter le rapport (.md)",
    domainLabel: "Intention détectée",
    statusLabel: "Statut",
    software: "Implémentation logicielle",
    theoretical: "Recherche théorique",
    emptyPrompt: "Veuillez préciser un objectif avant de lancer l'agent.",
    badRepo: "URL de dépôt GitHub invalide.",
  },
  German: {
    tagline: "Von Forschung zur Umsetzung",
    welcomeHeading: "Wohin führt dich deine Neugier heute?",
    welcomeSub: "Verknüpfe Paper oder Repositories mit einem praxisnahen Entwicklungsplan.",
    promptLabel: "Forschungsziel oder Frage",
    promptPlaceholder: "z. B. HNSW-Vektorsuche mit Prefetching optimieren…",
    repoLabel: "GitHub Repository",
    repoOptional: "Optional für rein theoretische Themen.",
    docLinkLabel: "Dokumenten-URL",
    uploadLabel: "Referenzdateien (PDF, PPTX, TXT)",
    runCta: "Plan synthetisieren",
    running: "Analysiere Anfrage und erstelle Roadmap…",
    newSession: "Neue Sitzung",
    recentSessions: "Verlauf",
    noHistory: "Noch keine Sitzungen vorhanden.",
    settings: "Einstellungen",
    language: "Antwortsprache",
    gitMode: "GitHub Repository",
    litMode: "Literatur & Dokumente",
    gitModeDesc: "Analysiere ein Repository mit Gemini + TinyFish und erstelle einen Umsetzungsplan.",
    litModeDesc: "Synthetisiere PDF, PPTX oder TXT über einen konfigurierten Ollama-Endpoint.",
    planTab: "Fahrplan & Architektur",
    notesTab: "Recherche-Quellen",
    traceTab: "Agenten-Routing & Trace",
    sourcesTab: "Quelldateien",
    exportMd: "Bericht exportieren (.md)",
    domainLabel: "Erkannte Absicht",
    statusLabel: "Status",
    software: "Software-Implementierung",
    theoretical: "Theoretische Forschung",
    emptyPrompt: "Bitte formuliere zuerst dein Ziel.",
    badRepo: "Ungültige GitHub-URL.",
  },
  "Mandarin Chinese": {
    tagline: "从研究到工程落地",
    welcomeHeading: "今天想探索什么技术突破？",
    welcomeSub: "快速把研究论文、前沿想法转化为详细可落地的架构与开发规划。",
    promptLabel: "研究目标或技术假设",
    promptPlaceholder: "例如：结合 BM25 与语义向量检索并应用交叉编码重排序……",
    repoLabel: "GitHub 目标仓库",
    repoOptional: "纯理论研究可不填代码库。",
    docLinkLabel: "文献/论文在线链接 (URL)",
    uploadLabel: "上传参考文档 (PDF, PPTX, TXT)",
    runCta: "生成实施方案",
    running: "智能体正在检索上下文并拆解工程实施步骤……",
    newSession: "新建会话",
    recentSessions: "历史分析",
    noHistory: "暂无历史记录",
    settings: "系统偏好",
    language: "回复语言",
    gitMode: "GitHub 代码库评估",
    litMode: "学术文献与文档",
    gitModeDesc: "结合 Gemini 与 TinyFish 分析代码仓库并生成落地路线图。",
    litModeDesc: "解析 PDF、PPTX 或 TXT 参考资料（需配置 Ollama 端点）。",
    planTab: "实施路线图",
    notesTab: "提取的研究上下文",
    traceTab: "思考链路",
    sourcesTab: "参考文件",
    exportMd: "导出 Markdown 报告",
    domainLabel: "任务意图",
    statusLabel: "执行状态",
    software: "工程实施方案",
    theoretical: "学术/理论研究",
    emptyPrompt: "请先输入研究目标或问题。",
    badRepo: "GitHub 仓库地址格式不正确。",
  },
  Japanese: {
    tagline: "研究から本番実装へ",
    welcomeHeading: "今日はどんな研究を形にしますか？",
    welcomeSub: "最新の論文やアイデアをリポジトリと結びつけ、具体的な実装ロードマップを策定します。",
    promptLabel: "研究テーマ・実装目標",
    promptPlaceholder: "例：ハイブリッド検索とCross-Encoderによるリランキング実装...",
    repoLabel: "GitHub リポジトリ",
    repoOptional: "理論分析の場合、リポジトリは不要です。",
    docLinkLabel: "ドキュメント/論文URL",
    uploadLabel: "参考資料を添付 (PDF, PPTX, TXT)",
    runCta: "プランを生成",
    running: "エージェントが文献探索および実装設計を実行中…",
    newSession: "新しいセッション",
    recentSessions: "最近のセッション",
    noHistory: "履歴はありません。",
    settings: "設定",
    language: "出力言語",
    gitMode: "GitHub リポジトリ評価",
    litMode: "文献・ドキュメント評価",
    gitModeDesc: "Gemini + TinyFish でリポジトリを解析し、実装ロードマップを作成します。",
    litModeDesc: "PDF/PPTX/TXT 資料を解析します（Ollama エンドポイントが必要）。",
    planTab: "実装ロードマップ",
    notesTab: "抽出されたリサーチノート",
    traceTab: "推論ルート",
    sourcesTab: "参照ファイル",
    exportMd: "Markdown形式で書き出し",
    domainLabel: "分類された意図",
    statusLabel: "ステータス",
    software: "ソフトウェア実装",
    theoretical: "理論・文献研究",
    emptyPrompt: "プロンプトを入力してください。",
    badRepo: "有効な GitHub リポジトリURLを指定してください。",
  },
};

export interface SuggestedPrompt {
  id: string;
  title: string;
  desc: string;
  mode: ResearchMode;
  tag: string;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: "hybrid-rag",
    title: "Hybrid RAG with ColBERT Late-Interaction",
    desc: "Design a hybrid BM25 + dense retrieval pipeline with token-level ColBERT re-ranking.",
    mode: "git",
    tag: "Retrieval",
  },
  {
    id: "speculative-decoding",
    title: "Speculative Decoding for LLM Inference",
    desc: "Implement speculative sampling with a draft-target model setup to cut generation latency.",
    mode: "git",
    tag: "Systems",
  },
  {
    id: "paper-core",
    title: "Paper Review & Mathematical Core Extraction",
    desc: "Extract core mathematical assumptions, loss formulations, and benchmarks from recent literature.",
    mode: "lit",
    tag: "Literature",
  },
  {
    id: "repo-architecture",
    title: "Architecture Audit & Refactor Roadmap",
    desc: "Inspect an existing repository structure, identify bottlenecks, and propose staged engineering changes.",
    mode: "git",
    tag: "Codebase",
  },
];

export const GITHUB_URL_RE =
  /^https?:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s#?]+\/?(?:[?#].*)?$/i;
