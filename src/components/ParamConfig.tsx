import { RotateCcw } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color?: "green" | "purple";
}

function PixelSlider({ label, value, min, max, step, onChange, color = "green" }: SliderProps) {
  const accentColor = color === "green" ? "#00ff88" : "#b44dff";
  const dimColor = color === "green" ? "#00cc6a" : "#8a3acc";
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="font-pixel text-[8px] tracking-wider" style={{ color: accentColor }}>
          {label}
        </span>
        <span className="font-mono text-xs" style={{ color: dimColor }}>
          {value}
        </span>
      </div>
      <div className="relative h-6 flex items-center">
        <div className="absolute inset-x-0 h-2 bg-pixel-surface border border-pixel-border">
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${percentage}%`,
              backgroundColor: accentColor,
              boxShadow: `0 0 6px ${accentColor}44`,
            }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
        />
        <div
          className="absolute w-4 h-4 pointer-events-none transition-all duration-100"
          style={{
            left: `calc(${percentage}% - 8px)`,
            backgroundColor: accentColor,
            border: `2px solid ${dimColor}`,
            boxShadow: `0 0 8px ${accentColor}66`,
            imageRendering: "pixelated" as React.CSSProperties["imageRendering"],
          }}
        />
      </div>
    </div>
  );
}

export default function ParamConfig() {
  const {
    controlnetType,
    setControlnetType,
    inferenceSteps,
    setInferenceSteps,
    guidanceScale,
    setGuidanceScale,
    controlnetScale,
    setControlnetScale,
    resetControlnetScaleToDefault,
  } = useAppStore();

  const handleResetAll = () => {
    setInferenceSteps(40);
    setGuidanceScale(8.0);
    resetControlnetScaleToDefault();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <label className="font-pixel text-[10px] text-pixel-amber tracking-wider">
          &gt; CONFIG_
        </label>
        <button
          onClick={handleResetAll}
          className="flex items-center gap-1 font-mono text-[10px] text-pixel-border hover:text-pixel-amber transition-colors"
          title="Reset to recommended values"
        >
          <RotateCcw size={10} />
          RESET
        </button>
      </div>

      <div className="space-y-1">
        <span className="font-pixel text-[8px] tracking-wider text-pixel-amber">
          CONTROLNET
        </span>
        <div className="flex gap-2">
          {(["canny", "lineart"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setControlnetType(type)}
              className={`pixel-btn text-[8px] px-3 py-2 ${
                controlnetType === type
                  ? "pixel-btn-primary"
                  : "bg-pixel-surface text-pixel-border border-pixel-border hover:border-pixel-amber hover:text-pixel-amber"
              }`}
              style={
                controlnetType === type
                  ? {}
                  : { boxShadow: "0 2px 0 #00000040" }
              }
            >
              {type.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <PixelSlider
        label="STEPS"
        value={inferenceSteps}
        min={10}
        max={150}
        step={5}
        onChange={setInferenceSteps}
        color="green"
      />

      <PixelSlider
        label="CFG SCALE"
        value={guidanceScale}
        min={1}
        max={30}
        step={0.5}
        onChange={setGuidanceScale}
        color="purple"
      />

      <PixelSlider
        label="CN WEIGHT"
        value={controlnetScale}
        min={0}
        max={2}
        step={0.1}
        onChange={setControlnetScale}
        color="green"
      />
    </div>
  );
}
