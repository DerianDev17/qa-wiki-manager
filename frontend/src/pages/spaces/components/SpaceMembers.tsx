import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Plus, X, UserCheck, Shield, User } from "lucide-react";
import { api } from "@/services/api";

const ROLE_LABELS: Record<string, string> = {
  administrador_qa: "Admin QA",
  tester_qa: "Tester QA",
  responsable_funcional: "Resp. Funcional",
  solicitante: "Solicitante",
};

const ROLE_COLORS: Record<string, string> = {
  administrador_qa: "bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300",
  tester_qa: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300",
  responsable_funcional: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300",
  solicitante: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

export function SpaceMembers({ spaceId }: { spaceId: number }) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("tester_qa");

  const { data: members = [] } = useQuery({
    queryKey: ["space-members", spaceId],
    queryFn: () => api.spaces.getMembers(spaceId),
  });

  const { data: derived = [] } = useQuery({
    queryKey: ["space-derived-members", spaceId],
    queryFn: () => api.spaces.getDerivedMembers(spaceId),
  });

  const addMutation = useMutation({
    mutationFn: () => api.spaces.addMember(spaceId, { user_name: newName, user_role: newRole }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["space-members", spaceId] });
      setNewName(""); setShowAdd(false);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: number) => api.spaces.removeMember(spaceId, memberId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["space-members", spaceId] }),
  });

  const allMembers = [...derived, ...members];
  const unique = allMembers.filter((m, i, a) => a.findIndex((x) => x.user_name === m.user_name) === i);

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground/80">Miembros</h3>
          <span className="text-xs text-muted-foreground">({unique.length})</span>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="p-1 text-muted-foreground hover:text-primary rounded transition-colors">
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {showAdd && (
        <div className="flex items-center gap-2 mb-3 p-2.5 bg-muted/50 rounded-xl">
          <input value={newName} onChange={(e) => setNewName(e.target.value)}
            placeholder="Nombre del usuario" className="flex-1 h-8 px-2.5 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
          <select value={newRole} onChange={(e) => setNewRole(e.target.value)}
            className="h-8 px-2 text-xs border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
            <option value="tester_qa">Tester</option>
            <option value="administrador_qa">Admin QA</option>
            <option value="responsable_funcional">Resp. Funcional</option>
          </select>
          <button onClick={() => addMutation.mutate()} disabled={!newName.trim() || addMutation.isPending}
            className="h-8 px-3 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:brightness-110 disabled:opacity-50 transition-all">
            Agregar
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {unique.map((m) => (
          <div key={`${m.user_name}-${m.user_role}`}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-muted/50 group border border-border/50">
            <span className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">
              {m.user_name.charAt(0).toUpperCase()}
            </span>
            <span className="text-foreground/80">{m.user_name}</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${ROLE_COLORS[m.user_role] || "bg-muted text-muted-foreground"}`}>
              {ROLE_LABELS[m.user_role] || m.user_role}
            </span>
            {members.find((x) => x.user_name === m.user_name && x.id) && (
              <button onClick={() => { const found = members.find((x) => x.user_name === m.user_name); if (found) removeMutation.mutate(found.id); }}
                className="p-0.5 text-muted-foreground/40 hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        {unique.length === 0 && (
          <p className="text-xs text-muted-foreground py-2">Sin miembros asignados</p>
        )}
      </div>
    </div>
  );
}
