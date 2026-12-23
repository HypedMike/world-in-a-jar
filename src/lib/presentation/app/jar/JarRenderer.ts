import { VisualizationType } from "../../../jar";
import { CellKind } from "../../simulation/constants/jarCells";
import type { CellKindCode } from "../../simulation/interfaces/jarCells";
import type { JarView } from "../../simulation/interfaces/jarCells";
import { SOIL, CELL_COLORS } from "./constants/jarRenderer";

/** "#rrggbb" as an opaque pixel for a Uint32Array view of ImageData (little-endian: ABGR). */
function pixel(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  return ((0xff << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
/** Pixel of each `CellKind`, indexed by kind. */
const cellPixels = Uint32Array.from(Object.values(CellKind), (k) => pixel(CELL_COLORS[k]));

/** Draws a jar's cells onto a canvas, keeping cells square. */
export class JarRenderer {
  /** Pixel mode: one pixel per cell, drawn here and then scaled onto the canvas. */
  private buffer: { canvas: HTMLCanvasElement; image: ImageData; pixels: Uint32Array } | null = null;

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  draw(jar: JarView, visualization: VisualizationType = VisualizationType.DRAWING): void {
    const { canvas } = this;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.style.aspectRatio = `${jar.width} / ${jar.height}`;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(w * (jar.height / jar.width));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    if (visualization === VisualizationType.PIXELS) this.drawPixels(ctx, jar);
    else this.drawShapes(ctx, jar);
  }

  /** One flat-coloured pixel per cell: fast enough for very large jars. */
  private drawPixels(ctx: CanvasRenderingContext2D, jar: JarView): void {
    const buffer = this.pixelBuffer(jar.width, jar.height);
    const { pixels } = buffer;
    const { cells } = jar;
    for (let i = 0; i < cells.length; i++) pixels[i] = cellPixels[cells[i]!]!;
    buffer.canvas.getContext("2d")!.putImageData(buffer.image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer.canvas, 0, 0, this.canvas.width, this.canvas.height);
  }

  private pixelBuffer(width: number, height: number) {
    if (this.buffer?.image.width !== width || this.buffer.image.height !== height) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const image = new ImageData(width, height);
      this.buffer = { canvas, image, pixels: new Uint32Array(image.data.buffer) };
    }
    return this.buffer;
  }

  /** A square per fox and a circle per rabbit: clearer, but slow on large jars. */
  private drawShapes(ctx: CanvasRenderingContext2D, jar: JarView): void {
    const cell = this.canvas.width / jar.width;
    ctx.fillStyle = SOIL;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const { cells, width } = jar;
    for (let i = 0; i < cells.length; i++) {
      const kind = cells[i] as CellKindCode;
      if (kind === CellKind.EMPTY) continue;
      const x = (i % width) * cell;
      const y = Math.floor(i / width) * cell;
      ctx.fillStyle = CELL_COLORS[kind];
      if (kind === CellKind.RABBIT) {
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * 0.38, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const pad = cell * 0.1;
        ctx.fillRect(x + pad, y + pad, cell - 2 * pad, cell - 2 * pad);
      }
    }
  }
}
