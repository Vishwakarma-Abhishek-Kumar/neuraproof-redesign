/**
 * A rocks glass, drawn as SVG paths (stage px) so the same paths can be painted
 * into the backdrop the ice refracts (via Path2D). The back of the glass and
 * the drink sit behind the cube; the front wall, rim and a tinted front of the
 * drink sit in front of it, so the cube looks as if it is in the glass.
 */
export type Glass = {
  cx: number;
  top: number;
  bottom: number;
  rx: number;
  ry: number;
  rxBase: number;
  surfaceY: number;
  rxSurface: number;
  rySurface: number;
  backRim: string;
  frontRim: string;
  walls: string;
  base: string;
  drink: string;
  surface: string;
  drinkFront: string;
  shine: string;
};

const arc = (rx: number, ry: number, sweep: 0 | 1, x: number, y: number) => `A ${rx} ${ry} 0 0 ${sweep} ${x} ${y}`;

export function glassShape(cx: number, bottom: number, width: number, level = 0.52): Glass {
  const rx = width / 2;
  const height = width * 1.02;
  const top = bottom - height;
  const ry = rx * 0.2;
  const rxBase = rx * 0.86;
  const ryBase = rxBase * 0.2;
  const inner = bottom - height * 0.12; // inside floor (thick glass base)
  const surfaceY = top + height * (1 - level);
  const t = (surfaceY - top) / (bottom - top);
  const rxSurface = (rx + (rxBase - rx) * t) * 0.97;
  const rySurface = rxSurface * 0.2;
  const rxFloor = rxBase * 0.94;
  const ryFloor = rxFloor * 0.2;

  return {
    cx,
    top,
    bottom,
    rx,
    ry,
    rxBase,
    surfaceY,
    rxSurface,
    rySurface,
    backRim: `M ${cx - rx} ${top} ${arc(rx, ry, 1, cx + rx, top)}`,
    frontRim: `M ${cx - rx} ${top} ${arc(rx, ry, 0, cx + rx, top)}`,
    walls: `M ${cx - rx} ${top} L ${cx - rxBase} ${bottom} M ${cx + rx} ${top} L ${cx + rxBase} ${bottom}`,
    base: `M ${cx - rxBase} ${bottom} ${arc(rxBase, ryBase, 0, cx + rxBase, bottom)} M ${cx - rxFloor} ${inner} ${arc(rxFloor, ryFloor, 0, cx + rxFloor, inner)}`,
    drink: `M ${cx - rxSurface} ${surfaceY} L ${cx - rxFloor} ${inner} ${arc(rxFloor, ryFloor, 0, cx + rxFloor, inner)} L ${cx + rxSurface} ${surfaceY} ${arc(rxSurface, rySurface, 0, cx - rxSurface, surfaceY)} Z`,
    surface: `M ${cx - rxSurface} ${surfaceY} ${arc(rxSurface, rySurface, 0, cx + rxSurface, surfaceY)} ${arc(rxSurface, rySurface, 0, cx - rxSurface, surfaceY)} Z`,
    drinkFront: `M ${cx - rxSurface} ${surfaceY} ${arc(rxSurface, rySurface, 0, cx + rxSurface, surfaceY)} L ${cx + rxFloor} ${inner} ${arc(rxFloor, ryFloor, 1, cx - rxFloor, inner)} Z`,
    shine: `M ${cx - rx * 0.72} ${top + height * 0.16} L ${cx - rxBase * 0.68} ${bottom - height * 0.2}`,
  };
}
