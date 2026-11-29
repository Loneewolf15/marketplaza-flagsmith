import React, { useEffect, useState } from 'react';
import { X, Check, Download, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import { GRAB_POSTER_THEMES, GrabPosterTheme, pickGrabPosterTheme, drawPosterPattern } from '../utils/grabPosterThemes';
// @ts-ignore
import marketplazaLogo from '../assets/images/marketplaza_shield_logo_transparent.png';

export interface OrderGrabPosterData {
  productName: string;
  productImage: string;
  variantText?: string;
  rank: number;
  locationLabel: string;
  /** The order this poster celebrates: each order gets its own design */
  orderId?: string;
}

interface OrderGrabPosterModalProps {
  isOpen: boolean;
  data: OrderGrabPosterData | null;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

function formatOrdinal(n: number): string {
  const num = Math.max(1, Math.floor(n));
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1: return `${num}st`;
    case 2: return `${num}nd`;
    case 3: return `${num}rd`;
    default: return `${num}th`;
  }
}

export const OrderGrabPosterModal: React.FC<OrderGrabPosterModalProps> = ({
  isOpen,
  data,
  onClose,
  onShowToast,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  // One design per order, different from this device's previous order (see grabPosterThemes)
  const [theme, setTheme] = useState<GrabPosterTheme>(GRAB_POSTER_THEMES[0]);
  useEffect(() => {
    if (isOpen) setTheme(pickGrabPosterTheme(data?.orderId));
  }, [isOpen, data?.orderId]);

  const targetUrl = 'https://app.marketplaza.ng';

  useEffect(() => {
    if (!isOpen) return;
    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#111216', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [isOpen]);

  if (!isOpen || !data) return null;

  const ordinalText = formatOrdinal(data.rank);
  const placeLabel = (data.locationLabel || '').trim();
  const grabHeadline = theme.headlineText(ordinalText, placeLabel && placeLabel.toLowerCase() !== 'nigeria' ? placeLabel : '');

  const renderPosterBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    const W = 720;
    const H = 960;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const loadImg = (src: string, withCors = true): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        if (withCors && /^https?:/i.test(src)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    // Poster background: themed base colour with a dark patterned band on top
    ctx.fillStyle = theme.base;
    ctx.fillRect(0, 0, W, H);
    const band = ctx.createLinearGradient(0, 0, 0, 380);
    band.addColorStop(0, theme.topFrom);
    band.addColorStop(1, theme.topTo);
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, W, 380);
    drawPosterPattern(ctx, theme, W, 380);
    ctx.globalAlpha = 1;

    // Inner white card
    const cardX = 44;
    const cardY = 92;
    const cardW = W - 88;
    const cardH = H - 144;
    const r = 34;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cardX + r, cardY);
    ctx.lineTo(cardX + cardW - r, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + r);
    ctx.lineTo(cardX + cardW, cardY + cardH - r);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - r, cardY + cardH);
    ctx.lineTo(cardX + r, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - r);
    ctx.lineTo(cardX, cardY + r);
    ctx.quadraticCurveTo(cardX, cardY, cardX + r, cardY);
    ctx.closePath();
    ctx.fill();

    // Product image
    const prodImg = await loadImg(data.productImage, true);
    const imgBoxY = cardY + 56;
    const imgBoxSize = 360;
    if (prodImg) {
      const scale = Math.min(imgBoxSize / prodImg.width, imgBoxSize / prodImg.height);
      const dw = prodImg.width * scale;
      const dh = prodImg.height * scale;
      ctx.drawImage(prodImg, (W - dw) / 2, imgBoxY + (imgBoxSize - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#F5F5F7';
      ctx.fillRect((W - 280) / 2, imgBoxY + 40, 280, 280);
    }

    // Gold ordinal grab badge
    ctx.fillStyle = theme.headline;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(grabHeadline, W / 2, cardY + 474);

    // Product title (wrapped up to 2 lines)
    ctx.fillStyle = '#14151A';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'left';
    const textX = cardX + 44;
    const maxTextW = cardW - 88;
    const words = data.productName.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > maxTextW && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);
    const visibleLines = lines.slice(0, 2);
    visibleLines.forEach((line, idx) => {
      ctx.fillText(line, textX, cardY + 532 + idx * 36);
    });

    // Variant / subtitle
    if (data.variantText) {
      ctx.fillStyle = '#6B7280';
      ctx.font = '500 22px sans-serif';
      ctx.fillText(data.variantText, textX, cardY + 532 + visibleLines.length * 36 + 10);
    }

    // Dashed divider
    const divY = cardY + cardH - 168;
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(textX, divY);
    ctx.lineTo(cardX + cardW - 44, divY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bottom left: Marketplaza logo + catch tag
    const logoImg = await loadImg(marketplazaLogo, false);
    if (logoImg) {
      ctx.drawImage(logoImg, textX, divY + 34, 72, 72);
    }
    ctx.fillStyle = theme.brand;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MARKETPLAZA', textX + 86, divY + 58);
    ctx.fillStyle = '#4B5563';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(theme.tagline[0], textX + 86, divY + 84);
    ctx.fillText(theme.tagline[1], textX + 86, divY + 106);

    // Bottom right: QR code
    const qrImg = await loadImg(qrDataUrl, false);
    if (qrImg) {
      ctx.drawImage(qrImg, cardX + cardW - 44 - 116, divY + 20, 116, 116);
    }

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };

  const handleSavePoster = async () => {
    setIsExporting(true);
    try {
      const blob = await renderPosterBlob();
      if (!blob) {
        onShowToast?.('Could not generate poster image.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marketplaza-grab-${data.rank}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast?.('Poster saved to your device.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSharePoster = async () => {
    setIsExporting(true);
    try {
      const blob = await renderPosterBlob();
      if (blob && navigator.share) {
        const file = new File([blob], `marketplaza-grab-${data.rank}.png`, { type: 'image/png' });
        const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({
            title: `${grabHeadline} on Marketplaza`,
            text: `I just grabbed ${data.productName} on Marketplaza!`,
            files: [file],
          });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({
          title: `${grabHeadline} on Marketplaza`,
          text: `I just grabbed ${data.productName} (${grabHeadline}) on Marketplaza!`,
          url: targetUrl,
        });
        return;
      }
      await handleSavePoster();
    } catch {
      // User cancelled share sheet
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-[360px] relative pt-7">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close poster"
          className="absolute -top-1 right-0 w-9 h-9 rounded-full border-2 border-white/80 bg-black/40 text-white flex items-center justify-center hover:bg-black/70 transition-colors cursor-pointer z-20"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Top overlapping green check badge */}
        <div className="w-16 h-16 rounded-full bg-emerald-600 border-4 border-emerald-500/40 shadow-xl flex items-center justify-center mx-auto -mb-8 relative z-20">
          <Check className="w-9 h-9 text-white stroke-[3]" />
        </div>

        {/* Poster Card */}
        <div className="rounded-3xl overflow-hidden shadow-2xl relative" style={{ backgroundColor: theme.base }}>
          {/* Themed dark top band with its pattern */}
          <div className="h-36 relative overflow-hidden" style={{ background: `linear-gradient(to bottom, ${theme.topFrom}, ${theme.topTo})` }}>
            <div className="absolute inset-0 opacity-80 pointer-events-none">
              {[[6, 12, 45], [16, 28, -12], [78, 16, -45], [92, 40, 12], [26, 48, 45], [64, 24, 0], [44, 10, 30], [84, 56, -30]].map(([left, top, rot], i) => (
                <span
                  key={i}
                  className={`absolute ${theme.pattern === 'dots' || theme.pattern === 'stars' ? 'w-2 h-2 rounded-full' : theme.pattern === 'waves' ? 'w-6 h-1 rounded-full' : theme.pattern === 'rays' ? 'w-1 h-8 rounded-full' : 'w-3 h-1.5 rounded-xs'}`}
                  style={{ left: `${left}%`, top: `${top}%`, transform: `rotate(${rot}deg)`, backgroundColor: theme.accents[i % theme.accents.length] }}
                />
              ))}
            </div>
          </div>

          {/* Inner White Card */}
          <div className="-mt-24 mx-3.5 mb-3.5 bg-white rounded-2xl p-4 sm:p-5 shadow-md relative z-10 text-neutral-900">
            {/* Product Image */}
            <div className="w-full h-44 flex items-center justify-center mb-3 bg-neutral-50 rounded-xl overflow-hidden p-2">
              {data.productImage ? (
                <img
                  src={data.productImage}
                  alt={data.productName}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-neutral-200" />
              )}
            </div>

            {/* Laurel-styled Rank Headline */}
            <div className="flex items-center justify-center gap-2 mb-2.5 text-center">
              <span className="font-serif text-lg leading-none select-none" style={{ color: theme.laurel }}>(</span>
              <span className="text-sm font-black tracking-tight" style={{ color: theme.headline }}>
                {grabHeadline}
              </span>
              <span className="font-serif text-lg leading-none select-none" style={{ color: theme.laurel }}>)</span>
            </div>

            {/* Product Title & Variant */}
            <h3 className="text-sm font-bold text-neutral-900 leading-snug line-clamp-2">
              {data.productName}
            </h3>
            {data.variantText && (
              <p className="text-xs text-neutral-500 mt-0.5 truncate">{data.variantText}</p>
            )}

            {/* Dashed Divider */}
            <div className="my-3.5 border-t border-dashed border-neutral-200" />

            {/* Footer: Marketplaza Logo + Catch Tag + QR Code */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={marketplazaLogo}
                  alt="Marketplaza"
                  className="w-10 h-10 object-contain shrink-0 rounded-lg"
                />
                <div className="min-w-0">
                  <span className="block text-[10px] font-black tracking-wider uppercase" style={{ color: theme.brand }}>
                    Marketplaza
                  </span>
                  <span className="block text-[10px] font-bold text-neutral-600 leading-tight uppercase">
                    {theme.tagline[0]}
                  </span>
                  <span className="block text-[10px] font-bold text-neutral-600 leading-tight uppercase">
                    {theme.tagline[1]}
                  </span>
                </div>
              </div>

              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Scan to visit app.marketplaza.ng"
                  className="w-16 h-16 shrink-0 rounded border border-neutral-100"
                />
              )}
            </div>
          </div>
        </div>

        {/* Bottom Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleSavePoster}
            className="py-2.5 px-3 rounded-xl bg-white hover:bg-neutral-100 text-neutral-900 text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save Poster</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleSharePoster}
            className="py-2.5 px-3 rounded-xl bg-[#181920] hover:bg-black text-[#F2CE7E] text-xs font-bold flex items-center justify-center gap-1.5 shadow-md border border-white/10 cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Image</span>
          </button>
        </div>
      </div>
    </div>
  );
};
