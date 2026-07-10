import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { useToast } from "@/components/ui/Toast";
import { CertificationsSummary } from "@/components/ui/CertificationsSummary";
import { SpaceTasksSection } from "@/components/ui/SpaceTasksSection";
import { GtiSpaceCertifications } from "@/components/ui/GtiSpaceCertifications";
import { SpaceHeader } from "./components/SpaceHeader";
import { SpaceStats } from "./components/SpaceStats";
import { QuickActions } from "./components/QuickActions";
import { PageTree } from "./components/PageTree";
import { SpaceMembers } from "./components/SpaceMembers";
import { SpaceTimeline } from "./components/SpaceTimeline";
import { SpaceKanban } from "./components/SpaceKanban";
import { SpaceActivityFeed } from "./components/SpaceActivityFeed";
import { SpaceAnalytics } from "./components/SpaceAnalytics";
import { SpaceTeamMetrics } from "./components/SpaceTeamMetrics";
import { EditSpaceModal } from "./components/EditSpaceModal";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import type { Space, Page, SpaceUpdate, PageCreate, SpaceDashboard } from "@/types";

export function SpaceViewPage() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setCurrentSpace, setCurrentPage, fetchSpacePages, pages } = useAppStore();
  const { addToast } = useToast();
  const [showCreatePage, setShowCreatePage] = useState(false);
  const [showEditSpace, setShowEditSpace] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState("");

  const { data: space, isLoading } = useQuery<Space>({
    queryKey: ["space", spaceId],
    queryFn: () => api.spaces.getById(Number(spaceId)),
    enabled: !!spaceId,
  });

  const { data: spaceDashboard } = useQuery<SpaceDashboard>({
    queryKey: ["space-dashboard", spaceId],
    queryFn: () => api.dashboard.getSpaceStats(Number(spaceId)),
    enabled: !!spaceId,
  });

  useEffect(() => {
    if (space) {
      setCurrentSpace(space);
      fetchSpacePages(space.id);
    }
  }, [space]);

  const updateSpaceMutation = useMutation({
    mutationFn: (data: SpaceUpdate) => api.spaces.update(Number(spaceId), data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["space", spaceId] });
      setCurrentSpace(updated);
      setShowEditSpace(false);
      addToast("success", "Espacio actualizado", "Los cambios se han guardado");
    },
    onError: () => {
      addToast("error", "Error", "No se pudo actualizar el espacio");
    },
  });

  const deleteSpaceMutation = useMutation({
    mutationFn: () => api.spaces.delete(Number(spaceId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      setCurrentSpace(null);
      addToast("success", "Espacio eliminado", "El espacio se ha eliminado correctamente");
      navigate("/");
    },
    onError: () => {
      addToast("error", "Error", "No se pudo eliminar el espacio");
    },
  });

  const createPageMutation = useMutation({
    mutationFn: (data: PageCreate) => api.pages.create(data),
    onSuccess: (page) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      fetchSpacePages(Number(spaceId));
      setShowCreatePage(false);
      setNewPageTitle("");
      addToast("success", "Página creada", `"${page.title}" ha sido creada`);
    },
    onError: () => {
      addToast("error", "Error", "No se pudo crear la página");
    },
  });

  const handleCreatePage = useCallback(() => {
    if (!newPageTitle.trim() || !spaceId) return;
    createPageMutation.mutate({
      space_id: Number(spaceId),
      title: newPageTitle,
      content: "",
    });
  }, [newPageTitle, spaceId, createPageMutation]);

  const handleSelectPage = useCallback((page: Page) => {
    setCurrentPage(page);
    navigate(`/pages/${page.id}/edit`);
  }, [setCurrentPage, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <SpaceHeader
        space={space}
        onBack={() => navigate("/")}
        onEdit={() => setShowEditSpace(true)}
        onDelete={() => setShowDeleteConfirm(true)}
      />

      {/* Bento grid layout */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main content area */}
        <div className="lg:col-span-8 space-y-4">
          <SpaceStats
            pageCount={pages.length}
            spaceId={Number(spaceId)}
          />

          <QuickActions
            spaceDashboard={spaceDashboard}
            onCreatePage={() => { setShowCreatePage(true); setNewPageTitle(""); }}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PageTree
              pages={pages}
              showCreatePage={showCreatePage}
              newPageTitle={newPageTitle}
              isCreating={createPageMutation.isPending}
              onToggleCreate={() => { setShowCreatePage(!showCreatePage); setNewPageTitle(""); }}
              onTitleChange={setNewPageTitle}
              onCreate={handleCreatePage}
              onSelectPage={handleSelectPage}
            />
            <div className="space-y-4">
              <GtiSpaceCertifications
                spaceId={Number(spaceId)}
                spaceName={space?.name}
              />
              {spaceDashboard && spaceDashboard.recent_tasks.length > 0 && (
                <SpaceTasksSection
                  tasks={spaceDashboard.recent_tasks}
                  spaceName={space?.name}
                />
              )}
              <SpaceAnalytics spaceId={Number(spaceId)} />
            </div>
          </div>
        </div>

        {/* Sidebar compartment */}
        <div className="lg:col-span-4 space-y-4">
          <SpaceMembers spaceId={Number(spaceId)} />
          <SpaceTeamMetrics spaceId={Number(spaceId)} />
          <SpaceTimeline spaceId={Number(spaceId)} />
          <SpaceKanban spaceId={Number(spaceId)} />
          <SpaceActivityFeed spaceId={Number(spaceId)} />
        </div>
      </div>

      {showEditSpace && space && (
        <EditSpaceModal
          space={space}
          onClose={() => setShowEditSpace(false)}
          onSave={(data) => updateSpaceMutation.mutate(data)}
        />
      )}

      {showDeleteConfirm && space && (
        <DeleteConfirmModal
          spaceName={space.name}
          spaceKey={space.key}
          isDeleting={deleteSpaceMutation.isPending}
          onConfirm={() => deleteSpaceMutation.mutate()}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
