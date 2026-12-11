import { useEffect, useRef, useCallback } from "react";
import type { DetectedHand } from "../types";

/** MediaPipe hand landmark connections for drawing the skeleton. */
const CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm (mcp chain)
  [5, 9], [9, 13], [13, 17],
];

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  hands: DetectedHand[];
  showLandmarks: boolean;
  isActive: boolean;
  onStart: () => void;
  onStop: () => void;
}

export default function CameraView({
  videoRef,
  hands,
  showLandmarks,
  isActive,
  onStart,
  onStop,
}: CameraViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawHands = useCallback(() => {
    if (!showLandmarks || !canvasRef.current || !videoRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Match canvas display size to the rendered video element
    const video = videoRef.current;
    canvas.width = video.clientWidth;
    canvas.height = video.clientHeight;

    if (canvas.width === 0 || canvas.height === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    // Draw in raw coordinates; CSS scaleX(-1) on both video + canvas handles mirroring
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fbbf24"; // saffron
    ctx.fillStyle = "#ffffff";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    for (const hand of hands) {
      const lm = hand.landmarks;

      // Draw connections
      ctx.beginPath();
      for (const [a, b] of CONNECTIONS) {
        ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
        ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
      }
      ctx.stroke();

      // Draw landmarks
      for (const point of lm) {
        ctx.beginPath();
        ctx.arc(
          point.x * canvas.width,
          point.y * canvas.height,
          4,
          0,
          2 * Math.PI
        );
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.stroke();
        ctx.strokeStyle = "#fbbf24";
      }
    }

    ctx.restore();
  }, [showLandmarks, videoRef, hands]);

  // Redraw whenever hands change
  useEffect(() => {
    drawHands();
  }, [hands, showLandmarks, drawHands]);

  // Resize canvas when video renders
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const resize = () => {
      canvas.width = video.clientWidth;
      canvas.height = video.clientHeight;
      drawHands();
    };
    video.addEventListener("loadedmetadata", resize);
    video.addEventListener("resize", resize);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      window.removeEventListener("resize", resize);
      video.removeEventListener("loadedmetadata", resize);
      video.removeEventListener("resize", resize);
    };
  }, [videoRef, drawHands]);

  return (
    <div
      className="relative w-full min-h-[400px] md:min-h-[500px] max-h-[75vh] bg-black rounded-2xl overflow-hidden shadow-xl border border-white/10"
      style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-auto object-contain block"
        style={{ transform: "scaleX(-1)" }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ transform: "scaleX(-1)" }}
      />
      {!isActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-900/95 backdrop-blur-sm z-10">
          <div className="w-16 h-16 rounded-full bg-saffron-500/10 border border-saffron-500/20 flex items-center justify-center mb-5">
            <svg
              className="w-8 h-8 text-saffron-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
              />
            </svg>
          </div>
          <h3 className="text-white font-semibold text-sm md:text-base">
            Camera is off
          </h3>
          <p className="text-white/50 text-xs md:text-sm mt-1">
            Click below to start recognition
          </p>
          <button
            onClick={onStart}
            className="mt-6 px-7 py-3 rounded-xl bg-saffron-500 text-white font-semibold text-sm md:text-base shadow-lg shadow-saffron-500/30 hover:bg-saffron-400 active:scale-[0.98] transition"
          >
            Start recognition
          </button>
        </div>
      )}
      {isActive && (
        <>
          <button
            onClick={onStop}
            aria-label="Stop recognition"
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/40 hover:bg-rose-600 hover:scale-105 transition-all active:scale-95"
            title="Stop recognition"
          >
            <span className="w-4 h-4 bg-white rounded-sm" />
          </button>
          {!showLandmarks && (
            <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 bg-black/60 px-2.5 py-1 rounded-lg text-[11px] text-white/90 backdrop-blur-sm border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-saffron-400 animate-pulse" />
              Live preview
            </div>
          )}
        </>
      )}
    </div>
  );
}
