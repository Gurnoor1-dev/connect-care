import { useEffect, useState, type CSSProperties } from "react";
import logo from "@/assets/breatherise-logo.png";

type LoadingScreenProps = { onComplete: () => void };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeInOutSine = (value: number) => -(Math.cos(Math.PI * clamp01(value)) - 1) / 2;

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = performance.now();
    const fillDuration = 4800;
    let cancelled = false;

    const paint = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startedAt;
      const eased = easeInOutSine(elapsed / fillDuration);
      // The easing curve itself provides the soft acceleration and deceleration;
      // no random jumps or late catch-up are needed.
      setProgress(Math.min(99, Math.floor(eased * 99)));

      if (elapsed < 5000) {
        frame = requestAnimationFrame(paint);
      } else {
        setProgress(100);
        finishTimer = setTimeout(onComplete, 180);
      }
    };

    frame = requestAnimationFrame(paint);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [onComplete]);

  return (
    <div
      className="site-loader"
      role="status"
      aria-live="polite"
      aria-label={`Loading BreatheRise, ${progress} percent`}
      style={{ "--loader-logo": `url("${logo}")` } as CSSProperties}
    >
      <div className="site-loader-core">
        <div className="site-loader-mark" aria-hidden="true">
          <div className="site-loader-base" />
          <div className="site-loader-fill" style={{ transform: `translateY(${100 - progress}%)` }}>
            <i className="site-loader-wave site-loader-wave-back" />
            <i className="site-loader-wave site-loader-wave-front" />
            <div className="site-loader-water" />
          </div>
        </div>
        <div className="site-loader-meta">
          <span className="site-loader-count">{progress}<b>%</b></span>
          <small>Preparing your space</small>
        </div>
      </div>
    </div>
  );
}
