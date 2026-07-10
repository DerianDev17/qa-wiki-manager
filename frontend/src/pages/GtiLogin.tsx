import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, ArrowRight } from "lucide-react";

export function GtiLoginPage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/login", { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <Shield className="w-12 h-12 text-blue-600 mx-auto mb-3 animate-pulse" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">GTI-CPP-PRO</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          Redirigiendo al sistema de autenticación...
        </p>
        <div className="flex items-center justify-center gap-2 text-blue-600">
          <ArrowRight className="w-4 h-4 animate-pulse" />
          <span className="text-sm">Accediendo a login seguro</span>
        </div>
      </div>
    </div>
  );
}