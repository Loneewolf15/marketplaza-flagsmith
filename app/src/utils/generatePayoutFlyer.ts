// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo_1784906190524.jpg';

export interface PayoutFlyerData {
  userName: string;
  userMarketplazaId?: string;
  amount: number;
  currencySymbol: string;
  dateStr?: string;
  referralLink?: string;
}

/**
 * Generates a high-definition 1080x1080 Marketplaza branded payday payout flyer
 * Clean, premium, minimalist Orange (#FF6B00) and White branding. No gradients, no scattered text.
 */
export async function generatePayoutFlyer(data: PayoutFlyerData): Promise<string> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const width = 1080;
    const height = 1080;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve('');
      return;
    }

    // Helper: format amount
    const formattedAmount = `${data.currencySymbol}${(data.amount ?? 0).toLocaleString(undefined, {
      minimumFractionDigits: data.currencySymbol === '₦' ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;

    const dateDisplay = data.dateStr || `${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    const partnerId = data.userMarketplazaId || 'MP-88210-NG';
    const partnerName = data.userName || 'Marketplaza Partner';
    const refLink = data.referralLink || `marketplaza.ng/ref/${partnerId}`;

    // 1. Crisp Clean Background (Solid White with Subtle Warm Tone)
    ctx.fillStyle = '#F8F9FA';
    ctx.fillRect(0, 0, width, height);

    // 2. Main Premium Card Frame (White Card with Sharp Shadow & Clean Outline)
    const cardX = 60;
    const cardY = 60;
    const cardW = width - 120;
    const cardH = height - 120;
    const cardRadius = 36;

    // Outer card shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 15;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.fill();
    ctx.restore();

    // Card border
    ctx.save();
    ctx.strokeStyle = '#EAEBED';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.stroke();
    ctx.restore();

    // 3. Top Orange Brand Header Block
    const headerH = 170;
    ctx.save();
    // Clip to card top rounded corners
    drawRoundedRect(ctx, cardX, cardY, cardW, headerH, cardRadius);
    // Draw top rectangle with clipped corners
    ctx.beginPath();
    ctx.moveTo(cardX + cardRadius, cardY);
    ctx.lineTo(cardX + cardW - cardRadius, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + cardRadius);
    ctx.lineTo(cardX + cardW, cardY + headerH);
    ctx.lineTo(cardX, cardY + headerH);
    ctx.lineTo(cardX, cardY + cardRadius);
    ctx.quadraticCurveTo(cardX, cardY, cardX + cardRadius, cardY);
    ctx.closePath();
    ctx.fillStyle = '#FF6B00';
    ctx.fill();
    ctx.restore();

    // 4. Load & Render Logo and Brand Elements
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';

    const renderContents = () => {
      // --- HUGE WATERMARK IN BACKGROUND ---
      const wmSize = 480;
      const wmX = width / 2 - wmSize / 2;
      const wmY = cardY + headerH + (cardH - headerH) / 2 - wmSize / 2 - 20;

      ctx.save();
      ctx.globalAlpha = 0.055; // Crisp subtle watermark

      if (logoImg.complete && logoImg.naturalWidth > 0) {
        drawRoundedRect(ctx, wmX, wmY, wmSize, wmSize, 120);
        ctx.clip();
        ctx.drawImage(logoImg, wmX, wmY, wmSize, wmSize);
      } else {
        // Fallback Monogram Watermark
        ctx.fillStyle = '#FF6B00';
        drawRoundedRect(ctx, wmX, wmY, wmSize, wmSize, 120);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 240px "Plus Jakarta Sans", "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M', width / 2, wmY + wmSize / 2);
      }
      ctx.restore();

      // --- HEADER CONTENT (Orange Background, White Text) ---
      const logoSize = 76;
      const logoX = cardX + 44;
      const logoY = cardY + (headerH - logoSize) / 2;

      // Draw White Rounded Logo Badge
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 18);
      ctx.fill();

      if (logoImg.complete && logoImg.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, logoX + 4, logoY + 4, logoSize - 8, logoSize - 8, 14);
        ctx.clip();
        ctx.drawImage(logoImg, logoX + 4, logoY + 4, logoSize - 8, logoSize - 8);
        ctx.restore();
      } else {
        // Fallback Monogram
        ctx.fillStyle = '#FF6B00';
        ctx.font = '900 40px "Plus Jakarta Sans", "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M', logoX + logoSize / 2, logoY + logoSize / 2);
      }
      ctx.restore();

      // Brand Title
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '900 34px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('MARKETPLAZA', logoX + logoSize + 20, logoY + 10);

      // Subtitle in Header
      ctx.font = '700 15px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillText('OFFICIAL PAYOUT RECEIPT', logoX + logoSize + 20, logoY + 48);
      ctx.restore();

      // Right Header Badge (White Pill on Orange Header)
      ctx.save();
      const badgeText = '21ST PAYDAY';
      ctx.font = '900 14px sans-serif';
      const badgeMetrics = ctx.measureText(badgeText);
      const badgeW = badgeMetrics.width + 34;
      const badgeH = 38;
      const badgeX = cardX + cardW - badgeW - 44;
      const badgeY = cardY + (headerH - badgeH) / 2;

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 19);
      ctx.fill();

      ctx.fillStyle = '#FF6B00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2);
      ctx.restore();

      // --- HERO AMOUNT SECTION (Clean White Background, Solid Black & Orange Accents) ---
      const heroCenterY = cardY + headerH + 130;

      // Status Pill
      ctx.save();
      const verifiedText = 'SETTLEMENT COMPLETED';
      ctx.font = '800 15px sans-serif';
      const vMetrics = ctx.measureText(verifiedText);
      const vPillW = vMetrics.width + 32;
      const vPillH = 36;
      const vPillX = width / 2 - vPillW / 2;
      const vPillY = cardY + headerH + 34;

      ctx.fillStyle = '#F0FDF4';
      drawRoundedRect(ctx, vPillX, vPillY, vPillW, vPillH, 18);
      ctx.fill();
      ctx.strokeStyle = '#BBF7D0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#15803D';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(verifiedText, width / 2, vPillY + vPillH / 2);
      ctx.restore();

      // Label: "TOTAL AMOUNT PAID"
      ctx.save();
      ctx.font = '700 16px sans-serif';
      ctx.fillStyle = '#6B7280';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TOTAL AMOUNT PAID', width / 2, heroCenterY - 30);

      // Huge Amount
      ctx.font = '900 82px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillStyle = '#111827';
      ctx.fillText(formattedAmount, width / 2, heroCenterY + 36);

      // Sub-label
      ctx.font = '600 16px sans-serif';
      ctx.fillStyle = '#9CA3AF';
      ctx.fillText('Paid out on Monthly Payday Settlement', width / 2, heroCenterY + 95);
      ctx.restore();

      // --- ESSENTIAL DETAILS TABLE (Solid Soft Box) ---
      const tableY = cardY + headerH + 280;
      const tableW = cardW - 88;
      const tableH = 175;
      const tableX = cardX + 44;

      ctx.save();
      ctx.fillStyle = '#F9FAFB';
      drawRoundedRect(ctx, tableX, tableY, tableW, tableH, 20);
      ctx.fill();
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Table 2-Column Details
      const col1 = tableX + 32;
      const col2 = tableX + tableW / 2 + 16;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      // Row 1: Partner & Date
      ctx.font = '700 14px sans-serif';
      ctx.fillStyle = '#6B7280';
      ctx.fillText('BENEFICIARY', col1, tableY + 24);
      ctx.fillText('PAYOUT DATE', col2, tableY + 24);

      ctx.font = '800 22px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillStyle = '#111827';
      ctx.fillText(truncateText(ctx, partnerName, tableW / 2 - 40), col1, tableY + 48);
      ctx.fillText(dateDisplay, col2, tableY + 48);

      // Row 2: Partner ID & Type
      ctx.font = '700 14px sans-serif';
      ctx.fillStyle = '#6B7280';
      ctx.fillText('PARTNER ID', col1, tableY + 96);
      ctx.fillText('EARNINGS TYPE', col2, tableY + 96);

      ctx.font = '800 20px monospace';
      ctx.fillStyle = '#FF6B00';
      ctx.fillText(partnerId, col1, tableY + 120);

      ctx.font = '800 20px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillStyle = '#111827';
      ctx.fillText('Monthly Commission', col2, tableY + 120);

      ctx.restore();

      // --- BOTTOM ORANGE ACTION BAR (JOIN & EARN) ---
      const barY = cardY + cardH - 126;
      const barW = cardW - 88;
      const barH = 82;
      const barX = cardX + 44;

      ctx.save();
      ctx.fillStyle = '#FF6B00';
      drawRoundedRect(ctx, barX, barY, barW, barH, 20);
      ctx.fill();

      // Left Text
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '900 19px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Earn on Marketplaza:', barX + 28, barY + barH / 2 - 12);

      ctx.font = '700 16px monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`https://${refLink}`, barX + 28, barY + barH / 2 + 14);

      // Right Pill: JOIN NOW
      const btnText = 'JOIN NOW';
      ctx.font = '900 14px sans-serif';
      const btnMetrics = ctx.measureText(btnText);
      const btnW = btnMetrics.width + 30;
      const btnH = 42;
      const btnX = barX + barW - btnW - 20;
      const btnY = barY + (barH - btnH) / 2;

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 14);
      ctx.fill();

      ctx.fillStyle = '#FF6B00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btnText, btnX + btnW / 2, btnY + btnH / 2);

      ctx.restore();

      resolve(canvas.toDataURL('image/png'));
    };

    logoImg.onload = () => {
      renderContents();
    };

    logoImg.onerror = () => {
      renderContents();
    };

    logoImg.src = shieldLogoImg;

    // Timeout safety
    setTimeout(() => {
      if (!logoImg.complete) {
        renderContents();
      }
    }, 250);
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(truncated + '...').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + '...';
}

/**
 * Converts a data URL to a File object for native Web Share API
 */
export function dataUrlToFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
}
