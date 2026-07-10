import { FileText, Plus, X, Loader2, ChevronRight } from "lucide-react";
import type { Page, PageTree } from "@/types";

function PageTree({
  pages,
  showCreatePage,
  newPageTitle,
  isCreating,
  onToggleCreate,
  onTitleChange,
  onCreate,
  onSelectPage,
}: {
  pages: PageTree[];
  showCreatePage: boolean;
  newPageTitle: string;
  isCreating: boolean;
  onToggleCreate: () => void;
  onTitleChange: (title: string) => void;
  onCreate: () => void;
  onSelectPage: (page: Page) => void;
}) {
  const renderTree = (pageList: PageTree[], level = 0) => {
    return pageList.map((page) => (
      <div key={page.id}>
        <div
          onClick={() => onSelectPage(page)}
          className="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-muted/50 group"
          style={{ paddingLeft: `${level * 20 + 16}px` }}
        >
          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-sm text-foreground truncate flex-1">{page.title}</span>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
        {page.children.length > 0 && renderTree(page.children, level + 1)}
      </div>
    ));
  };

  return (
    <div className="bg-card rounded-xl border border-border min-h-[200px]">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="space-y-0.5">
          <h2 className="font-semibold text-foreground">Páginas</h2>
          <p className="text-xs text-muted-foreground">Documentación, guías y notas del espacio</p>
        </div>
        <button
          onClick={onToggleCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-xl hover:brightness-110 transition-all"
        >
          <Plus className="w-4 h-4" />
          Nueva
        </button>
      </div>

      {showCreatePage && (
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex gap-2">
            <input
              type="text"
              value={newPageTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onCreate()}
              placeholder="Título de la página"
              autoFocus
              className="flex-1 px-4 py-2 border border-border rounded-xl bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
            <button
              onClick={onCreate}
              disabled={isCreating}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-xl hover:brightness-110 disabled:opacity-50 text-sm font-medium transition-all"
            >
              {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Crear"}
            </button>
            <button
              onClick={onToggleCreate}
              className="px-3 py-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {pages.length > 0 ? (
        <div className="divide-y divide-border/50">{renderTree(pages)}</div>
      ) : (
        <div className="p-10 text-center">
          <FileText className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium mb-1">Este espacio no tiene páginas</p>
          <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto leading-relaxed">
            Las páginas te permiten documentar procesos, guías técnicas y notas para el equipo QA.
          </p>
          <button
            onClick={onToggleCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-xl hover:brightness-110 transition-all text-sm"
          >
            <Plus className="w-4 h-4" />
            Crear primera página
          </button>
        </div>
      )}
    </div>
  );
}

export { PageTree };
