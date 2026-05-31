import { create } from "zustand";

interface GenerateParameters {
  controlnet_type: string;
  num_inference_steps: number;
  guidance_scale: number;
  controlnet_conditioning_scale: number;
  lora_scale?: number;
  palette?: string;
  postprocessed?: boolean;
  is_animation?: boolean;
  frame_count?: number;
  frame_duration_ms?: number;
}

interface GenerateResult {
  success: boolean;
  image_base64: string;
  gif_base64?: string;
  frames_base64?: string[];
  prompt: string;
  parameters: GenerateParameters;
}

interface PaletteInfo {
  id: string;
  name: string;
  color_count: number;
  preview_colors: number[][];
}

interface AppState {
  prompt: string;
  sketchFile: File | null;
  sketchPreview: string | null;
  controlnetType: "canny" | "lineart";
  inferenceSteps: number;
  guidanceScale: number;
  controlnetScale: number;
  palette: string;
  animationMode: boolean;
  frameCount: number;
  isGenerating: boolean;
  result: GenerateResult | null;
  error: string | null;
  modelLoaded: boolean;
  modelLoading: boolean;
  palettes: PaletteInfo[];

  setPrompt: (prompt: string) => void;
  setSketchFile: (file: File | null) => void;
  setSketchPreview: (preview: string | null) => void;
  setControlnetType: (type: "canny" | "lineart") => void;
  resetControlnetScaleToDefault: () => void;
  setInferenceSteps: (steps: number) => void;
  setGuidanceScale: (scale: number) => void;
  setControlnetScale: (scale: number) => void;
  setPalette: (palette: string) => void;
  setAnimationMode: (mode: boolean) => void;
  setFrameCount: (count: number) => void;
  setIsGenerating: (generating: boolean) => void;
  setResult: (result: GenerateResult | null) => void;
  setError: (error: string | null) => void;
  setModelLoaded: (loaded: boolean) => void;
  setModelLoading: (loading: boolean) => void;
  setPalettes: (palettes: PaletteInfo[]) => void;
}

export const useAppStore = create<AppState>((set) => ({
  prompt: "",
  sketchFile: null,
  sketchPreview: null,
  controlnetType: "canny",
  inferenceSteps: 40,
  guidanceScale: 8.0,
  controlnetScale: 0.7,
  palette: "none",
  animationMode: false,
  frameCount: 4,
  isGenerating: false,
  result: null,
  error: null,
  modelLoaded: false,
  modelLoading: false,
  palettes: [],

  setPrompt: (prompt) => set({ prompt }),
  setSketchFile: (sketchFile) => set({ sketchFile }),
  setSketchPreview: (sketchPreview) => set({ sketchPreview }),
  setControlnetType: (controlnetType) =>
    set({
      controlnetType,
      controlnetScale: controlnetType === "canny" ? 0.7 : 0.85,
    }),
  resetControlnetScaleToDefault: () =>
    set((state) => ({
      controlnetScale: state.controlnetType === "canny" ? 0.7 : 0.85,
    })),
  setInferenceSteps: (inferenceSteps) => set({ inferenceSteps }),
  setGuidanceScale: (guidanceScale) => set({ guidanceScale }),
  setControlnetScale: (controlnetScale) => set({ controlnetScale }),
  setPalette: (palette) => set({ palette }),
  setAnimationMode: (animationMode) => set({ animationMode }),
  setFrameCount: (frameCount) => set({ frameCount }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setResult: (result) => set({ result }),
  setError: (error) => set({ error }),
  setModelLoaded: (modelLoaded) => set({ modelLoaded }),
  setModelLoading: (modelLoading) => set({ modelLoading }),
  setPalettes: (palettes) => set({ palettes }),
}));
