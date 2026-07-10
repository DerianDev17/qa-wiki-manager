import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { HelpCircle, Book, FileText, Keyboard, AlertTriangle, Info, ExternalLink } from "lucide-react";
import { useClickOutside } from "@/hooks/useClickOutside";

function HelpButton({
  icon,
  label,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  description?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground/80 hover:bg-muted transition-colors group"
      title={description}
    >
      <span className="text-muted-foreground group-hover:text-foreground transition-colors w-4 h-4 flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span className="flex-1 text-left">{label}</span>
      {description?.startsWith("mailto") && (
        <ExternalLink className="w-3 h-3 text-muted-foreground/50" />
      )}
    </button>
  );
}

export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useClickOutside(menuRef, () => setOpen(false));

  const handleNavigate = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
        title="Ayuda"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden py-1">
          <div className="px-4 py-2 border-b border-border">
            <p className="text-xs font-semibold text-foreground">Ayuda y recursos</p>
          </div>
          <HelpButton
            icon={<Book className="w-4 h-4" />}
            label="Centro de ayuda"
            description="Documentación completa del sistema"
            onClick={() => handleNavigate("/help")}
          />
          <HelpButton
            icon={<FileText className="w-4 h-4" />}
            label="Guía de inicio rápido"
            description="Primeros pasos en 5 minutos"
            onClick={() => handleNavigate("/help#quickstart")}
          />
          <HelpButton
            icon={<Keyboard className="w-4 h-4" />}
            label="Atajos de teclado"
            description="Teclas rápidas del sistema"
            onClick={() => handleNavigate("/help/shortcuts")}
          />
          <div className="border-t border-border my-1" />
          <HelpButton
            icon={<AlertTriangle className="w-4 h-4" />}
            label="Reportar problema"
            description="mailto:soporte@qawiki.com"
            onClick={() => window.open("mailto:soporte@qawiki.com?subject=Reporte%20de%20problema%20-%20QA%20Wiki%20Manager")}
          />
          <HelpButton
            icon={<Info className="w-4 h-4" />}
            label="Acerca de QA Wiki"
            description="Versión y créditos del sistema"
            onClick={() => handleNavigate("/help/about")}
          />
        </div>
      )}
    </div>
  );
}
