import { useEffect, useState } from "react";
import logo from "@/assets/breatherise-logo.png";

type LoadingScreenProps = { onComplete: () => void };

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    let timeout: ReturnType<typeof setTimeout>;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const elapsed = Date.now() - startedAt;
      if (elapsed >= 5000) {
        setProgress(100);
        onComplete();
        return;
      }

      // Keep the opening moment quiet, then use irregular, natural-looking jumps.
      if (elapsed > 1150) {
        setProgress((current) => {
          const next = Math.min(96, current + Math.round(3 + Math.random() * 13));
          return Math.max(current, next);
        });
      }
      timeout = setTimeout(tick, 180 + Math.random() * 260);
    };

    timeout = setTimeout(tick, 1250 + Math.random() * 650);
    return () => {
      stopped = true;
      clearTimeout(timeout);
    };
  }, [onComplete]);

  return (
    <div
      className="site-loader fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-background px-6"
      role="status"
      aria-live="polite"
      aria-label={`Loading BreatheRise, ${progress} percent`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,var(--visual-glow-a),transparent_48%)]" />
      <div className="relative flex w-full max-w-xs flex-col items-center">
        <div className="relative h-24 w-64 overflow-hidden sm:h-28 sm:w-72">
          <img src={logo} alt="BreatheRise logo" className="absolute inset-0 h-full w-full object-contain opacity-25" />
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(${100 - progress}% 0 0 0)` }}
          >
            <img src={logo} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-contain" />
            <div className="loader-water absolute inset-x-0 bottom-0 h-[38%] opacity-45" />
          </div>
        </div>
        <div className="mt-9 flex w-full items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          <span>Preparing your space</span>
          <span className="tabular-nums text-primary">{progress}%</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-primary/10">
          <div className="h-full rounded-full bg-gradient-brand transition-[width] duration-300 ease-out" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-5 text-xs text-muted-foreground">A calmer way forward starts here.</p>
      </div>
    </div>
  );
}
