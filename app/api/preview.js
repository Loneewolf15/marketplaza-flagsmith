// Vercel Serverless Function: Dynamic Open Graph & Twitter Card Preview
// Serves crawler-ready HTML with rich media previews for WhatsApp, Facebook, Twitter, Telegram, etc.

import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  try {
    let slug = req.query.slug || req.query.id || req.query.p || '';
    if (!slug && req.url) {
      const match = req.url.match(/\/(?:product|products|p|r\/[^\/]+)\/([^\/\?#]+)/i);
      if (match) {
        slug = match[1];
      }
    }

    if (!slug) {
      return res.redirect(302, 'https://app.marketplaza.ng');
    }

    // Decode URI component safely
    try {
      slug = decodeURIComponent(slug);
    } catch (_) {}

    // Fetch listing from backend API
    let listing = null;
    const apiUrl = `https://xapi.marketplaza.ng/v1/listings/getListing?listing_id=${encodeURIComponent(slug)}`;
    try {
      const response = await fetch(apiUrl, { headers: { 'Accept': 'application/json' } });
      if (response.ok) {
        const json = await response.json();
        if (json?.status && json?.data?.listing) {
          listing = json.data.listing;
        }
      }
    } catch (e) {
      console.error('Preview fetch error:', e);
    }

    // Fallback: If not found and slug has '--' suffix, extract trailing ID
    if (!listing && slug.includes('--')) {
      const trailingId = slug.substring(slug.lastIndexOf('--') + 2);
      try {
        const fallbackUrl = `https://xapi.marketplaza.ng/v1/listings/getListing?listing_id=${encodeURIComponent(trailingId)}`;
        const fallbackRes = await fetch(fallbackUrl, { headers: { 'Accept': 'application/json' } });
        if (fallbackRes.ok) {
          const json = await fallbackRes.json();
          if (json?.status && json?.data?.listing) {
            listing = json.data.listing;
          }
        }
      } catch (e) {}
    }

    if (!listing) {
      // Return fallback shell with generic meta tags
      return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Marketplaza | Africa's Digital Street Economy</title>
  <meta property="og:title" content="Marketplaza">
  <meta property="og:description" content="Africa's Digital Street Economy platform, connecting local street markets with buyers, sellers, and resellers.">
  <meta property="og:image" content="https://marketplaza.ng/assets/images/marketplaza_shield_logo_1784906190524.jpg">
  <meta http-equiv="refresh" content="0;url=https://app.marketplaza.ng">
  <script>window.location.replace('https://app.marketplaza.ng');</script>
</head>
<body>Redirecting to Marketplaza...</body>
</html>`);
    }

    // Extract product fields
    const title = escapeHtml(listing.title || 'Marketplaza Product');
    const priceNum = Number(listing.price || 0);
    const formattedPrice = '₦' + priceNum.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const ogTitle = `${title} — ${formattedPrice}`;
    const rawDesc = listing.description ? listing.description.replace(/<[^>]*>?/gm, '').trim() : `Buy ${title} on Marketplaza with Genesis Shield Escrow buyer protection.`;
    const cleanDesc = escapeHtml(rawDesc.slice(0, 200));

    // Resolve primary image URL
    let imageUrl = 'https://marketplaza.ng/assets/images/marketplaza_shield_logo_1784906190524.jpg';
    const mediaSources = listing.media_urls || listing.images || listing.media;
    if (Array.isArray(mediaSources) && mediaSources.length > 0) {
      const first = mediaSources[0];
      imageUrl = typeof first === 'string' ? first : (first?.media_url || imageUrl);
    } else if (typeof mediaSources === 'string' && mediaSources.trim()) {
      if (mediaSources.startsWith('[')) {
        try {
          const parsed = JSON.parse(mediaSources);
          if (Array.isArray(parsed) && parsed.length > 0) imageUrl = parsed[0];
        } catch (_) {}
      }
      if (imageUrl.includes('shield_logo') || imageUrl.includes('default-product')) {
        const parts = mediaSources.split(',');
        if (parts[0] && parts[0].trim()) imageUrl = parts[0].trim();
      }
    }

    // Ensure image is clean absolute HTTPS pointing to fast CDN-proxied app.marketplaza.ng
    if (imageUrl.startsWith('http://localhost') || imageUrl.startsWith('http://127.0.0.1')) {
      imageUrl = imageUrl.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/marketPlaza\/backendTemplate)?\/?/i, 'https://app.marketplaza.ng/');
    }
    if (imageUrl.includes('xapi.marketplaza.ng/uploads/')) {
      imageUrl = imageUrl.replace(/^https?:\/\/xapi\.marketplaza\.ng\/uploads\//i, 'https://app.marketplaza.ng/uploads/');
    }
    if (imageUrl.includes('xapi.marketplaza.ng/upload/')) {
      imageUrl = imageUrl.replace(/^https?:\/\/xapi\.marketplaza\.ng\/upload\//i, 'https://app.marketplaza.ng/uploads/');
    }
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      const cleanPath = imageUrl.replace(/^\/+/, '');
      imageUrl = `https://app.marketplaza.ng/${cleanPath}`;
    }
    const safeImageUrl = escapeHtml(imageUrl);
    const canonicalSlug = listing.slug || listing.listing_id || slug;
    const canonicalUrl = `https://app.marketplaza.ng/product/${encodeURIComponent(canonicalSlug)}`;

    // Try loading index.html template from dist or root
    let htmlTemplate = '';
    const possiblePaths = [
      path.join(process.cwd(), 'dist', 'index.html'),
      path.join(process.cwd(), 'index.html'),
      path.join(__dirname, '..', 'dist', 'index.html'),
      path.join(__dirname, '..', 'index.html')
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          htmlTemplate = fs.readFileSync(p, 'utf8');
          if (htmlTemplate) break;
        } catch (_) {}
      }
    }

    const metaTags = `
    <title>${ogTitle} | Marketplaza</title>
    <meta name="description" content="${cleanDesc}" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:site_name" content="Marketplaza" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${cleanDesc}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:secure_url" content="${safeImageUrl}" />
    <meta property="og:image:width" content="800" />
    <meta property="og:image:height" content="800" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="product:price:amount" content="${priceNum}" />
    <meta property="product:price:currency" content="NGN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${cleanDesc}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
`;

    if (htmlTemplate && htmlTemplate.includes('</head>')) {
      // Replace existing title and og tags
      let modifiedHtml = htmlTemplate
        .replace(/<title>.*?<\/title>/i, '')
        .replace(/<meta\s+property=["']og:title["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:description["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:image["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:url["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:title["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:description["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:image["'].*?>/gi, '')
        .replace(/<meta\s+name=["']description["'].*?>/gi, '');

      modifiedHtml = modifiedHtml.replace('</head>', `${metaTags}\n  </head>`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=600, stale-while-revalidate=86400');
      return res.status(200).send(modifiedHtml);
    }

    // Standalone fallback HTML with instant client-side redirection
    const standaloneHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${metaTags}
  <meta http-equiv="refresh" content="0;url=${canonicalUrl}">
  <script>window.location.replace('${canonicalUrl}');</script>
</head>
<body style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fafafa; margin: 0; padding: 24px; display: flex; align-items: center; justify-content: center; min-height: 100vh;">
  <div style="max-width: 440px; width: 100%; background: #ffffff; border-radius: 16px; padding: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); text-align: center;">
    <img src="${safeImageUrl}" alt="${title}" style="width: 100%; height: 260px; object-fit: contain; border-radius: 12px; margin-bottom: 16px; background: #f4f4f5;" />
    <h2 style="font-size: 1.15rem; font-weight: 700; color: #18181b; margin: 0 0 8px;">${title}</h2>
    <p style="font-size: 1.25rem; font-weight: 800; color: #ea580c; margin: 0 0 12px;">${formattedPrice}</p>
    <p style="font-size: 0.85rem; color: #71717a; margin: 0 0 18px; line-height: 1.4;">Protected by Marketplaza Escrow Guarantee.</p>
    <a href="${canonicalUrl}" style="display: block; background: #ea580c; color: white; padding: 12px 20px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 0.9rem;">View Product</a>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=600, stale-while-revalidate=86400');
    return res.status(200).send(standaloneHtml);

  } catch (err) {
    console.error('api/preview unexpected error:', err);
    return res.redirect(302, 'https://app.marketplaza.ng');
  }
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
