/**
 * Petits outils de dessin au canevas 2D pour les interfaces des scènes Phaser
 * (panneaux, boutons, icônes) : on dessine une fois dans une texture, net à la densité de l'écran.
 */

export const GAME_FONT = "'Arial Rounded MT Bold', Nunito, system-ui, Arial, sans-serif";
export const font = (size: number, weight = 900) => `${weight} ${size}px ${GAME_FONT}`;

/** Oscillation douce 0 → 1 → 0 sur une période (secondes). */
export const wave = (t: number, period: number, delay = 0) => (1 - Math.cos(((t - delay) / period) * Math.PI * 2)) / 2;

/** Dégradé vertical : liste de [position 0..1, couleur]. */
export function vGradient(ctx: CanvasRenderingContext2D, y: number, h: number, stops: Array<[number, string]>) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/** Rectangle arrondi rempli, avec bordure et ombre portée facultatives. */
export function roundBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  opts: { fill: string | CanvasGradient; stroke?: string; line?: number; shadow?: { color: string; dy: number; blur?: number } },
) {
  ctx.save();
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow.color;
    ctx.shadowOffsetY = opts.shadow.dy;
    ctx.shadowBlur = opts.shadow.blur ?? 0;
  }
  const half = (opts.line ?? 0) / 2;
  ctx.beginPath();
  ctx.roundRect(x + half, y + half, w - half * 2, h - half * 2, Math.max(0, r - half));
  ctx.fillStyle = opts.fill;
  ctx.fill();
  ctx.restore();
  if (opts.stroke && opts.line) {
    ctx.beginPath();
    ctx.roundRect(x + half, y + half, w - half * 2, h - half * 2, Math.max(0, r - half));
    ctx.lineWidth = opts.line;
    ctx.strokeStyle = opts.stroke;
    ctx.stroke();
  }
}

/** Texte centré verticalement, raccourci avec « … » s'il dépasse `maxW`. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  let t = text;
  if (ctx.measureText(t).width > maxW) {
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
    t = `${t}…`;
  }
  ctx.fillText(t, x, y);
}

// --- Icônes dessinées (centrées en cx, cy ; taille = côté du carré) ---

export function iconPlay(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.6, cy - s * 0.8);
  ctx.lineTo(cx + s * 0.85, cy);
  ctx.lineTo(cx - s * 0.6, cy + s * 0.8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function iconGear(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, hole: string) {
  const R = size / 2;
  const teeth = 8;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? R : R * 0.74;
    if (i === 0) ctx.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    else ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = hole;
  ctx.fill();
}

export function iconExit(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  const s = size / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Porte ouverte à droite
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.15, cy - s * 0.55);
  ctx.lineTo(cx + s * 0.15, cy - s * 0.85);
  ctx.lineTo(cx - s * 0.85, cy - s * 0.85);
  ctx.lineTo(cx - s * 0.85, cy + s * 0.85);
  ctx.lineTo(cx + s * 0.15, cy + s * 0.85);
  ctx.lineTo(cx + s * 0.15, cy + s * 0.55);
  ctx.stroke();
  // Flèche vers la sortie
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.35, cy);
  ctx.lineTo(cx + s * 0.85, cy);
  ctx.moveTo(cx + s * 0.5, cy - s * 0.35);
  ctx.lineTo(cx + s * 0.85, cy);
  ctx.lineTo(cx + s * 0.5, cy + s * 0.35);
  ctx.stroke();
  ctx.restore();
}

/** Pièce d'or (Hasanat). */
export function iconCoin(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const r = size / 2;
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r);
  g.addColorStop(0, '#fff2a8');
  g.addColorStop(0.45, '#ffc928');
  g.addColorStop(1, '#e59a12');
  ctx.beginPath();
  ctx.arc(cx, cy, r - size * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = size * 0.09;
  ctx.strokeStyle = '#b97a10';
  ctx.stroke();
}

/** Diamant (lieux terminés). */
export function iconGem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const x = cx - size / 2;
  const y = cy - size / 2;
  const g = ctx.createLinearGradient(x, y, x + size, y + size);
  g.addColorStop(0, '#e6fbff');
  g.addColorStop(0.45, '#5fd0ff');
  g.addColorStop(1, '#1d7fd6');
  ctx.beginPath();
  ctx.moveTo(x + size * 0.5, y + size);
  ctx.lineTo(x, y + size * 0.38);
  ctx.lineTo(x + size * 0.22, y + size * 0.08);
  ctx.lineTo(x + size * 0.78, y + size * 0.08);
  ctx.lineTo(x + size, y + size * 0.38);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
}

/** Charge une image du navigateur (pour la dessiner dans un canevas). */
export function loadHtmlImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}
