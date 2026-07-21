import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Clock,
  Trash2,
  Loader2,
  MessageSquare,
  Plus,
  AlertTriangle,
} from "lucide-react";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { useToast } from "@/components/ui/Toast";
import type { Page, PageVersion, PageComment, PageUpdate } from "@/types";
import { decidePageDraftUpdate } from "@/utils/pageDraft";

export function PageEditorPage() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentSpace } = useAppStore();
  const { addToast } = useToast();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [originalTitle, setOriginalTitle] = useState("");
  const [commentText, setCommentText] = useState("");
  const [authorName, setAuthorName] = useState("Usuario");
  const [pendingRemotePage, setPendingRemotePage] = useState<Page | null>(null);
  const loadedPageIdRef = useRef<number | null>(null);
  const draftRef = useRef({ title, content, originalTitle, originalContent });
  draftRef.current = { title, content, originalTitle, originalContent };

  const hasUnsavedChanges = title !== originalTitle || content !== originalContent;

  const handleBeforeUnload = useCallback((e: BeforeUnloadEvent) => {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = "";
    }
  }, [hasUnsavedChanges]);

  useEffect(() => {
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [handleBeforeUnload]);

  useEffect(() => {
    const handlePopState = () => {
      if (hasUnsavedChanges && !confirm("Tienes cambios sin guardar. ¿Seguro que quieres salir?")) {
        navigate(-1);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [hasUnsavedChanges, navigate]);

  const { data: page, isLoading } = useQuery<Page>({
    queryKey: ["page", pageId],
    queryFn: () => api.pages.getById(Number(pageId)),
    enabled: !!pageId,
  });

  const { data: versions } = useQuery<PageVersion[]>({
    queryKey: ["page-versions", pageId],
    queryFn: () => api.pages.getVersions(Number(pageId)),
    enabled: !!pageId,
  });

  const { data: comments } = useQuery<PageComment[]>({
    queryKey: ["page-comments", pageId],
    queryFn: () => api.pages.getComments(Number(pageId)),
    enabled: !!pageId,
  });

  useEffect(() => {
    if (page) {
      const decision = decidePageDraftUpdate({
        loadedPageId: loadedPageIdRef.current,
        incomingPageId: page.id,
        ...draftRef.current,
        incomingTitle: page.title,
        incomingContent: page.content || "",
      });
      if (decision === "preserve-conflict") {
        setPendingRemotePage(page);
        return;
      }
      if (decision === "preserve") return;

      setTitle(page.title);
      setContent(page.content || "");
      setOriginalTitle(page.title);
      setOriginalContent(page.content || "");
      loadedPageIdRef.current = page.id;
      setPendingRemotePage(null);
    }
  }, [page]);

  const updateMutation = useMutation({
    mutationFn: (data: PageUpdate) => api.pages.update(Number(pageId), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["page", pageId] });
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      setOriginalTitle(title);
      setOriginalContent(content);
      setPendingRemotePage(null);
      addToast("success", "Página guardada", "Los cambios se han guardado correctamente");
    },
    onError: () => {
      addToast("error", "Error al guardar", "No se pudieron guardar los cambios");
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: (data: { page_id: number; content: string; author_name: string }) =>
      api.pages.addComment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["page-comments", pageId] });
      setCommentText("");
      addToast("success", "Comentario añadido", "Tu comentario se ha publicado");
    },
    onError: () => {
      addToast("error", "Error", "No se pudo añadir el comentario");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.pages.delete(Number(pageId)),
    onSuccess: () => {
      addToast("success", "Página eliminada", "La página ha sido eliminada");
      navigate(currentSpace ? `/spaces/${currentSpace.id}` : "/");
    },
    onError: () => {
      addToast("error", "Error", "No se pudo eliminar la página");
    },
  });

  const handleSave = () => {
    if (!title.trim()) {
      addToast("error", "Título requerido", "El título no puede estar vacío");
      return;
    }
    updateMutation.mutate({ title, content });
  };

  const handleDelete = () => {
    if (!confirm("¿Estás seguro de que quieres eliminar esta página?")) return;
    deleteMutation.mutate();
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    addCommentMutation.mutate({
      page_id: Number(pageId),
      content: commentText,
      author_name: authorName || "Anonymous",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => {
            if (hasUnsavedChanges && !confirm("Tienes cambios sin guardar. ¿Seguro que quieres salir?")) {
              return;
            }
            navigate(currentSpace ? `/spaces/${currentSpace.id}` : "/");
          }}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver{currentSpace ? " al espacio" : " al inicio"}
        </button>
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <span className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded">
              Sin guardar
            </span>
          )}
          <button
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
          >
            <Trash2 className="w-4 h-4" />
            Eliminar
          </button>
          <button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Guardar
          </button>
        </div>
      </div>

      {pendingRemotePage && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Otra persona actualizó esta página</p>
              <p className="text-xs opacity-80">Tu borrador local se conservó para evitar perder cambios.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setTitle(pendingRemotePage.title);
              setContent(pendingRemotePage.content || "");
              setOriginalTitle(pendingRemotePage.title);
              setOriginalContent(pendingRemotePage.content || "");
              loadedPageIdRef.current = pendingRemotePage.id;
              setPendingRemotePage(null);
            }}
            className="shrink-0 rounded-md border border-amber-400 px-3 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:border-amber-600 dark:hover:bg-amber-900/60"
          >
            Cargar versión remota
          </button>
        </div>
      )}

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Título de la página"
        className="w-full text-3xl font-bold text-gray-900 dark:text-white bg-transparent border-none outline-none placeholder-gray-300 dark:placeholder-gray-600 mb-6"
      />

      <div className="mb-8">
        <TiptapEditor
          content={content}
          onChange={setContent}
          placeholder="Escribe el contenido de tu página..."
        />
      </div>

      {versions && versions.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 mb-8">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Historial de versiones
          </h3>
          <div className="space-y-2">
            {versions.slice(0, 5).map((version) => (
              <div
                key={version.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm"
              >
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">v{version.version}</span>
                  {version.change_note && (
                    <span className="text-gray-500 dark:text-gray-400 ml-2">{version.change_note}</span>
                  )}
                </div>
                <span className="text-gray-400">
                  {new Date(version.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          Comentarios ({comments?.length || 0})
        </h3>

        <div className="mb-6">
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Tu nombre"
              className="w-40 px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Escribe un comentario..."
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleAddComment())}
              rows={2}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
            />
            <button
              onClick={handleAddComment}
              disabled={!commentText.trim() || addCommentMutation.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 self-end"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {comments?.map((comment) => (
            <div key={comment.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm text-gray-900 dark:text-white">
                  {comment.author_name || "Anonymous"}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(comment.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-sm">{comment.content}</p>
            </div>
          ))}
          {comments?.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No hay comentarios aún</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
