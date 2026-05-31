import { useState } from "react";
import { Download, Film, Image as ImageIcon } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

export default function ResultDisplay() {
  const { result, error } = useAppStore();
  const [viewMode, setViewMode] = useState<"animation" | "frames">("animation");

  const handleDownload = (format: "png" | "gif") => {
    if (!result) return;

    const link = document.createElement("a");
    if (format === "gif" && result.gif_base64) {
      link.href = `data:image/gif;base64,${result.gif_base64}`;
      link.download = `pixel-art-${Date.now()}.gif`;
    } else {
      link.href = `data:image/png;base64,${result.image_base64}`;
      link.download = `pixel-art-${Date.now()}.png`;
    }
    link.click();
  };

  const handleDownloadFrame = (frameBase64: string, index: number) => {
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${frameBase64}`;
    link.download = `pixel-art-frame-${index + 1}-${Date.now()}.png`;
    link.click();
  };

  if (error) {
    return (
      <div className="pixel-border bg-pixel-bg p-4 animate-slide-up">
        <div className="flex items-start gap-3">
          <span className="font-pixel text-[10px] text-red-500 mt-0.5">!</span>
          <div>
            <p className="font-pixel text-[10px] text-red-400 mb-1">ERROR</p>
            <p className="font-mono text-sm text-red-300">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const isAnimation = result.parameters.is_animation && result.gif_base64;
  const hasFrames = result.frames_base64 && result.frames_base64.length > 0;

  return (
    <div className="space-y-3 animate-slide-up">
      <div className="pixel-border-glow bg-pixel-bg p-3 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-5">
          <div
            className="w-full h-full animate-scanline"
            style={{
              background:
                "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,136,0.1) 2px, rgba(0,255,136,0.1) 4px)",
            }}
          />
        </div>

        {isAnimation && viewMode === "animation" ? (
          <img
            src={`data:image/gif;base64,${result.gif_base64}`}
            alt="Generated pixel art animation"
            className="w-full animate-pixel-reveal"
            style={{ imageRendering: "pixelated" }}
          />
        ) : (
          <img
            src={`data:image/png;base64,${result.image_base64}`}
            alt="Generated pixel art"
            className="w-full animate-pixel-reveal"
            style={{ imageRendering: "pixelated" }}
          />
        )}
      </div>

      {isAnimation && hasFrames && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("animation")}
              className={`pixel-btn text-[7px] px-2 py-1.5 flex items-center gap-1 ${
                viewMode === "animation"
                  ? "pixel-btn-secondary"
                  : "bg-pixel-surface text-pixel-border border-pixel-border"
              }`}
            >
              <Film size={10} />
              GIF
            </button>
            <button
              onClick={() => setViewMode("frames")}
              className={`pixel-btn text-[7px] px-2 py-1.5 flex items-center gap-1 ${
                viewMode === "frames"
                  ? "pixel-btn-secondary"
                  : "bg-pixel-surface text-pixel-border border-pixel-border"
              }`}
            >
              <ImageIcon size={10} />
              FRAMES
            </button>
          </div>

          {viewMode === "frames" && (
            <div className="grid grid-cols-2 gap-2 animate-slide-up">
              {result.frames_base64!.map((frameB64, idx) => (
                <div
                  key={idx}
                  className="pixel-border bg-pixel-bg p-1 cursor-pointer hover:border-pixel-purple transition-colors"
                  onClick={() => handleDownloadFrame(frameB64, idx)}
                  title={`Click to download frame ${idx + 1}`}
                >
                  <img
                    src={`data:image/png;base64,${frameB64}`}
                    alt={`Frame ${idx + 1}`}
                    className="w-full"
                    style={{ imageRendering: "pixelated" }}
                  />
                  <p className="font-mono text-[8px] text-pixel-border text-center mt-1">
                    F{idx + 1}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => handleDownload("png")}
          className="pixel-btn pixel-btn-secondary flex items-center gap-2"
        >
          <ImageIcon size={12} />
          PNG
        </button>
        {isAnimation && result.gif_base64 && (
          <button
            onClick={() => handleDownload("gif")}
            className="pixel-btn pixel-btn-primary flex items-center gap-2"
          >
            <Film size={12} />
            GIF
          </button>
        )}
      </div>

      <div className="pixel-border bg-pixel-bg p-3">
        <p className="font-pixel text-[8px] text-pixel-border mb-2">&gt; PARAMS_</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs">
          <span className="text-pixel-border">Prompt:</span>
          <span className="text-neon-green truncate">{result.prompt}</span>
          <span className="text-pixel-border">ControlNet:</span>
          <span className="text-pixel-purple">{result.parameters.controlnet_type}</span>
          <span className="text-pixel-border">Steps:</span>
          <span className="text-neon-green">{result.parameters.num_inference_steps}</span>
          <span className="text-pixel-border">CFG Scale:</span>
          <span className="text-neon-green">{result.parameters.guidance_scale}</span>
          <span className="text-pixel-border">CN Weight:</span>
          <span className="text-neon-green">{result.parameters.controlnet_conditioning_scale}</span>
          <span className="text-pixel-border">Palette:</span>
          <span className="text-pixel-purple">{result.parameters.palette || "none"}</span>
          {result.parameters.is_animation && (
            <>
              <span className="text-pixel-border">Frames:</span>
              <span className="text-pixel-amber">{result.parameters.frame_count}</span>
              <span className="text-pixel-border">Duration:</span>
              <span className="text-pixel-amber">{result.parameters.frame_duration_ms}ms</span>
            </>
          )}
          {result.parameters.lora_scale !== undefined && result.parameters.lora_scale !== null && (
            <>
              <span className="text-pixel-border">LoRA Scale:</span>
              <span className="text-pixel-amber">{result.parameters.lora_scale}</span>
            </>
          )}
          <span className="text-pixel-border">Post-processed:</span>
          <span className={result.parameters.postprocessed ? "text-neon-green" : "text-pixel-amber"}>
            {result.parameters.postprocessed ? "YES" : "NO"}
          </span>
        </div>
      </div>
    </div>
  );
}
