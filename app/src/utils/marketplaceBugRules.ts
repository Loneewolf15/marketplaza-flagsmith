export function hasCurrentOnlinePresence(user: { isOnline?: unknown } | null | undefined): boolean {
  return user?.isOnline === true;
}

export function hasSellerAccess(user: {
  role?: unknown;
  sellerRole?: unknown;
  seller_role?: unknown;
  isSeller?: unknown;
  is_seller?: unknown;
  has_shop?: unknown;
  shop_id?: unknown;
} | null | undefined, authenticated: boolean): boolean {
  if (!authenticated || !user) return false;
  const role = String(user.role || '').toLowerCase();
  const sellerRole = String(user.sellerRole || user.seller_role || '').toLowerCase();
  return role === 'seller' || sellerRole === 'regular' || sellerRole === 'premium' || Boolean(user.has_shop || user.shop_id);
}

export function isGatewayPaymentConfirmed(response: {
  status?: unknown;
  data?: { verified?: unknown; status?: unknown };
} | null | undefined): boolean {
  return response?.status === true && response.data?.verified === true;
}

export function belongsToSeller(order: { sellerId?: string; sellerSubOrders?: Array<{ sellerId?: string }> }, sellerId: string | undefined): boolean {
  if (!sellerId) return false;
  return order.sellerId === sellerId || Boolean(order.sellerSubOrders?.some(item => item.sellerId === sellerId));
}

export function getEscrowViewerRole(
  order: { sellerId?: string; sellerSubOrders?: Array<{ sellerId?: string }> },
  userId: string | undefined,
  isSeller: boolean,
  sellerSubTab: 'customer_orders' | 'my_purchases'
): 'buyer' | 'seller' {
  return isSeller && sellerSubTab === 'customer_orders' && belongsToSeller(order, userId) ? 'seller' : 'buyer';
}

const categoryAliasMap: Record<string, string> = {
  cat_fashion_01: 'Fashion & Apparel',
  fashion_apparel: 'Fashion & Apparel',
  fashion: 'Fashion & Apparel',
  cat_groceries_01: 'Food & Groceries',
  food_groceries: 'Food & Groceries',
  groceries: 'Food & Groceries',
  electronics: 'Electronics & Gadgets',
  electronics_gadgets: 'Electronics & Gadgets',
  phones_tablets: 'Phones & Tablets',
  auto_parts: 'Automobile & Auto Parts',
  baby_kids: 'Baby, Kids & Toys',
  beauty_personal_care: 'Beauty & Personal Care',
  generators_solar: 'Generators & Solar',
  home_furniture: 'Home & Furniture',
  tools_hardware: 'Tools & Hardware',
  wholesale_deals: 'Wholesale Deals',
};

export function normalizeCategoryLabel(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'Physical Market';
  const key = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return categoryAliasMap[key] || trimmed;
}

const categoryFamilies: Record<string, string[]> = {
  phones: ['phone', 'phones', 'tablet', 'tablets', 'mobile', 'smartphone', 'android', 'iphone'],
  electronics: ['electronic', 'electronics', 'gadget', 'gadgets', 'appliance', 'appliances', 'computer', 'laptop', 'phone', 'tablet', 'tv'],
  food: ['food', 'grocery', 'groceries', 'foodstuff', 'produce', 'perishable', 'beverage'],
  fashion: ['fashion', 'clothing', 'apparel', 'footwear', 'shoe', 'shoes', 'textile', 'fabric'],
};

function normalizeCategory(value: string): string[] {
  return normalizeCategoryLabel(value).toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(token => !['and', 'for', 'the', 'cat'].includes(token) && !/^\d+$/.test(token))
    .map(token => token.endsWith('ies') && token.length > 4
      ? `${token.slice(0, -3)}y`
      : token.endsWith('s') && token.length > 3 ? token.slice(0, -1) : token);
}

export function matchesProductCategory(productCategory: string, selectedCategory: string): boolean {
  if (!selectedCategory || selectedCategory.toLowerCase() === 'all') return true;
  const productTokens = normalizeCategory(productCategory);
  const selectedTokens = normalizeCategory(selectedCategory);
  if (selectedTokens.every(token => productTokens.includes(token)) || productTokens.every(token => selectedTokens.includes(token))) {
    return true;
  }

  const family = Object.values(categoryFamilies).find(tokens =>
    selectedTokens.some(token => tokens.includes(token))
  );
  return Boolean(family && productTokens.some(token => family.includes(token)));
}
