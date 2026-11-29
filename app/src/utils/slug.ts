/**
 * SEO-Optimized Canonical Slugs & Discoverability Utilities
 * Converts product titles into search-engine optimized, clean, keyword-rich URLs.
 */

export function slugify(text: string): string {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')             // Replace spaces with -
    .replace(/&/g, '-and-')           // Replace & with 'and'
    .replace(/[^\w\-]+/g, '')         // Remove all non-word chars except hyphens
    .replace(/\-\-+/g, '-')           // Replace multiple hyphens with single hyphen
    .replace(/^-+/, '')               // Trim hyphens from start
    .replace(/-+$/, '');              // Trim hyphens from end
}

/**
 * Returns the canonical SEO URL slug for a product.
 * Examples:
 * - With custom backend slug: "wireless-bluetooth-earbuds-5-3-general-market-62e455eecb1d7a5b"
 * - From product title: "premium-rice-50kg-bag--p1"
 */
export function getProductSlug(product: { id: string; name: string; slug?: string }): string {
  if (product.slug && product.slug.trim()) {
    return product.slug.trim();
  }
  const nameSlug = slugify(product.name) || 'product';
  return `${nameSlug}--${product.id}`;
}

/**
 * Flexible matcher that matches a URL route parameter (slug, canonical slug, or ID)
 * against a list of products.
 */
export function matchProductBySlugOrId<T extends { id: string; name: string; slug?: string }>(
  products: T[],
  param: string
): T | undefined {
  if (!param) return undefined;
  const decoded = decodeURIComponent(param).trim().toLowerCase();

  // 1. Direct match on product.id (case-insensitive)
  let found = products.find(p => p.id.toLowerCase() === decoded);
  if (found) return found;

  // 2. Direct match on product.slug
  found = products.find(p => p.slug && p.slug.toLowerCase() === decoded);
  if (found) return found;

  // 3. Match on canonical generated slug
  found = products.find(p => getProductSlug(p).toLowerCase() === decoded);
  if (found) return found;

  // 4. Match on simple name slug
  found = products.find(p => slugify(p.name) === decoded);
  if (found) return found;

  // 5. Try extracting trailing ID if separated by '--' or '-'
  const doubleDashIdx = decoded.lastIndexOf('--');
  if (doubleDashIdx !== -1) {
    const trailingId = decoded.substring(doubleDashIdx + 2);
    found = products.find(p => p.id.toLowerCase() === trailingId);
    if (found) return found;
  }

  const singleDashIdx = decoded.lastIndexOf('-');
  if (singleDashIdx !== -1) {
    const trailingId = decoded.substring(singleDashIdx + 1);
    found = products.find(p => p.id.toLowerCase() === trailingId);
    if (found) return found;
  }

  return undefined;
}
