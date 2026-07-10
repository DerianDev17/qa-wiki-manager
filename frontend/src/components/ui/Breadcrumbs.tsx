import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

interface Crumb {
  label: string;
  href?: string;
}

function pathToCrumbs(pathname: string): Crumb[] {
  const crumbs: Crumb[] = [{ label: "Inicio", href: "/" }];
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] === "spaces") {
    if (segments[1] === "manage") {
      crumbs.push({ label: "Espacios" });
      crumbs.push({ label: "Administrar espacios" });
    } else if (segments[1] === "new") {
      crumbs.push({ label: "Espacios" });
      crumbs.push({ label: "Crear espacio" });
    } else if (segments[1]) {
      crumbs.push({ label: "Espacios", href: "/spaces/manage" });
      crumbs.push({ label: `Espacio #${segments[1]}` });
      if (segments[2] === "edit") crumbs.push({ label: "Editar" });
    }
  } else if (segments[0] === "certifications") {
    if (segments[1] === "new") {
      crumbs.push({ label: "Certificaciones", href: "/certifications" });
      crumbs.push({ label: "Nueva certificación" });
    } else if (segments[1] === "documentation") {
      crumbs.push({ label: "Certificaciones", href: "/certifications" });
      crumbs.push({ label: "Documentación de evidencias" });
    } else if (segments[1]) {
      crumbs.push({ label: "Certificaciones", href: "/certifications" });
      crumbs.push({ label: `Certificación #${segments[1]}` });
    } else {
      crumbs.push({ label: "Certificaciones" });
    }
  } else if (segments[0] === "pages") {
    crumbs.push({ label: "Espacios", href: "/spaces/manage" });
    crumbs.push({ label: "Páginas" });
    if (segments[1]) crumbs.push({ label: `Página #${segments[1]}` });
  } else if (segments[0] === "defects") {
    crumbs.push({ label: "Defectos" });
  } else if (segments[0] === "formats") {
    crumbs.push({ label: "Formatos" });
  } else if (segments[0] === "admin") {
    crumbs.push({ label: "Administración" });
  } else if (segments[0] === "time-tracker") {
    crumbs.push({ label: "Time Tracker" });
  }

  return crumbs;
}

export function Breadcrumbs() {
  const location = useLocation();
  const crumbs = pathToCrumbs(location.pathname);

  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4">
      {crumbs.map((crumb, index) => (
        <span key={index} className="flex items-center gap-1.5">
          {index > 0 && <ChevronRight className="h-3.5 w-3.5" />}
          {crumb.href ? (
            <Link
              to={crumb.href}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              {index === 0 && <Home className="h-3.5 w-3.5" />}
              {crumb.label}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
