import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Copy, Check, Download, Share2, Play, Sparkles, 
  ShieldCheck, ExternalLink, Image as ImageIcon, Video, ArrowRight
} from 'lucide-react';
import { Product, AuthState, ProductShareRecord, ShareDestination } from '../types';
import { GenesisShieldBadge } from './GenesisShieldBadge';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo_1784906190524.jpg';
import { formatPrice } from '../utils/currency';
import { recordProductInteraction } from '../utils/personalization';
import { copyToClipboard } from '../utils/clipboard';
import { getProductSlug } from '../utils/slug';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';

interface ShareBottomSheetProps {
  product: Product | null;
  onClose: () => void;
  currentUser?: AuthState['user'] | null;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  onShowToast: (msg: string) => void;
  onRecordShare?: (record: ProductShareRecord) => void;
}

export const ShareBottomSheet: React.FC<ShareBottomSheetProps> = ({
  product,
  onClose,
  currentUser,
  currencySymbol,
  theme = 'light',
  onShowToast,
  onRecordShare
}) => {
  const [copied, setCopied] = useState(false);
  const [isGeneratingMedia, setIsGeneratingMedia] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const isDark = theme === 'dark';

  // -----------------------------------------------------------------
  // 1. STRICT RESELLER ATTRIBUTION EVALUATION
  // -----------------------------------------------------------------
  // Condition 1: Seller enabled Resell & Earn for THIS specific product
  const isResellEnabledBySeller = Boolean(product?.allowResellers);

  // Condition 2: Person sharing is an activated reseller (and not guest)
  const isActivatedReseller = Boolean(currentUser && currentUser.isReseller && !currentUser.isGuest);

  // Both conditions must be met for reseller attribution
  const isAttributedResellerShare = isResellEnabledBySeller && isActivatedReseller;

  const resellerUserId = currentUser?.marketplazaId || currentUser?.id || 'reseller-usr';
  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://app.marketplaza.ng';
  // Standardize on marketplaza.ng across all sharing channels, never marketplaza.app
  const currentOrigin = rawOrigin
    .replace(/marketplaza\.app/gi, 'marketplaza.ng')
    .replace(/localhost:\d+/i, 'app.marketplaza.ng');

  // Generate appropriate link format dynamically using current domain
  const shareUrl = product
    ? (isAttributedResellerShare
        ? `${currentOrigin}/r/${encodeURIComponent(resellerUserId)}/${getProductSlug(product)}`
        : `${currentOrigin}/product/${getProductSlug(product)}`)
    : currentOrigin;

  const commissionPercent = product?.resellerCommission ?? 10;
  const estimatedCommission = product ? product.price * (commissionPercent / 100) : 0;

  const hasVideo = Boolean(product?.video || product?.videoUrl);
  const primaryVideoUrl = product?.video || product?.videoUrl;

  const shareHeadline = product
    ? `Check out ${product.name} on Marketplaza!\nPrice: ${currencySymbol}${(product.price ?? 0).toLocaleString()}\nSeller: ${product.sellerName}\nBuyer Protection & Fast Delivery`
    : '';

  const shareCaptionText = product
    ? `${shareHeadline}\n\nBuy here: ${shareUrl}`
    : '';

  // Reliable image cascade for thumbnail preview
  const primaryThumb = product?.image || (product?.images && product.images[0]) || '';
  const initialThumbSrc = resolveProductImageUrl(primaryThumb) || (product ? getProductFallbackImage(product.category, product.name) : shieldLogoImg);
  const [thumbSrc, setThumbSrc] = useState<string>(initialThumbSrc);

  useEffect(() => {
    setCopied(false);
    setDownloadSuccess(false);
    if (product) {
      const p = product.image || (product.images && product.images[0]) || '';
      const resolved = resolveProductImageUrl(p);
      setThumbSrc(resolved || getProductFallbackImage(product.category, product.name));
    }
  }, [product]);

  if (!product) return null;

  // -----------------------------------------------------------------
  // 2. TRACKING HELPER
  // -----------------------------------------------------------------
  const trackShareEvent = (destination: ShareDestination) => {
    recordProductInteraction(product, 'share');
    const record: ProductShareRecord = {
      id: `share-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      productId: product.id,
      productName: product.name,
      sellerId: product.sellerId,
      userId: currentUser?.id,
      userName: currentUser?.name,
      isReseller: isActivatedReseller,
      resellerAttributed: isAttributedResellerShare,
      resellerId: isAttributedResellerShare ? resellerUserId : undefined,
      destination,
      shareUrl,
      hasVideo,
      mediaType: hasVideo ? 'video' : 'image_card',
      timestamp: new Date().toISOString()
    };

    onRecordShare?.(record);
  };

  // -----------------------------------------------------------------
  // 3. COPY LINK ACTION
  // -----------------------------------------------------------------
  const handleCopyLink = async () => {
    const success = await copyToClipboard(shareUrl);
    if (success) {
      setCopied(true);
      trackShareEvent('copy_link');
      onShowToast(
        isAttributedResellerShare 
          ? 'Reseller link copied with your commission attribution!' 
          : 'Product link copied to clipboard!'
      );
      setTimeout(() => setCopied(false), 2500);
    } else {
      // Fallback feedback if both clipboard API and execCommand were restricted
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      onShowToast(
        isAttributedResellerShare 
          ? 'Reseller link ready to share!' 
          : 'Product link ready to share!'
      );
    }
  };

  // Helper to trigger direct download / file saving when native file sharing isn't available
  const triggerSaveFile = (file: File) => {
    try {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (e) {
      console.error('Failed to save file', e);
    }
  };

  // -----------------------------------------------------------------
  // 4. GENERATE BRANDED ASSET BLOB / FILE HELPER (WHITE HIGH-RES CARD)
  // -----------------------------------------------------------------
  const generateBrandedCardFile = async (): Promise<File | null> => {
    if (!product) return null;
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Set dimensions for high-res Instagram/WhatsApp story & share card (1080 x 1920)
      canvas.width = 1080;
      canvas.height = 1920;

      // Draw pure white background for the branded asset
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 1080, 1920);

      // Subtle top warm gradient accent
      const topAccent = ctx.createLinearGradient(0, 0, 1080, 400);
      topAccent.addColorStop(0, '#FFF7ED');
      topAccent.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = topAccent;
      ctx.fillRect(0, 0, 1080, 400);

      // Outer Card Frame
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(70, 70, 940, 1780, 48);
      ctx.stroke();

      // Preload Marketplaza Shield Logo
      let shieldLoaded = false;
      const shieldImg = new Image();
      await new Promise<void>((resolve) => {
        shieldImg.onload = () => {
          shieldLoaded = true;
          resolve();
        };
        shieldImg.onerror = () => resolve();
        shieldImg.src = shieldLogoImg;
        setTimeout(resolve, 800);
      });

      // Header: Marketplaza Brand Pill
      ctx.fillStyle = '#FFF7ED';
      ctx.beginPath();
      ctx.roundRect(140, 120, 800, 95, 48);
      ctx.fill();
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const headerText = 'MARKETPLAZA VERIFIED LISTING';
      ctx.font = 'bold 36px sans-serif';
      const textWidth = ctx.measureText(headerText).width;
      const shieldSize = 48;
      const headerGap = 16;
      const totalHeaderWidth = (shieldLoaded ? shieldSize + headerGap : 0) + textWidth;
      const headerStartX = (1080 - totalHeaderWidth) / 2;

      if (shieldLoaded) {
        const shieldX = headerStartX;
        const shieldY = 120 + (95 - shieldSize) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(shieldX, shieldY, shieldSize, shieldSize, 12);
        ctx.clip();
        ctx.drawImage(shieldImg, shieldX, shieldY, shieldSize, shieldSize);
        ctx.restore();
      }

      ctx.fillStyle = '#EA580C';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        headerText,
        shieldLoaded ? headerStartX + shieldSize + headerGap : 540 - textWidth / 2,
        182
      );

      // Multi-candidate loading: guarantees the branded card always has a high-quality product visual
      const candidateUrls: string[] = [
        product.image || '',
        ...(Array.isArray(product.images) ? product.images : []),
        resolveProductImageUrl(product.image),
        getProductFallbackImage(product.category, product.name),
        shieldLogoImg
      ].filter((u): u is string => Boolean(u && typeof u === 'string' && u.trim().length > 0));

      const loadSingleImage = async (url: string): Promise<HTMLImageElement | null> => {
        // Fast-path: data URIs and blob URLs load without network or CORS
        if (url.startsWith('data:') || url.startsWith('blob:')) {
          return new Promise<HTMLImageElement | null>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = url;
            setTimeout(() => resolve(null), 2000);
          });
        }

        // Try fetch as blob first (avoids crossOrigin canvas taint issues)
        try {
          const resp = await fetch(url, { mode: 'cors' });
          if (resp.ok) {
            const blob = await resp.blob();
            const blobUrl = URL.createObjectURL(blob);
            const bImg = new Image();
            const loaded = await new Promise<boolean>((resolve) => {
              bImg.onload = () => resolve(true);
              bImg.onerror = () => resolve(false);
              bImg.src = blobUrl;
              setTimeout(() => resolve(false), 2000);
            });
            if (loaded && bImg.naturalWidth > 0 && bImg.naturalHeight > 0) {
              return bImg;
            }
          }
        } catch {}

        // Fallback: direct Image with crossOrigin anonymous
        try {
          const directImg = new Image();
          directImg.crossOrigin = 'anonymous';
          const loaded = await new Promise<boolean>((resolve) => {
            directImg.onload = () => resolve(true);
            directImg.onerror = () => resolve(false);
            directImg.src = url;
            setTimeout(() => resolve(false), 2000);
          });
          if (loaded && directImg.naturalWidth > 0 && directImg.naturalHeight > 0) {
            return directImg;
          }
        } catch {}

        return null;
      };

      let loadedImgElement: HTMLImageElement | null = null;
      for (const candidate of candidateUrls) {
        loadedImgElement = await loadSingleImage(candidate);
        if (loadedImgElement) break;
      }

      // Product image rounded container
      const imgX = 140;
      const imgY = 265;
      const imgW = 800;
      const imgH = 800;
      const radius = 36;

      // Base background container for image
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, radius);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, radius);
      ctx.clip();

      if (loadedImgElement && loadedImgElement.naturalWidth > 0 && loadedImgElement.naturalHeight > 0) {
        // Calculate aspect-ratio preserving dimensions (no stretching or compression)
        const imgAspect = loadedImgElement.naturalWidth / loadedImgElement.naturalHeight;
        const boxAspect = imgW / imgH;
        let drawW = imgW;
        let drawH = imgH;
        let drawX = imgX;
        let drawY = imgY;

        if (imgAspect > boxAspect) {
          // Image is wider than container: match height, center crop width
          drawW = imgH * imgAspect;
          drawX = imgX - (drawW - imgW) / 2;
        } else {
          // Image is taller than container: match width, center crop height
          drawH = imgW / imgAspect;
          drawY = imgY - (drawH - imgH) / 2;
        }

        ctx.drawImage(loadedImgElement, drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(imgX, imgY, imgW, imgH);
        
        if (shieldLoaded) {
          const heroShieldSize = 160;
          const heroShieldX = imgX + (imgW - heroShieldSize) / 2;
          const heroShieldY = imgY + 240;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(heroShieldX, heroShieldY, heroShieldSize, heroShieldSize, 36);
          ctx.clip();
          ctx.drawImage(shieldImg, heroShieldX, heroShieldY, heroShieldSize, heroShieldSize);
          ctx.restore();
        }

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 44px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(product.name, 540, imgY + 480);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 32px sans-serif';
        ctx.fillText('Marketplaza Verified Product', 540, imgY + 540);
      }
      ctx.restore();

      // Border on image container
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, radius);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Price Tag Pill overlaying image bottom-left
      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.roundRect(175, 975, 480, 110, 30);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 52px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${currencySymbol}${(product.price ?? 0).toLocaleString()}`, 215, 1050);

      // Product Name (Dark high-contrast typography on white card)
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 52px sans-serif';
      ctx.textAlign = 'left';
      const maxTitleWidth = 800;
      const titleWords = product.name.split(' ');
      let line1 = '';
      let line2 = '';
      for (const word of titleWords) {
        if (ctx.measureText(line1 + word + ' ').width < maxTitleWidth) {
          line1 += word + ' ';
        } else {
          line2 += word + ' ';
        }
      }
      ctx.fillText(line1.trim(), 140, 1195);
      if (line2) {
        ctx.fillText(line2.trim(), 140, 1260);
      }

      // Seller Info & Escrow Guarantee Box (Clean white/light theme)
      const boxY = line2 ? 1315 : 1245;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(140, boxY, 800, 190, 28);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('Sold by Verified Merchant:', 180, boxY + 68);

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 38px sans-serif';
      ctx.fillText(product.sellerName, 180, boxY + 128);

      // Verified & Protected Safeguard with original Marketplaza shield logo
      const escrowText = 'Buyer Protection';
      ctx.font = 'bold 30px sans-serif';
      const escrowTextWidth = ctx.measureText(escrowText).width;
      const miniShieldSize = 34;
      const miniGap = 10;
      const totalEscrowWidth = (shieldLoaded ? miniShieldSize + miniGap : 0) + escrowTextWidth;
      const escrowStartX = 900 - totalEscrowWidth;

      if (shieldLoaded) {
        const miniShieldY = boxY + 70;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(escrowStartX, miniShieldY, miniShieldSize, miniShieldSize, 8);
        ctx.clip();
        ctx.drawImage(shieldImg, escrowStartX, miniShieldY, miniShieldSize, miniShieldSize);
        ctx.restore();
      }

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        escrowText,
        shieldLoaded ? escrowStartX + miniShieldSize + miniGap : 900 - escrowTextWidth,
        boxY + 98
      );

      // Bottom CTA Banner (Marketplaza Orange Button on White)
      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.roundRect(140, 1600, 800, 135, 36);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap to Buy on Marketplaza →', 540, 1683);

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('marketplaza.ng · Fast Delivery & Buyer Protection', 540, 1795);

      return new Promise<File | null>((resolve) => {
        try {
          canvas.toBlob((blob) => {
            if (blob) {
              const file = new File([blob], `marketplaza-${product.id}-card.png`, { type: 'image/png' });
              resolve(file);
            } else {
              resolve(null);
            }
          }, 'image/png');
        } catch (e) {
          console.error('Canvas toBlob failed', e);
          resolve(null);
        }
      });
    } catch (err) {
      console.error('Error generating branded media card', err);
      return null;
    }
  };

  // -----------------------------------------------------------------
  // 5. UNIFIED DESTINATION HANDLERS (BRANDED CARD + LINK)
  // -----------------------------------------------------------------
  const handleShareToWhatsApp = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('whatsapp');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: shareCaptionText,
          files: [file]
        });
        onShowToast('Branded card and link shared to WhatsApp!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    await copyToClipboard(shareCaptionText);
    const isAndroid = /android/i.test(navigator.userAgent || '');
    if (isAndroid) {
      // Explicitly target personal WhatsApp package on Android
      window.location.href = `intent://send?text=${encodeURIComponent(shareCaptionText)}#Intent;package=com.whatsapp;scheme=whatsapp;end`;
    } else {
      const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareCaptionText)}`;
      window.open(url, '_blank');
    }
    onShowToast('Branded card saved & link copied! Opening WhatsApp...');
  };

  const handleShareToWhatsAppBusiness = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('whatsapp');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: shareCaptionText,
          files: [file]
        });
        onShowToast('Branded card and link shared to WhatsApp Business!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    await copyToClipboard(shareCaptionText);
    const isAndroid = /android/i.test(navigator.userAgent || '');
    if (isAndroid) {
      // Explicitly target WhatsApp Business package on Android
      window.location.href = `intent://send?text=${encodeURIComponent(shareCaptionText)}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`;
    } else {
      const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareCaptionText)}`;
      window.open(url, '_blank');
    }
    onShowToast('Branded card saved & link copied! Opening WhatsApp Business...');
  };

  const handleShareToTelegram = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('telegram');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: shareCaptionText,
          files: [file]
        });
        onShowToast('Branded card and link shared to Telegram!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    await copyToClipboard(shareCaptionText);
    const url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareHeadline)}`;
    window.open(url, '_blank');
    onShowToast('Branded card saved & link copied! Opening Telegram...');
  };

  const handleShareToX = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('x');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} on @Marketplaza_ for ${currencySymbol}${(product.price ?? 0).toLocaleString()}!\n\n${shareUrl}`,
          files: [file]
        });
        onShowToast('Branded card and link shared to X (Twitter)!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    const tweetText = `Check out ${product.name} on @Marketplaza_ for ${currencySymbol}${(product.price ?? 0).toLocaleString()}!\n\n${shareUrl}`;
    await copyToClipboard(tweetText);
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(url, '_blank');
    onShowToast('Branded card saved & link copied! Opening X...');
  };

  const handleShareToFacebook = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('facebook');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: shareCaptionText,
          files: [file]
        });
        onShowToast('Branded card and link shared to Facebook!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    await copyToClipboard(shareCaptionText);
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank');
    onShowToast('Branded card saved & link copied! Opening Facebook...');
  };

  const handleShareToTikTok = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('tiktok');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: `${product.name} (${currencySymbol}${(product.price ?? 0).toLocaleString()}) on Marketplaza! Link: ${shareUrl} #marketplaza #shopping`,
          files: [file]
        });
        onShowToast('Branded card and link shared!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    const tiktokCaption = `${product.name} (${currencySymbol}${(product.price ?? 0).toLocaleString()}) on Marketplaza! Link: ${shareUrl} #marketplaza #shopping #${product.category.toLowerCase().replace(/\s+/g, '')}`;
    await copyToClipboard(tiktokCaption);
    onShowToast('Branded card saved & caption/link copied! Opening TikTok...');
    window.open('https://www.tiktok.com', '_blank');
  };

  const handleShareToInstagram = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('instagram');
    try {
      const file = await generateBrandedCardFile();
      if (file) {
        triggerSaveFile(file);
      }
      if (navigator.canShare && file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: `${product.name} on @Marketplaza_\nPrice: ${currencySymbol}${(product.price ?? 0).toLocaleString()}\nBuy securely: ${shareUrl}`,
          files: [file]
        });
        onShowToast('Branded asset and link shared!');
        setIsGeneratingMedia(false);
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        setIsGeneratingMedia(false);
        return;
      }
    }
    setIsGeneratingMedia(false);
    const igCaption = `${product.name} on @Marketplaza_\nPrice: ${currencySymbol}${(product.price ?? 0).toLocaleString()}\nOrder securely with Buyer Safeguard: ${shareUrl}`;
    await copyToClipboard(igCaption);
    onShowToast('Branded card saved & caption/link copied! Opening Instagram...');
    window.open('https://www.instagram.com', '_blank');
  };

  const handleNativeShare = async () => {
    setIsGeneratingMedia(true);
    trackShareEvent('native_share');
    try {
      const file = await generateBrandedCardFile();
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: product.name,
          text: shareCaptionText,
          files: [file]
        });
        onShowToast('Branded card & link shared successfully!');
      } else {
        if (file) {
          triggerSaveFile(file);
        }
        if (navigator.share) {
          await navigator.share({
            title: product.name,
            text: shareCaptionText
          });
          onShowToast('Branded card saved & link shared successfully!');
        } else {
          await copyToClipboard(shareCaptionText);
          onShowToast('Branded card saved & link copied to clipboard!');
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        handleCopyLink();
      }
    } finally {
      setIsGeneratingMedia(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className={`relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden z-10 border max-h-[92vh] flex flex-col ${
            isDark ? 'bg-neutral-950 text-white border-neutral-800' : 'bg-white text-neutral-900 border-neutral-200'
          }`}
        >
          {/* Top Grabber for mobile */}
          <div className="w-12 h-1.5 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />

          {/* Header */}
          <div className="px-5 py-4 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#FF6B00]/10 flex items-center justify-center text-[#FF6B00]">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h3 className="text-base font-black tracking-tight font-display flex items-center gap-1.5">
                  <span>Share & Earn</span>
                  {isAttributedResellerShare && (
                    <span className="text-[10px] bg-[#FF6B00] text-white px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wide">
                      Reseller Active
                    </span>
                  )}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {isAttributedResellerShare 
                    ? `Earn ${currencySymbol}${Math.round(estimatedCommission).toLocaleString()} (${commissionPercent}%) when anyone buys via your link`
                    : 'Share this verified product with buyer protection'
                  }
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            
            {/* Reseller Active Earnings Banner */}
            {isAttributedResellerShare && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/5 border border-orange-500/20 text-left">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#FF6B00] flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Reseller Commission Active</span>
                    </span>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">
                      You will earn <span className="text-[#FF6B00] font-black">{currencySymbol}{Math.round(estimatedCommission).toLocaleString()}</span> on every successful delivery!
                    </p>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      Your unique reseller attribution tag is embedded in the link.
                    </p>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-black shrink-0 text-center shadow-sm">
                    {commissionPercent}%
                  </div>
                </div>
              </div>
            )}

            {/* Product Preview Card with Branded Story Banner */}
            <div className={`p-3 rounded-2xl border flex items-center gap-3.5 ${
              isDark ? 'bg-neutral-900/70 border-neutral-800' : 'bg-neutral-50 border-neutral-200/80'
            }`}>
              <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200/60 dark:border-neutral-700/60">
                <img 
                  src={thumbSrc} 
                  alt="" 
                  className="w-full h-full object-cover" 
                  onError={() => {
                    const catFallback = getProductFallbackImage(product.category, product.name);
                    if (thumbSrc !== catFallback) {
                      setThumbSrc(catFallback);
                    } else if (thumbSrc !== shieldLogoImg) {
                      setThumbSrc(shieldLogoImg);
                    }
                  }}
                />
                {hasVideo && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Play className="w-5 h-5 text-white fill-white" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 text-left space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-neutral-500 truncate">
                    {product.sellerName}
                  </span>
                  <GenesisShieldBadge sellerId={product.sellerId} sellerName={product.sellerName} isGenesisMember={product.isGenesisMember} size="xs" />
                </div>
                <h4 className="text-xs font-black truncate leading-tight">
                  {product.name}
                </h4>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-sm font-extrabold font-display text-[#FF6B00]">
                    {currencySymbol}{(product.price ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <ShieldCheck className="w-2.5 h-2.5" />
                    <span>Protected</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Copy Link Box */}
            <div className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 ${
              isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-100/70 border-neutral-200'
            }`}>
              <div className="min-w-0 flex-1 text-left px-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">
                  {isAttributedResellerShare ? 'Your Reseller Share Link' : 'Marketplaza Product Link'}
                </span>
                <p className="text-[11px] font-mono font-medium truncate text-neutral-700 dark:text-neutral-300">
                  {shareUrl}
                </p>
              </div>

              <button
                onClick={handleCopyLink}
                className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                  copied 
                    ? 'bg-emerald-600 text-white' 
                    : isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-black hover:bg-neutral-800 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            {/* External Destination Options Grid - Branded asset + link combined */}
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">
                  Share Branded Card & Link To:
                </span>
                {isGeneratingMedia && (
                  <span className="text-[10px] text-[#FF6B00] font-bold flex items-center gap-1">
                    <div className="w-2.5 h-2.5 border-2 border-[#FF6B00] border-t-transparent rounded-full animate-spin" />
                    <span>Preparing share...</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {/* 1. WhatsApp */}
                <button
                  onClick={handleShareToWhatsApp}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md mb-1.5">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">WhatsApp</span>
                </button>

                {/* 2. WhatsApp Business */}
                <button
                  onClick={handleShareToWhatsAppBusiness}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#128C7E] text-white flex items-center justify-center shadow-md mb-1.5 relative">
                    <svg className="w-5 h-5 fill-current opacity-30" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-white font-mono">WA-B</span>
                  </div>
                  <span className="text-[10.5px] font-bold text-center leading-tight">WA Business</span>
                </button>

                {/* 2. TikTok */}
                <button
                  onClick={handleShareToTikTok}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center shadow-md mb-1.5 border border-neutral-700">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">TikTok</span>
                </button>

                {/* 3. Instagram */}
                <button
                  onClick={handleShareToInstagram}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow-md mb-1.5">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">Instagram</span>
                </button>

                {/* 4. X (Twitter) */}
                <button
                  onClick={handleShareToX}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center shadow-md mb-1.5 border border-neutral-800">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">X (Twitter)</span>
                </button>

                {/* 5. Telegram */}
                <button
                  onClick={handleShareToTelegram}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#0088cc] text-white flex items-center justify-center shadow-md mb-1.5">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.197 1.006.128.832.942z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">Telegram</span>
                </button>

                {/* 6. Facebook */}
                <button
                  onClick={handleShareToFacebook}
                  disabled={isGeneratingMedia}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                    isDark ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-150'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-md mb-1.5">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold">Facebook</span>
                </button>
              </div>
            </div>

            {/* Primary Share Action Button (Unified Branded Asset + Link) */}
            <button
              onClick={handleNativeShare}
              disabled={isGeneratingMedia}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#FF6B00] hover:bg-[#e05e00] active:scale-[0.99] text-white font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-orange-500/20 disabled:opacity-50"
            >
              {isGeneratingMedia ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Generating Branded Asset & Opening Share...</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Share Branded Asset & Link</span>
                </>
              )}
            </button>

          </div>

          {/* Footer note */}
          <div className="px-5 py-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-400">
            <span>Marketplaza Buyer Protection Active</span>
            <span className="font-mono">ID: {product.id}</span>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
