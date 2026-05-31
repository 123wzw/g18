import { useCallback, useRef } from "react";
import { Upload, X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

export default function SketchUpload() {
  const { sketchFile, sketchPreview, setSketchFile, setSketchPreview } = useAppStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setSketchFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setSketchPreview(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    },
    [setSketchFile, setSketchPreview]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;

      setSketchFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setSketchPreview(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    },
    [setSketchFile, setSketchPreview]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleClear = useCallback(() => {
    setSketchFile(null);
    setSketchPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setSketchFile, setSketchPreview]);

  return (
    <div className="space-y-2">
      <label className="font-pixel text-[10px] text-pixel-purple tracking-wider">
        &gt; SKETCH_ <span className="text-pixel-border">(optional)</span>
      </label>

      {sketchPreview ? (
        <div className="relative pixel-border bg-pixel-bg p-2">
          <img
            src={sketchPreview}
            alt="Sketch preview"
            className="w-full h-40 object-contain"
            style={{ imageRendering: "pixelated" }}
          />
          <button
            onClick={handleClear}
            className="absolute top-1 right-1 bg-pixel-surface border border-pixel-border p-1 hover:border-red-500 hover:bg-red-500/10 transition-colors"
          >
            <X size={14} className="text-red-400" />
          </button>
          <p className="font-mono text-xs text-pixel-border mt-1 truncate">
            {sketchFile?.name}
          </p>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => inputRef.current?.click()}
          className="pixel-border border-dashed bg-pixel-bg/50 p-6 flex flex-col items-center justify-center cursor-pointer hover:border-pixel-purple hover:bg-pixel-purple/5 transition-colors min-h-[120px]"
        >
          <Upload size={24} className="text-pixel-border mb-2" />
          <p className="font-mono text-xs text-pixel-border text-center">
            Drop sketch here or click to upload
          </p>
          <p className="font-mono text-[10px] text-pixel-border/50 mt-1">
            PNG, JPG supported
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
