/**
 * HASTAVAK - Camera Hook
 * ============================================================================
 * Manages the webcam stream and MediaPipe Hand Landmarker detection.
 * Provides:
 *   - videoRef: Ref to the <video> element
 *   - isActive: Whether the camera is running
 *   * error: Any camera error message
 *   - hands: Array of detected hands (21 landmarks each)
 *   - start(): Open camera and initialize MediaPipe
 *   - stop(): Stop camera and release resources
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { landmarkerService } from "../services/landmarker";
import { config } from "../config/config";
import type { DetectedHand } from "../types";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hands, setHands] = useState<DetectedHand[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDetectRef = useRef(0);

  /** Start camera: request stream, init MediaPipe, begin detection loop. */
  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: config.CAMERA_WIDTH },
          height: { ideal: config.CAMERA_HEIGHT },
        },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Video element not found");
      video.srcObject = stream;
      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => resolve();
      });
      await video.play();
      await landmarkerService.init();
      setIsActive(true);
    } catch (err: any) {
      setError(err?.message || "Failed to start camera. Check permissions.");
    }
  }, []);

  /** Stop camera: release stream, pause video, reset state. */
  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.srcObject = null;
      video.pause();
    }
    setHands([]);
    setIsActive(false);
  }, []);

  /** Detection loop: runs MediaPipe detection every DETECTION_INTERVAL_MS. */
  const loop = useCallback((now: number) => {
    if (!isActive) return;
    const video = videoRef.current;
    if (!video) return;
    if (now - lastDetectRef.current >= config.DETECTION_INTERVAL_MS) {
      lastDetectRef.current = now;
      try {
        const detected = landmarkerService.detect(video, now);
        setHands(detected);
      } catch {
        // keep running
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [isActive]);

  useEffect(() => {
    if (isActive) {
      rafRef.current = requestAnimationFrame(loop);
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, loop]);

  useEffect(() => {
    return () => {
      stop();
      landmarkerService.close();
    };
  }, [stop]);

  return { videoRef, isActive, error, hands, start, stop };
}
