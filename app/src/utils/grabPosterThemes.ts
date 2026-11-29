/**
 * Design variants for the "Nth to grab" order poster. A different one is picked each time the poster opens
 * (never the same twice in a row on a device), so posters differ between orders and between people.
 */
export type PosterPattern = 'confetti' | 'rays' | 'dots' | 'waves' | 'stars';

export interface GrabPosterTheme {
  id: string;
  name: string;
  topFrom: string;       // dark band, top
  topTo: string;         // dark band, bottom
  base: string;          // poster background behind the white card
  accents: string[];     // pattern colours
  headline: string;      // rank headline colour
  laurel: string;        // bracket ornament colour
  brand: string;         // "MARKETPLAZA" label colour
  pattern: PosterPattern;
  tagline: [string, string];
  /** Rank headline; place is a real LGA/state/city or '' (never "Nigeria") */
  headlineText: (ordinal: string, place: string) => string;
}

export const GRAB_POSTER_THEMES: GrabPosterTheme[] = [
  {
    id: 'gold_night', name: 'Gold Night',
    topFrom: '#111218', topTo: '#1D1E26', base: '#F2CE7E',
    accents: ['#F5C563', '#FF6B00', '#FFE4A3', '#FFFFFF'],
    headline: '#A8741A', laurel: '#C9942E', brand: '#FF6B00', pattern: 'confetti',
    tagline: ['SHOP SMART,', 'TRADE ESCROW-SAFE'],
    headlineText: (o, p) => (p ? `${o} in ${p} to Grab` : `${o} to Grab`),
  },
  {
    id: 'emerald_market', name: 'Emerald Market',
    topFrom: '#052E1F', topTo: '#0B4A33', base: '#BFE8D2',
    accents: ['#34D399', '#A7F3D0', '#FDE68A', '#FFFFFF'],
    headline: '#047857', laurel: '#10B981', brand: '#047857', pattern: 'rays',
    tagline: ['BUY LOCAL,', 'PAY SAFELY'],
    headlineText: (o, p) => (p ? `${o} Lucky Buyer in ${p}` : `${o} Lucky Buyer`),
  },
  {
    id: 'royal_indigo', name: 'Royal Indigo',
    topFrom: '#1E1B4B', topTo: '#312E81', base: '#D9D6FE',
    accents: ['#A5B4FC', '#F0ABFC', '#FDE68A', '#FFFFFF'],
    headline: '#4338CA', laurel: '#6366F1', brand: '#4338CA', pattern: 'dots',
    tagline: ['FIRST IN LINE,', 'PROTECTED BY ESCROW'],
    headlineText: (o, p) => (p ? `Grabbed ${o} in ${p}` : `Grabbed ${o}`),
  },
  {
    id: 'sunset_coral', name: 'Sunset Coral',
    topFrom: '#431407', topTo: '#7C2D12', base: '#FED7C3',
    accents: ['#FB923C', '#FDBA74', '#FEF3C7', '#FFFFFF'],
    headline: '#C2410C', laurel: '#EA580C', brand: '#EA580C', pattern: 'waves',
    tagline: ['GOOD FINDS,', 'SAFE PAYMENTS'],
    headlineText: (o, p) => (p ? `${o} to Shop This in ${p}` : `${o} to Shop This`),
  },
  {
    id: 'ocean_teal', name: 'Ocean Teal',
    topFrom: '#042F2E', topTo: '#134E4A', base: '#C7F0EC',
    accents: ['#5EEAD4', '#99F6E4', '#FDE68A', '#FFFFFF'],
    headline: '#0F766E', laurel: '#14B8A6', brand: '#0F766E', pattern: 'stars',
    tagline: ['SHOP NEAR YOU,', 'TRADE ESCROW-SAFE'],
    headlineText: (o, p) => (p ? `${o} Shopper in ${p}` : `${o} Shopper`),
  },
];

const LAST_KEY = 'mpz_last_grab_poster_theme';
const BY_ORDER_KEY = 'mpz_grab_poster_theme_by_order';

/**
 * One design per order: a new order gets a random design different from this device's previous order, and
 * reopening the same order's poster shows the same design again. Different people get independent picks.
 */
export function pickGrabPosterTheme(orderId?: string): GrabPosterTheme {
  let byOrder: Record<string, string> = {};
  let last = '';
  try {
    byOrder = JSON.parse(localStorage.getItem(BY_ORDER_KEY) || '{}') || {};
    last = localStorage.getItem(LAST_KEY) || '';
  } catch { /* storage blocked: still random */ }

  if (orderId && byOrder[orderId]) {
    const saved = GRAB_POSTER_THEMES.find(t => t.id === byOrder[orderId]);
    if (saved) return saved;
  }
  const pool = GRAB_POSTER_THEMES.filter(t => t.id !== last);
  const theme = pool[Math.floor(Math.random() * pool.length)] || GRAB_POSTER_THEMES[0];
  try {
    localStorage.setItem(LAST_KEY, theme.id);
    if (orderId) {
      byOrder[orderId] = theme.id;
      const keys = Object.keys(byOrder);
      if (keys.length > 50) keys.slice(0, keys.length - 50).forEach(k => delete byOrder[k]); // keep the last 50 orders
      localStorage.setItem(BY_ORDER_KEY, JSON.stringify(byOrder));
    }
  } catch { /* storage blocked */ }
  return theme;
}

/** Draw the dark band pattern for a theme onto the poster canvas (band height h). */
export function drawPosterPattern(ctx: CanvasRenderingContext2D, theme: GrabPosterTheme, W: number, h: number) {
  const c = theme.accents;
  ctx.save();
  switch (theme.pattern) {
    case 'confetti':
      for (let i = 0; i < 28; i++) {
        ctx.save();
        ctx.translate(((i * 97) % (W - 40)) + 20, ((i * 53) % 130) + 18);
        ctx.rotate(((i * 37) % 180) * (Math.PI / 180));
        ctx.fillStyle = c[i % c.length];
        ctx.globalAlpha = 0.72;
        ctx.fillRect(-10, -3, 20, 6);
        ctx.restore();
      }
      break;
    case 'rays': {
      ctx.globalAlpha = 0.16;
      const cx = W / 2, cy = h * 1.1;
      for (let i = 0; i < 18; i++) {
        const a0 = Math.PI + (i / 18) * Math.PI;
        const a1 = a0 + Math.PI / 36;
        ctx.fillStyle = c[i % 2];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * W, cy + Math.sin(a0) * W);
        ctx.lineTo(cx + Math.cos(a1) * W, cy + Math.sin(a1) * W);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'dots':
      ctx.globalAlpha = 0.55;
      for (let y = 16; y < 150; y += 26) {
        for (let x = 14 + ((y / 26) % 2) * 13; x < W; x += 26) {
          ctx.fillStyle = c[Math.floor((x + y) / 26) % c.length];
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'waves':
      ctx.lineWidth = 5;
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = c[k % c.length];
        ctx.globalAlpha = 0.45 - k * 0.07;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const y = 34 + k * 30 + Math.sin((x / W) * Math.PI * 4 + k) * 12;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    case 'stars':
      for (let i = 0; i < 22; i++) {
        const x = ((i * 131) % (W - 40)) + 20;
        const y = ((i * 67) % 140) + 14;
        const r = 4 + (i % 3) * 2;
        ctx.fillStyle = c[i % c.length];
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const rad = p % 2 === 0 ? r : r * 0.42;
          const ang = (p * Math.PI) / 4 - Math.PI / 2;
          if (p === 0) ctx.moveTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
          else ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
  }
  ctx.restore();
}
