import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { sanitizeHtml } from "@/utils/sanitize";
import type { Page } from "@/types";

export function PageViewPage() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const { currentSpace } = useAppStore();

  const { data: page, isLoading } = useQuery<Page>({
    queryKey: ["page", pageId],
    queryFn: () => api.pages.getById(Number(pageId)),
    enabled: !!pageId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button
        onClick={() => navigate(currentSpace ? `/spaces/${currentSpace.id}` : "/")}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver{currentSpace ? " al espacio" : " al inicio"}
      </button>

      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">{page?.title}</h1>

      {page?.content && (
        <div
          className="prose prose-lg dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }}
        />
      )}

      {!page?.content && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <p>Esta página no tiene contenido</p>
        </div>
      )}
    </div>
  );
}