import { Upload } from "lucide-react";
import { cn } from "@/utils/cn";
import { FormField } from "./FormField";

interface AttachmentFieldProps {
  dragOver: boolean;
  setDragOver: (v: boolean) => void;
}

export function AttachmentField({ dragOver, setDragOver }: AttachmentFieldProps) {
  return (
    <FormField label="Adjunto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
        }}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
          dragOver
            ? "border-blue-400 bg-blue-50 dark:bg-blue-900/10"
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
        )}
      >
        <Upload className="w-6 h-6 mx-auto text-gray-400 mb-2" />
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Suelta los archivos para adjuntarlos o{" "}
          <span className="text-blue-600 dark:text-blue-400 font-medium cursor-pointer">
            Navegar
          </span>
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          PDF, Excel, Imágenes, Documentos
        </p>
      </div>
    </FormField>
  );
}
