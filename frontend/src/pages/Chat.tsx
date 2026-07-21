import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowUp,
  BarChart3,
  Bot,
  Bug,
  Clock3,
  Database,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import { useGtiStore } from "@/store/gtiStore";
import type {
  ChatConversationSummary,
  ChatMessage as StoredChatMessage,
} from "@/types";
import { buildCertificationPortfolio } from "@/utils/certificationAnalytics";
import { buildDashboardInsights } from "@/utils/dashboardInsights";
import {
  buildChatReply,
  type ChatOperationalContext,
} from "@/utils/chatAssistant";
import { cn } from "@/utils/cn";

interface DisplayMessage {
  id: string;
  role: "assistant" | "user";
  body: string;
  contextLabel?: string;
  supported?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "¿Qué requiere atención hoy?",
  "¿Cuántos defectos abiertos hay?",
  "¿Cómo va la ejecución?",
];

function temporaryMessageId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `temporary-${crypto.randomUUID()}`
    : `temporary-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function initialMessages(name?: string): DisplayMessage[] {
  const firstName = name?.trim().split(/\s+/)[0];
  return [
    {
      id: "welcome",
      role: "assistant",
      body: `Hola${firstName ? `, ${firstName}` : ""}. El chat ya está activo y tus conversaciones se guardan en tu cuenta. Por ahora puedo responder usando el resumen operativo cargado en la aplicación.`,
      contextLabel: "Etapa de persistencia",
      supported: true,
    },
  ];
}

function toDisplayMessage(message: StoredChatMessage): DisplayMessage {
  return {
    id: String(message.id),
    role: message.role,
    body: message.content,
    contextLabel: message.context_label || undefined,
    supported: message.supported ?? undefined,
  };
}

function formatConversationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-EC", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "No se pudo completar la operación del chat.";
}

export function ChatPage() {
  const { user } = useAuth();
  const userDisplayName = user?.nombre || user?.username;
  const certifications = useGtiStore((state) => state.certifications);
  const testCases = useGtiStore((state) => state.testCases);
  const defects = useGtiStore((state) => state.defects);
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>(() =>
    initialMessages(userDisplayName),
  );
  const [draft, setDraft] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isConversationLoading, setIsConversationLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const forwardedQuestionRef = useRef<string | null>(null);
  const hasInitialForwardedQuestionRef = useRef(Boolean(searchParams.get("question")?.trim()));

  const portfolio = useMemo(
    () => buildCertificationPortfolio(certifications, testCases, defects),
    [certifications, testCases, defects],
  );
  const insights = useMemo(
    () => buildDashboardInsights(portfolio.rows, certifications),
    [portfolio.rows, certifications],
  );
  const operationalContext = useMemo<ChatOperationalContext>(
    () => ({
      activeCertifications: portfolio.summary.activeCertifications,
      certificationsWithAlerts: insights.attentionRows.length,
      executionPercent: portfolio.summary.executionPercent,
      openDefects: portfolio.summary.openDefects,
      documentationPercent: insights.averageDocumentationPercent,
    }),
    [insights, portfolio.summary],
  );

  const refreshConversations = useCallback(async () => {
    const result = await api.chat.getConversations();
    setConversations(result);
    return result;
  }, []);

  const openConversation = useCallback(async (conversationId: number) => {
    setIsConversationLoading(true);
    setError(null);
    try {
      const conversation = await api.chat.getConversation(conversationId);
      setActiveConversationId(conversation.id);
      setMessages(
        conversation.messages.length > 0
          ? conversation.messages.map(toDisplayMessage)
          : initialMessages(userDisplayName),
      );
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setIsConversationLoading(false);
    }
  }, [userDisplayName]);

  useEffect(() => {
    let cancelled = false;
    setIsHistoryLoading(true);
    refreshConversations()
      .then((result) => {
        if (
          !cancelled &&
          result.length > 0 &&
          !hasInitialForwardedQuestionRef.current
        ) {
          void openConversation(result[0].id);
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setIsHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [openConversation, refreshConversations]);

  const sendMessage = useCallback(async (rawQuestion: string, forceNew = false) => {
    const question = rawQuestion.trim();
    if (!question || isReplying) return;

    const temporaryId = temporaryMessageId();
    let userMessageWasSaved = false;
    setError(null);
    setDraft("");
    setIsReplying(true);
    setMessages((current) => [
      ...current,
      { id: temporaryId, role: "user", body: question },
    ]);

    try {
      let conversationId = forceNew ? null : activeConversationId;
      if (conversationId === null) {
        const conversation = await api.chat.createConversation();
        conversationId = conversation.id;
        setActiveConversationId(conversation.id);
      }

      const storedUserMessage = await api.chat.addMessage(conversationId, {
        role: "user",
        content: question,
      });
      userMessageWasSaved = true;
      setMessages((current) => current.map((message) =>
        message.id === temporaryId ? toDisplayMessage(storedUserMessage) : message,
      ));

      const reply = buildChatReply(question, operationalContext);
      const storedAssistantMessage = await api.chat.addMessage(conversationId, {
        role: "assistant",
        content: reply.body,
        context_label: reply.contextLabel,
        supported: reply.supported,
      });
      setMessages((current) => [...current, toDisplayMessage(storedAssistantMessage)]);
      await refreshConversations();
    } catch (saveError) {
      if (!userMessageWasSaved) {
        setMessages((current) => current.filter((message) => message.id !== temporaryId));
        setDraft(question);
      }
      setError(errorMessage(saveError));
    } finally {
      setIsReplying(false);
    }
  }, [activeConversationId, isReplying, operationalContext, refreshConversations]);

  useEffect(() => {
    const forwardedQuestion = searchParams.get("question")?.trim();
    if (!forwardedQuestion || forwardedQuestionRef.current === forwardedQuestion) return;
    forwardedQuestionRef.current = forwardedQuestion;
    setActiveConversationId(null);
    setMessages(initialMessages(userDisplayName));
    setSearchParams({}, { replace: true });
    void sendMessage(forwardedQuestion, true);
  }, [searchParams, sendMessage, setSearchParams, userDisplayName]);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isReplying]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(draft);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(draft);
    }
  };

  const startNewConversation = () => {
    if (isReplying) return;
    setActiveConversationId(null);
    setDraft("");
    setError(null);
    setMessages(initialMessages(userDisplayName));
  };

  const deleteConversation = async (conversation: ChatConversationSummary) => {
    if (isReplying) return;
    if (!window.confirm(`¿Eliminar la conversación “${conversation.title}”?`)) return;
    setError(null);
    try {
      await api.chat.deleteConversation(conversation.id);
      const remaining = await refreshConversations();
      if (activeConversationId === conversation.id) {
        setActiveConversationId(null);
        setMessages(initialMessages(userDisplayName));
        if (remaining.length > 0) void openConversation(remaining[0].id);
      }
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  };

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  );

  return (
    <div className="flex min-h-full bg-slate-50/70 text-slate-950 dark:bg-slate-950 dark:text-white">
      <div className="mx-auto flex min-h-full w-full max-w-[1500px] flex-col lg:flex-row">
        <aside className="border-b border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-950/70 lg:w-72 lg:border-b-0 lg:border-r lg:p-5">
          <button
            type="button"
            onClick={startNewConversation}
            disabled={isReplying}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" />
            Nueva conversación
          </button>

          <div className="mt-5 rounded-2xl border border-cyan-200/70 bg-cyan-50 p-4 dark:border-cyan-900/60 dark:bg-cyan-950/20">
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-950 dark:text-cyan-100">
              <Database className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              Contexto disponible
            </div>
            <p className="mt-2 text-xs leading-5 text-cyan-800/80 dark:text-cyan-200/70">
              Resumen operativo de certificaciones, ejecución, defectos y documentación.
            </p>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Historial
              </p>
              {isHistoryLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </div>
            <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-1 lg:max-h-[calc(100vh-21rem)]">
              {!isHistoryLoading && conversations.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs leading-5 text-slate-400 dark:border-slate-800">
                  Tu primera conversación aparecerá aquí.
                </p>
              )}
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={cn(
                    "group flex items-center rounded-xl border transition",
                    activeConversationId === conversation.id
                      ? "border-cyan-200 bg-cyan-50 dark:border-cyan-900 dark:bg-cyan-950/25"
                      : "border-transparent hover:bg-slate-100 dark:hover:bg-slate-900",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void openConversation(conversation.id)}
                    disabled={isReplying}
                    className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left disabled:cursor-not-allowed"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 text-cyan-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">{conversation.title}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                        <Clock3 className="h-3 w-3" /> {formatConversationDate(conversation.updated_at)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteConversation(conversation)}
                    disabled={isReplying}
                    className="mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-60 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 disabled:cursor-not-allowed dark:hover:bg-rose-950/30"
                    aria-label={`Eliminar ${conversation.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="relative flex min-h-[calc(100vh-6rem)] min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/20">
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold">{activeConversation?.title || "Chat QA"}</h1>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  Historial privado activo · Base documental pendiente
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={startNewConversation}
              disabled={isReplying}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nuevo chat
            </button>
          </header>

          <div className="border-b border-slate-200 bg-white/60 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/50 sm:px-6">
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" /> {operationalContext.activeCertifications} activas
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                <Bug className="h-3.5 w-3.5" /> {operationalContext.openDefects} defectos
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <BarChart3 className="h-3.5 w-3.5" /> {operationalContext.executionPercent}% ejecución
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <FileText className="h-3.5 w-3.5" /> {operationalContext.documentationPercent}% documentación
              </span>
            </div>
          </div>

          {error && (
            <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-300 sm:mx-6">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-6">
              {isConversationLoading ? (
                <div className="flex min-h-52 items-center justify-center text-sm text-slate-400">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cargando conversación
                </div>
              ) : messages.map((message) => (
                <article
                  key={message.id}
                  className={cn("flex gap-3", message.role === "user" && "flex-row-reverse")}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      message.role === "assistant"
                        ? "bg-cyan-500 text-slate-950"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
                    )}
                  >
                    {message.role === "assistant" ? <Bot className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
                  </span>
                  <div className={cn("max-w-[85%]", message.role === "user" && "text-right")}>
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-3 text-left text-sm leading-6 shadow-sm",
                        message.role === "assistant"
                          ? "rounded-tl-md border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                          : "rounded-tr-md bg-slate-950 text-white dark:bg-cyan-500 dark:text-slate-950",
                      )}
                    >
                      {message.body}
                    </div>
                    {message.role === "assistant" && message.contextLabel && (
                      <span
                        className={cn(
                          "mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium",
                          message.supported === false ? "text-amber-600" : "text-slate-400",
                        )}
                      >
                        <Database className="h-3 w-3" /> {message.contextLabel}
                      </span>
                    )}
                  </div>
                </article>
              ))}

              {isReplying && (
                <div className="flex items-center gap-3" role="status" aria-live="polite">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500 text-slate-950">
                    <Bot className="h-4 w-4" />
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    <Loader2 className="h-4 w-4 animate-spin" /> Guardando y consultando datos
                  </span>
                </div>
              )}
              <div ref={scrollAnchorRef} />
            </div>
          </div>

          <footer className="border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-6">
            <div className="mx-auto max-w-3xl">
              {messages.length === 1 && !isConversationLoading && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      disabled={isReplying}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-cyan-300 hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-cyan-800 dark:hover:text-cyan-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-[0_12px_35px_-20px_rgba(15,23,42,0.45)] transition focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900"
              >
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Escribe tu pregunta</span>
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    rows={1}
                    disabled={isConversationLoading}
                    placeholder="Pregunta por certificaciones, ejecución o defectos"
                    className="max-h-36 min-h-10 w-full resize-none bg-transparent px-2 py-2 text-sm text-slate-950 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed dark:text-white"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!draft.trim() || isReplying || isConversationLoading}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800"
                  aria-label="Enviar mensaje"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </form>
              <p className="mt-2 text-center text-[11px] text-slate-400">
                Enter para enviar · Shift + Enter para una nueva línea
              </p>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
