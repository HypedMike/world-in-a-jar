import { useEffect, useLayoutEffect, useRef } from "react";
import { JarRenderer } from "./JarRenderer";
import type { JarCanvasProps } from "./interfaces/jarCanvas";

/** The jar's canvas. Redraws on every new frame and on resize. */
export function JarCanvas({ view, visualization }: JarCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<JarRenderer | null>(null);
  const latest = useRef({ view, visualization });

  // Layout effect: draw before the browser paints, and inside a flushSync render.
  useLayoutEffect(() => {
    latest.current = { view, visualization };
    renderer.current ??= new JarRenderer(canvas.current!);
    if (view) renderer.current.draw(view, visualization);
  }, [view, visualization]);

  useEffect(() => {
    const redraw = () => {
      const { view, visualization } = latest.current;
      if (view) renderer.current?.draw(view, visualization);
    };
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, []);

  return (
    <div className="jar">
      <canvas ref={canvas} aria-label="Simulation grid" />
    </div>
  );
}
