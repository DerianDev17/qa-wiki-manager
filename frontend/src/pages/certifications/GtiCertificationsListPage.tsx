import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, ClipboardList } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { STATUS_FLOW, STATUS_LABELS } from "./constants";
import { CertificationCard } from "./components/CertificationCard";

export function GtiCertificationsListPage() {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const [search, setSearch] = useState("");
  const [filterEstado, setFilterEstado] = useState("");

  const filtered = certifications.filter((c) => {
    const matchesSearch = !search || c.nombre.toLowerCase().includes(search.toLowerCase()) || c.codigoRequerimiento.toLowerCase().includes(search.toLowerCase());
    const matchesEstado = !filterEstado || c.estado === filterEstado;
    return matchesSearch && matchesEstado;
  });

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Certificaciones QA</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Gestión de certificaciones en ambiente pre-productivo GTI-CPP-PRO</p>
        </div>
        <button onClick={() => navigate("/certifications/new")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 sm:w-auto">
          <Plus className="w-4 h-4" />
          Nueva certificación
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o código..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white sm:w-auto">
          <option value="">Todos los estados</option>
          {STATUS_FLOW.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{certifications.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">En ejecución</p>
          <p className="text-xl font-bold text-blue-600">{certifications.filter((c) => c.estado === "ejecucion_pruebas").length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Certificadas</p>
          <p className="text-xl font-bold text-green-600">{certifications.filter((c) => c.estado === "certificada").length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Suspendidas</p>
          <p className="text-xl font-bold text-red-600">{certifications.filter((c) => c.estado === "suspendida").length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Casos totales</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{testCases.length}</p>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No hay certificaciones</p>
            <p className="text-sm">Crea la primera certificación para comenzar</p>
          </div>
        ) : (
          filtered.map((cert) => (
            <CertificationCard key={cert.id} cert={cert} />
          ))
        )}
      </div>
    </div>
  );
}
