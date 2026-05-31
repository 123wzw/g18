import { Film, FilmOff } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

export default function AnimationMode() {
  const { animationMode, setAnimationMode, frameCount, setFrameCount } = useAppStore();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {animationMode ? (
            <Film size={12} className="text-pixel-amber" />
          ) : (
            <FilmOff size={12} className="text-pixel-border" />
          )}
          <span className="font-pixel text-[8px] tracking-wider text-pixel-amber">
            ANIMATION
          </span>
        </div>
        <button
          onClick={() => setAnimationMode(!animationMode)}
          className={`relative w-10 h-5 border-2 transition-colors ${
            animationMode
              ? "border-pixel-amber bg-pixel-amber/20"
              : "border-pixel-border bg-pixel-surface"
          }`}
        >
          <div
            className={`absolute top-0.5 w-3 h-3 transition-all ${
              animationMode
                ? "left-5 bg-pixel-amber"
                : "left-0.5 bg-pixel-border"
            }`}
            style={{ imageRendering: "pixelated" }}
          />
        </button>
      </div>

      {animationMode && (
        <div className="space-y-2 animate-slide-up">
          <div className="pixel-border bg-pixel-bg p-3">
            <p className="font-mono text-[10px] text-pixel-amber mb-2">
              Frame sequence mode: AI will generate {frameCount} coherent animation frames and compose a GIF.
            </p>

            <div className="flex items-center gap-3">
              <span className="font-pixel text-[8px] text-pixel-border">FRAMES</span>
              <div className="flex gap-1">
                {[2, 3, 4, 6, 8].map((n) => (
                  <button
                    key={n}
                    onClick={() => setFrameCount(n)}
                    className={`w-6 h-6 font-mono text-[10px] border-2 flex items-center justify-center ${
                      frameCount === n
                        ? "border-pixel-amber bg-pixel-amber/20 text-pixel-amber"
                        : "border-pixel-border text-pixel-border hover:border-pixel-amber/50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-1">
            {Array.from({ length: frameCount }, (_, i) => (
              <div
                key={i}
                className="flex-1 h-1 bg-pixel-amber"
                style={{
                  opacity: 0.3 + (i / frameCount) * 0.7,
                  imageRendering: "pixelated",
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
