import { useAppStore } from "@/store/useAppStore";

export default function PromptInput() {
  const { prompt, setPrompt } = useAppStore();

  return (
    <div className="space-y-2">
      <label className="font-pixel text-[10px] text-neon-green tracking-wider">
        &gt; PROMPT_
      </label>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder='Describe your pixel art... e.g. "a brave knight standing on a castle tower at sunset"'
        rows={3}
        className="pixel-input w-full resize-none text-sm leading-relaxed"
      />
      <p className="font-mono text-xs text-pixel-border">
        {prompt.length}/2000 chars
      </p>
    </div>
  );
}
