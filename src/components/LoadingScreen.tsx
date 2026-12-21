import { useEffect, useRef, type CSSProperties } from "react";
import logo from "@/assets/breatherise-logo.png";

type LoadingScreenProps = {
  onSeal: () => void;
  phase: "loading" | "seal" | "exit" | "done";
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeInOutSine = (value: number) => -(Math.cos(Math.PI * clamp01(value)) - 1) / 2;

export function LoadingScreen({ onSeal, phase }: LoadingScreenProps) {
  const loaderRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minDuration = reduceMotion ? 700 : 1650;
    const maxWait = reduceMotion ? 1800 : 4500;
    let ready = false;
    let cancelled = false;
    let raf = 0;
    let progress = 0;
    const startedAt = performance.now();
    let previousAt = startedAt;

    const imageReady = new Image();
    imageReady.src = logo;
    const imagePromise = imageReady.decode().catch(() => undefined);
    const fontsPromise = document.fonts?.ready ?? Promise.resolve();
    const windowPromise = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    Promise.all([imagePromise, fontsPromise, windowPromise]).then(() => { ready = true; });

    const hardCap = window.setTimeout(() => { ready = true; }, maxWait);
    const paint = (value: number) => {
      loaderRef.current?.style.setProperty("--p", value.toFixed(4));
      if (counterRef.current) {
        counterRef.current.textContent = String(Math.min(100, Math.floor(value * 100 + 0.0001)));
      }
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(64, now - previousAt);
      previousAt = now;
      const timeProgress = easeInOutSine((now - startedAt) / minDuration);
      const target = ready ? timeProgress : Math.min(timeProgress, 0.9);
      progress += (target - progress) * (1 - Math.exp(-dt / 140));

      if (ready && timeProgress >= 1 && progress > 0.996) {
        paint(1);
        window.clearTimeout(hardCap);
        onSeal();
        return;
      }
      paint(progress);
      raf = requestAnimationFrame(tick);
    };

    paint(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(hardCap);
    };
  }, [onSeal]);

  return (
    <div ref={loaderRef} className="site-loader" data-phase={phase} role="status" aria-live="polite" aria-label="Loading BreatheRise">
      <div className="site-loader-frame" aria-hidden="true" />
      <div className="site-loader-core">
        <div className="site-loader-glow">
          <div className="site-loader-logo" style={{ "--loader-logo": `url("${logo}")` } as CSSProperties}>
            <div className="site-loader-base" />
            <div className="site-loader-water">
              <i className="site-loader-wave site-loader-wave-back" />
              <i className="site-loader-wave site-loader-wave-front" />
              <div className="site-loader-water-body" />
            </div>
          </div>
        </div>
      </div>
      <p className="site-loader-meta" aria-hidden="true">
        <span className="site-loader-count"><span ref={counterRef}>0</span><b>%</b></span>
        <small>Preparing your space</small>
      </p>
    </div>
  );
}
