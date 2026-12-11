/**
 * HASTAVAK - Status Panel Component
 * ============================================================================
 * Displays system status badges: camera, MediaPipe landmarker, Ollama LLM.
 * Shows the count of trained gestures.
 */

import StatusBadge from "./StatusBadge";

interface StatusPanelProps {
  isActive: boolean;       // Is the camera active?
  error: string | null;    // Any camera/error message to display
  trainedCount: number;    // Number of distinct gestures trained
}

export default function StatusPanel({
  isActive,
  error,
  trainedCount,
}: StatusPanelProps) {
  return (
    <section className="glass-panel p-4">
      <h3 className="text-[10px] md:text-xs font-semibold text-saffron-400 uppercase tracking-wider mb-3">
        System Status
      </h3>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge
            label={isActive ? "Camera active" : "Camera off"}
            variant={isActive ? "ok" : "idle"}
          />
          <StatusBadge label="MediaPipe Hand Landmarker" variant="ok" />
          <StatusBadge label="Model: custom gesture matcher" variant="ok" />
          <StatusBadge label="LLM: Ollama qwen3:0.6b" variant="warn" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[10px] md:text-xs">
        <span className="text-white/60">
          Trained gestures: <span className="text-saffron-400">{trainedCount}</span>
        </span>
        {error && <span className="text-rose-400">{error}</span>}
      </div>
      <div className="mt-3 text-[10px] text-white/50">
        Custom gesture system · Local processing only
      </div>
      {error && (
        <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-200 text-[12px]">
          {error}
        </div>
      )}
    </section>
  );
}