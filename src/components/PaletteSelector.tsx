import { useEffect } from "react";
import { Palette } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

const API_BASE = import.meta.env.VITE_API_BASE || "";

export default function PaletteSelector() {
  const { palette, setPalette, palettes, setPalettes } = useAppStore();

  useEffect(() => {
    const fetchPalettes = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/palettes`, {
          headers: { Accept: "application/json" },
        });
        const data = await res.json();
        if (data.palettes) setPalettes(data.palettes);
      } catch {
        setPalettes([
          { id: "none", name: "Unlimited", color_count: 0, preview_colors: [] },
          { id: "gameboy", name: "Game Boy (4 colors)", color_count: 4, preview_colors: [[15,56,15],[48,98,48],[139,172,15],[155,188,15]] },
          { id: "gameboy_pocket", name: "Game Boy Pocket (4 colors)", color_count: 4, preview_colors: [[0,16,0],[50,82,50],[103,138,103],[154,186,154]] },
          { id: "pico8", name: "PICO-8 (16 colors)", color_count: 16, preview_colors: [[0,0,0],[29,43,83],[126,37,83],[0,135,81],[171,82,54],[95,87,79],[194,195,199],[255,241,232]] },
          { id: "cga", name: "CGA (16 colors)", color_count: 16, preview_colors: [[0,0,0],[0,0,170],[0,170,0],[0,170,170],[170,0,0],[170,0,170],[170,85,0],[170,170,170]] },
          { id: "c64", name: "Commodore 64 (16 colors)", color_count: 16, preview_colors: [[0,0,0],[255,255,255],[136,0,0],[170,255,238],[204,68,204],[0,204,85],[0,0,170],[238,238,119]] },
          { id: "nes", name: "NES (54 colors)", color_count: 54, preview_colors: [[124,124,124],[0,0,252],[0,0,188],[68,40,188],[148,0,132],[168,0,32],[168,16,0],[136,20,0]] },
        ]);
      }
    };
    fetchPalettes();
  }, [setPalettes]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Palette size={12} className="text-pixel-purple" />
        <span className="font-pixel text-[8px] tracking-wider text-pixel-purple">
          PALETTE
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {palettes.map((p) => (
          <button
            key={p.id}
            onClick={() => setPalette(p.id)}
            className={`flex flex-col items-start p-2 border-2 transition-all ${
              palette === p.id
                ? "border-pixel-purple bg-pixel-purple/10 shadow-neon-purple"
                : "border-pixel-border bg-pixel-bg hover:border-pixel-purple/40"
            }`}
          >
            {p.id !== "none" && p.preview_colors.length > 0 && (
              <div className="flex gap-0.5 mb-1">
                {p.preview_colors.map((color, idx) => (
                  <div
                    key={idx}
                    className="w-3 h-3"
                    style={{
                      backgroundColor: `rgb(${color[0]},${color[1]},${color[2]})`,
                      imageRendering: "pixelated",
                    }}
                  />
                ))}
                {p.color_count > 8 && (
                  <span className="font-mono text-[8px] text-pixel-border ml-0.5">
                    +{p.color_count - 8}
                  </span>
                )}
              </div>
            )}
            <span
              className={`font-mono text-[9px] leading-tight ${
                palette === p.id ? "text-pixel-purple" : "text-pixel-border"
              }`}
            >
              {p.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
