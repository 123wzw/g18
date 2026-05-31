import { useEffect, useState } from "react";
import { Zap, Monitor, Cpu } from "lucide-react";
import PromptInput from "@/components/PromptInput";
import SketchUpload from "@/components/SketchUpload";
import ParamConfig from "@/components/ParamConfig";
import PaletteSelector from "@/components/PaletteSelector";
import AnimationMode from "@/components/AnimationMode";
import GenerateButton from "@/components/GenerateButton";
import ResultDisplay from "@/components/ResultDisplay";
import { useGenerate } from "@/hooks/useGenerate";
import { useAppStore } from "@/store/useAppStore";

function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-pixel-bg flex flex-col items-center justify-center z-50 boot-animation">
      <div className="pixel-border bg-pixel-surface p-8 max-w-md w-full mx-4">
        <div className="flex items-center gap-3 mb-6">
          <Monitor size={20} className="text-neon-green" />
          <span className="font-pixel text-[10px] text-neon-green">PIXELFORGE</span>
        </div>
        <div className="space-y-2 font-mono text-xs">
          <p className="text-pixel-border">
            <span className="text-neon-green">[OK]</span> Initializing system...
          </p>
          <p className="text-pixel-border">
            <span className="text-neon-green">[OK]</span> Loading UI modules...
          </p>
          <p className="text-pixel-border">
            <span className="animate-pixel-blink text-pixel-amber">[...]</span> Connecting to AI backend...
          </p>
        </div>
        <div className="mt-4 h-2 bg-pixel-bg border border-pixel-border overflow-hidden">
          <div
            className="h-full bg-neon-green animate-pulse"
            style={{ width: "60%", imageRendering: "pixelated" }}
          />
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  const { checkHealth } = useGenerate();
  const [health, setHealth] = useState<{ status: string; model_loaded: boolean; device: string } | null>(null);
  const { isGenerating } = useAppStore();

  useEffect(() => {
    const check = async () => {
      const h = await checkHealth();
      setHealth(h);
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  return (
    <div className="flex items-center justify-between font-mono text-[10px] text-pixel-border px-1">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div
            className={`w-2 h-2 ${
              health?.model_loaded ? "bg-neon-green" : health?.status === "loading" ? "bg-pixel-amber animate-pulse" : "bg-red-500"
            }`}
            style={{ imageRendering: "pixelated" }}
          />
          <span>{health?.model_loaded ? "MODEL READY" : health?.status === "loading" ? "MODEL LOADING" : "OFFLINE"}</span>
        </div>
        {health?.device && (
          <div className="flex items-center gap-1">
            <Cpu size={10} />
            <span>{health.device.toUpperCase()}</span>
          </div>
        )}
      </div>
      {isGenerating && (
        <div className="flex items-center gap-1.5 text-pixel-amber animate-pulse">
          <Zap size={10} />
          <span>GENERATING</span>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [showBoot, setShowBoot] = useState(true);
  const { result, error, isGenerating } = useAppStore();

  useEffect(() => {
    const timer = setTimeout(() => setShowBoot(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (showBoot) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-pixel-bg relative animate-fade-in">
      <div className="crt-overlay" />

      <div className="max-w-[960px] mx-auto px-4 py-6">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-neon-green flex items-center justify-center pixel-border">
              <span className="font-pixel text-[8px] text-pixel-bg">PX</span>
            </div>
            <div>
              <h1 className="font-pixel text-sm text-neon-green tracking-wider">
                PIXELFORGE
              </h1>
              <p className="font-mono text-xs text-pixel-border">
                8-bit Pixel Art Generator
              </p>
            </div>
          </div>
          <div className="h-px bg-gradient-to-r from-neon-green/50 via-pixel-purple/30 to-transparent" />
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-5">
            <div className="pixel-border bg-pixel-surface p-5 space-y-5">
              <PromptInput />
              <SketchUpload />
            </div>

            <div className="pixel-border bg-pixel-surface p-5">
              <ParamConfig />
            </div>

            <div className="pixel-border bg-pixel-surface p-5">
              <PaletteSelector />
            </div>

            <div className="pixel-border bg-pixel-surface p-5">
              <AnimationMode />
            </div>

            <GenerateButton />
          </div>

          <div className="space-y-4">
            <div className="pixel-border bg-pixel-surface p-5 min-h-[300px]">
              {result || error ? (
                <ResultDisplay />
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-pixel-border">
                  <div className="w-16 h-16 border-2 border-dashed border-pixel-border flex items-center justify-center mb-3">
                    <span className="font-pixel text-[8px]">8x8</span>
                  </div>
                  <p className="font-pixel text-[8px] text-center leading-relaxed">
                    YOUR PIXEL ART
                    <br />
                    WILL APPEAR HERE
                  </p>
                  <p className="font-mono text-[10px] mt-2 text-pixel-border/50">
                    Enter a prompt and click Generate
                  </p>
                </div>
              )}
            </div>

            <StatusBar />
          </div>
        </div>

        <footer className="mt-8 pt-4 border-t border-pixel-border/30">
          <p className="font-mono text-[10px] text-pixel-border/40 text-center">
            PixelForge v2.0 &middot; SD 1.5 + ControlNet + Pixel LoRA + Palette &middot; Powered by Diffusers
          </p>
        </footer>
      </div>
    </div>
  );
}
