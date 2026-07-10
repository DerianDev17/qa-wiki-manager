export const ACTIVITY_TYPES = [
  "Historia",
  "Caso de prueba",
  "Defecto",
  "Evidencia",
  "Tarea QA",
  "Mejora",
  "Incidencia",
];

export const STATUS_OPTIONS = [
  "Tareas por hacer",
  "En progreso",
  "En revisión",
  "Bloqueado",
  "Aprobado",
  "Rechazado",
];

export const TAG_OPTIONS = [
  "VCAS",
  "QA",
  "Certificación",
  "Producción",
  "Regresión",
  "Automatización",
];

export const TEAM_OPTIONS = ["QA", "Desarrollo", "Producto", "Soporte", "Infraestructura"];

export const SPRINT_OPTIONS = [
  "Sprint 1",
  "Sprint 2",
  "Sprint 3",
  "Sprint 4",
  "Sprint 5",
];

export interface FormData {
  espacio: string;
  space_id?: number;
  tipoActividad: string;
  estado: string;
  resumen: string;
  descripcion: string;
  asignado: string;
  etiquetas: string[];
  principal: string;
  fechaVencimiento: string;
  team: string;
  startDate: string;
  sprint: string;
  storyPoints: string;
  flagged: boolean;
  crearOtra: boolean;
}

export const initialForm: FormData = {
  espacio: "",
  tipoActividad: "Historia",
  estado: "Tareas por hacer",
  resumen: "",
  descripcion: "",
  asignado: "Automático",
  etiquetas: [],
  principal: "",
  fechaVencimiento: "",
  team: "",
  startDate: "",
  sprint: "",
  storyPoints: "",
  flagged: false,
  crearOtra: false,
};
