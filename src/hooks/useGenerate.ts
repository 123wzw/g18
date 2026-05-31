import { useCallback } from "react";
import { useAppStore } from "@/store/useAppStore";

const API_BASE = import.meta.env.VITE_API_BASE || "";

export function useGenerate() {
  const {
    prompt,
    sketchFile,
    controlnetType,
    inferenceSteps,
    guidanceScale,
    controlnetScale,
    palette,
    animationMode,
    frameCount,
    isGenerating,
    setIsGenerating,
    setResult,
    setError,
  } = useAppStore();

  const generate = useCallback(async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("controlnet_type", controlnetType);
      formData.append("num_inference_steps", String(inferenceSteps));
      formData.append("guidance_scale", String(guidanceScale));
      formData.append("controlnet_conditioning_scale", String(controlnetScale));
      formData.append("palette", palette);
      formData.append("animation_mode", String(animationMode));
      formData.append("frame_count", String(frameCount));

      if (sketchFile) {
        formData.append("sketch", sketchFile);
      }

      const controller = new AbortController();

      const response = await fetch(`${API_BASE}/api/generate`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
        },
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(
          `Server returned non-JSON response (${contentType || "unknown"}). ` +
          "This may happen if multiple requests are sent simultaneously."
        );
      }

      let data;
      try {
        const text = await response.text();
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error("Failed to parse server response. Please try again.");
      }

      if (!response.ok) {
        throw new Error(data.detail || `HTTP ${response.status}`);
      }

      setResult(data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Request cancelled");
      } else {
        setError(err instanceof Error ? err.message : "Generation failed");
      }
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, sketchFile, controlnetType, inferenceSteps, guidanceScale, controlnetScale, palette, animationMode, frameCount, setIsGenerating, setResult, setError]);

  const checkHealth = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/health`, {
        headers: {
          "Accept": "application/json",
        },
      });
      const data = await response.json();
      return data;
    } catch {
      return { status: "error", model_loaded: false, device: "unknown" };
    }
  }, []);

  return { generate, checkHealth, isGenerating };
}
