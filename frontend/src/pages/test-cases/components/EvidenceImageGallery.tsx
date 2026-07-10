import { Image as ImageIcon, X } from "lucide-react";

interface EvidenceImageGalleryProps {
  images: string[];
  onRemove?: (index: number) => void;
  editable?: boolean;
}

export function EvidenceImageGallery({ images, onRemove, editable = false }: EvidenceImageGalleryProps) {
  if (images.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 p-6 text-center text-sm text-gray-500">
        Sin imágenes
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {images.map((image, i) => (
        <div key={`${image}-${i}`} className="relative border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-950">
          <img src={image} alt={`Evidencia ${i + 1}`} className="w-full max-h-80 object-contain rounded-lg bg-white" />
          {editable && onRemove && (
            <button type="button" onClick={() => onRemove(i)}
              className="absolute top-1 right-1 p-1 rounded bg-white/90 text-red-600 shadow-sm hover:bg-red-50">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
