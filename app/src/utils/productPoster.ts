import QRCode from 'qrcode';

export interface ProductPosterInput {
  title: string;
  price: number;
  currencySymbol?: string;
  images: string[];       // up to 5 are used
  productUrl: string;     // link to the product on Marketplaza
  shopName?: string;
}

const loadImg = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Draw an image to cover the box (crop, keep aspect ratio). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = next;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '...';
  }
  return lines;
}

/**
 * Product poster for WhatsApp status/chats: up to 5 product photos, title, price, QR code and the product link.
 * 1080 x 1350 PNG. Photos that cannot be loaded (e.g. blocked by CORS) are skipped.
 */
export async function renderProductPoster(input: ProductPosterInput): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const loaded = (await Promise.all(input.images.filter(Boolean).slice(0, 5).map(loadImg)))
    .filter((i): i is HTMLImageElement => Boolean(i));

  ctx.fillStyle = '#121318';
  ctx.fillRect(0, 0, W, H);

  // Photo grid: 1 large, 2 split, 3 = 1 big + 2 stacked, 4 = 2x2, 5 = 1 big + 4 small
  const gx = 48, gy = 120, gw = W - 96, gh = 760, gap = 12;
  const cells: Array<[number, number, number, number]> = [];
  const n = loaded.length;
  if (n === 1) cells.push([gx, gy, gw, gh]);
  else if (n === 2) { const w = (gw - gap) / 2; cells.push([gx, gy, w, gh], [gx + w + gap, gy, w, gh]); }
  else if (n === 3) { const w = (gw - gap) * 0.6; const w2 = gw - gap - w; const h2 = (gh - gap) / 2; cells.push([gx, gy, w, gh], [gx + w + gap, gy, w2, h2], [gx + w + gap, gy + h2 + gap, w2, h2]); }
  else if (n === 4) { const w = (gw - gap) / 2; const h = (gh - gap) / 2; cells.push([gx, gy, w, h], [gx + w + gap, gy, w, h], [gx, gy + h + gap, w, h], [gx + w + gap, gy + h + gap, w, h]); }
  else if (n >= 5) { const w = (gw - gap) * 0.5; const w2 = (gw - gap - w - gap) / 2; const h2 = (gh - gap) / 2;
    cells.push([gx, gy, w, gh], [gx + w + gap, gy, w2, h2], [gx + w + gap + w2 + gap, gy, w2, h2], [gx + w + gap, gy + h2 + gap, w2, h2], [gx + w + gap + w2 + gap, gy + h2 + gap, w2, h2]); }
  if (n === 0) {
    ctx.fillStyle = '#1E1F25';
    ctx.fillRect(gx, gy, gw, gh);
  }
  loaded.forEach((img, i) => cells[i] && drawCover(ctx, img, ...cells[i]));

  // Brand header
  ctx.fillStyle = '#FF6B00';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('Marketplaza', 48, 80);
  if (input.shopName) {
    ctx.fillStyle = '#A3A3A3';
    ctx.font = '28px sans-serif';
    const shop = input.shopName.length > 32 ? input.shopName.slice(0, 31) + '...' : input.shopName;
    ctx.fillText(shop, W - 48 - ctx.measureText(shop).width, 80);
  }

  // Title and price
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 52px sans-serif';
  const titleLines = wrapLines(ctx, input.title || 'New product', W - 96 - 260, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, 48, 960 + i * 62));
  ctx.fillStyle = '#FF6B00';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(`${input.currencySymbol || 'NGN '}${Number(input.price || 0).toLocaleString()}`, 48, 960 + titleLines.length * 62 + 30);

  // QR code to the product
  try {
    const qr = await loadImg(await QRCode.toDataURL(input.productUrl, { width: 220, margin: 1 }));
    if (qr) ctx.drawImage(qr, W - 48 - 220, 920, 220, 220);
  } catch {
    // QR optional
  }

  // Link and escrow line
  ctx.fillStyle = '#D4D4D4';
  ctx.font = '30px sans-serif';
  const link = input.productUrl.replace(/^https?:\/\//, '');
  ctx.fillText(link.length > 52 ? link.slice(0, 51) + '...' : link, 48, H - 110);
  ctx.fillStyle = '#A3A3A3';
  ctx.font = '26px sans-serif';
  ctx.fillText('Pay safely with Marketplaza escrow', 48, H - 62);

  try {
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  } catch {
    return null; // canvas tainted by an image without CORS
  }
}

/**
 * Share the poster to WhatsApp: the phone's share sheet (with the image) where supported,
 * otherwise save the poster and open WhatsApp with the text and link.
 */
export async function shareProductPosterToWhatsApp(input: ProductPosterInput, fallbackText: string): Promise<'shared' | 'saved' | 'link'> {
  const blob = await renderProductPoster(input);
  const text = `${fallbackText}\n${input.productUrl}`;
  if (blob) {
    const file = new File([blob], 'marketplaza-product.png', { type: 'image/png' });
    if (navigator.share && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text, title: input.title });
        return 'shared';
      } catch {
        // cancelled; fall through to the WhatsApp link
      }
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marketplaza-product.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      return 'saved';
    }
  }
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  return 'link';
}
