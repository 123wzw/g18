import { Sparkles, Loader2 } from "lucide-react";
import { useGenerate } from "@/hooks/useGenerate";
import { useAppStore } from "@/store/useAppStore";

export default function GenerateButton() {
  const { generate, isGenerating } = useGenerate();
  const { prompt, modelLoaded } = useAppStore();

  const isDisabled = !prompt.trim() || isGenerating;

  return (
    <button
      onClick={generate}
      disabled={isDisabled}
      className={`pixel-btn w-full flex items-center justify-center gap-3 ${
        isGenerating
          ? "bg-pixel-surface text-pixel-border border-pixel-border"
          : "pixel-btn-primary"
      }`}
    >
      {isGenerating ? (
        <>
          <Loader2 size={14} className="animate-spin" />
          <span className="text-[8px]">GENERATING...</span>
          <span className="animate-pixel-blink text-neon-green">_</span>
        </>
      ) : (
        <>
          <Sparkles size={14} />
          <span>GENERATE</span>
        </>
      )}
    </button>
  );
}
