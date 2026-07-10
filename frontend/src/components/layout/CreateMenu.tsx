import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X, Maximize2, FileText, Bug, TestTube, ClipboardList } from "lucide-react";
import { CreateActivityModal } from "./CreateActivityModal";
import { useClickOutside } from "@/hooks/useClickOutside";

const QUICK_ITEMS = [
  {
    id: "certificacion",
    label: "Certificación QA",
    description: "Nueva certificación GTI-CPP-PRO",
    icon: <FileText className="w-4 h-4" />,
    route: "/certifications/new",
  },
  {
    id: "caso-prueba",
    label: "Caso de prueba",
    description: "Nuevo caso con formulario completo",
    icon: <TestTube className="w-4 h-4" />,
    route: null, // abre modal
  },
  {
    id: "defecto",
    label: "Defecto",
    description: "Reportar defecto BUG-XXXXX",
    icon: <Bug className="w-4 h-4" />,
    route: null, // abre modal
  },
  {
    id: "actividad",
    label: "Actividad QA",
    description: "Tarea, historia o incidencia",
    icon: <ClipboardList className="w-4 h-4" />,
    route: null, // abre modal
  },
];

export function CreateMenu() {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useClickOutside(menuRef, () => setOpen(false));

  const handleItem = (item: typeof QUICK_ITEMS[0]) => {
    if (item.route) {
      navigate(item.route);
      setOpen(false);
    } else {
      setOpen(false);
      setModalOpen(true);
    }
  };

  const handleExpand = () => {
    setOpen(false);
    setModalOpen(true);
  };

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center gap-1.5 px-3 h-8 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Crear</span>
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-1 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-50 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Crear nuevo</h3>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleExpand}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  title="Expandir"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick items */}
            <div className="p-2 space-y-0.5">
              {QUICK_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleItem(item)}
                  className="flex items-center gap-3 w-full p-3 rounded-lg text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500 group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-blue-900/20 dark:group-hover:text-blue-400 transition-colors shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.label}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{item.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <CreateActivityModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
