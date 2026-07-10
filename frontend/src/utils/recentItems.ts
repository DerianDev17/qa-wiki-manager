import type { GtiCertification, Space } from "@/types";
import type { VisitedItem } from "@/hooks/useVisitedItems";

export type RecentSource = "work" | "visits";

export interface RecentItem {
  id: string;
  type: "space" | "certification" | "page";
  title: string;
  context: string;
  href: string;
  icon?: string;
  timestamp: number;
}

interface BuildRecentItemsInput {
  certifications: GtiCertification[];
  spaces: Space[];
  visitedItems: VisitedItem[];
  source?: RecentSource;
}

function toTime(value: string | number | undefined) {
  if (typeof value === "number") return value;
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatCertificationContext(cert: GtiCertification, spacesById: Map<number, Space>) {
  const pieces = [
    cert.space_id ? spacesById.get(cert.space_id)?.name : undefined,
    cert.codigoRequerimiento,
    cert.estado.replace(/_/g, " "),
  ].filter(Boolean);

  return pieces.join(" · ");
}

export function buildRecentItems({
  certifications,
  spaces,
  visitedItems,
  source = "work",
}: BuildRecentItemsInput): RecentItem[] {
  const spacesById = new Map(spaces.map((space) => [space.id, space]));

  if (source === "visits") {
    return visitedItems
      .map((item): RecentItem => ({
        id: `${item.type}-${item.id}`,
        type: item.type,
        title: item.name,
        context: item.parentName || (item.type === "space" ? "Espacio" : item.type === "page" ? "Pagina" : "Certificacion"),
        href: item.href,
        icon: item.icon,
        timestamp: item.timestamp,
      }))
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  const certItems = certifications.map((cert): RecentItem => ({
    id: `certification-${cert.id}`,
    type: "certification",
    title: cert.nombre,
    context: formatCertificationContext(cert, spacesById),
    href: `/certifications/${cert.id}`,
    timestamp: toTime(cert.updatedAt || cert.createdAt),
  }));

  const spaceItems = spaces.map((space): RecentItem => ({
    id: `space-${space.id}`,
    type: "space",
    title: space.name,
    context: "Espacio",
    href: `/spaces/${space.id}`,
    icon: space.icon,
    timestamp: toTime(space.updated_at || space.created_at),
  }));

  return [...certItems, ...spaceItems].sort((a, b) => b.timestamp - a.timestamp);
}

export function filterRecentItems(items: RecentItem[], query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return items;

  return items.filter((item) =>
    `${item.title} ${item.context}`.toLowerCase().includes(normalizedQuery)
  );
}
