/**
 * HASTAVAK - Debug Panel Component
 * ============================================================================
 * Shows live hand detection debug info: detected hands, matched gesture,
 * confidence, finger states (L/R/U/D), and per-gesture distances.
 * Always renders all sections with placeholder values to prevent layout shift.
 */

import type { DetectedHand } from "../types";
import { getFingerStates } from "../utils/gestures";
import type { FingerState } from "../utils/gestures";

const fingerKeys: string[] = ["thumb", "index", "middle", "ring", "pinky"];

const fingerLabels: Record<string, string> = {
  thumb: "Thumb",
  index: "Index",
  middle: "Middle",
  ring: "Ring",
  pinky: "Pinky",
};

const directionColors: Record<string, string> = {
  left: "text-rose-400",
  right: "text-green-400",
  up: "text-saffron-400",
  down: "text-white/40",
};

interface DebugPanelProps {
  hands: DetectedHand[];
  gesture: string | null;
  confidence: number;
  minDist?: number;
  allDistances?: Array<{ gestureName: string; confidence: number; minDist: number }>;
  fingerConfidence?: number;
  fingerGesture?: string | null;
}

export default function DebugPanel({
  hands,
  gesture,
  confidence,
  minDist,
  allDistances,
  fingerConfidence,
  fingerGesture,
}: DebugPanelProps) {
  return (
    <section className="glass-panel p-3 md:p-4">
      <h3 className="text-[10px] md:text-xs font-semibold text-saffron-400 uppercase tracking-wider mb-2">
        Debug: Hand Detection
      </h3>
      <div className="text-[10px] md:text-xs text-white/80">
        {/* Hands detected count - always shown */}
        <div className="mb-1">
          Hands detected: <span className="text-white">{hands.length}</span>
        </div>

        {/* Matched gesture - always shown */}
        <div className="mb-2">
          Matched gesture:
          <span className={`ml-1 font-medium ${gesture ? "text-saffron-400" : "text-white/50"}`}>
            {gesture || "—"}
          </span>
          {confidence > 0 && (
            <span className="ml-1 text-white/60">
              ({(confidence * 100).toFixed(0)}% match, dist={minDist?.toFixed(2) ?? "—"})
            </span>
          )}
          {fingerGesture && fingerConfidence && fingerConfidence > 0 && (
            <span className="ml-1 text-white/60">
              | Finger: {(fingerConfidence ?? 0) * 100}%
            </span>
          )}
        </div>

        {/* All gesture distances - always shown */}
        <div className="mb-2">
          <div className="text-[9px] text-white/60 mb-1">All gesture distances:</div>
          <div className="flex gap-2">
            {(allDistances?.length ?? 0) > 0 ? (
              allDistances?.map((d) => (
                <span
                  key={d.gestureName}
                  className={`px-2 py-0.5 rounded text-[9px] ${
                    d.confidence > 0.3
                      ? "bg-saffron-500/20 text-saffron-400 border border-saffron-500/30"
                      : "bg-white/5 text-white/40 border border-white/10"
                  }`}
                >
                  {d.gestureName}: {(d.confidence * 100).toFixed(0)}%
                </span>
              ))
            ) : (
              <span className="px-2 py-0.5 rounded text-[9px] text-white/40 bg-white/5 border border-white/10">
                —
              </span>
            )}
          </div>
        </div>

        {/* Per-hand finger states - always shown */}
        {hands.length > 0 ? (
          hands.map((hand, i) => (
            <div key={i} className="mb-2 border-b border-white/5 pb-1 last:border-0">
              <div className="text-white/70 mb-1">
                Hand {i + 1}: <span className="text-saffron-400">{hand.handedness}</span>{" "}
                <span className="text-white/40 text-[9px]">(MediaPipe raw)</span>
              </div>
              <div className="flex gap-1 text-[9px] leading-tight">
                {fingerKeys.map((f) => {
                  const state = getFingerStates(hand)[f] as FingerState;
                  const displayDir =
                    state.direction === "left"
                      ? "right"
                      : state.direction === "right"
                      ? "left"
                      : state.direction;
                  const dirColor = directionColors[state.direction];
                  return (
                    <span key={f} className="flex flex-col items-center gap-0.5">
                      <span className={`font-bold ${dirColor}`}>
                        {displayDir.charAt(0).toUpperCase()}
                      </span>
                      <span className={`text-white/40 ${state.extended ? "font-bold" : ""}`}>
                        {fingerLabels[f]}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="mb-2 border-b border-white/5 pb-1">
            <div className="text-white/70 mb-1">
              Hand 1: <span className="text-white/40">—</span>
            </div>
            <div className="flex gap-1 text-[9px] leading-tight">
              {fingerKeys.map((f) => (
                <span key={f} className="flex flex-col items-center gap-0.5">
                  <span className={`font-bold text-white/40`}>–</span>
                  <span className={`text-white/40`}>{fingerLabels[f]}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="mt-2 text-[9px] text-white/50">
        L = Left &nbsp;·&nbsp; R = Right &nbsp;·&nbsp; U = Up &nbsp;·&nbsp; D = Down
      </div>
    </section>
  );
}