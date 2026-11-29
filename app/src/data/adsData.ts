import { 
  SponsoredProductCampaign, 
  SponsoredProductPricingConfig,
  OffSiteAdRequest, 
  OffSitePricingConfig 
} from '../types';

export const DEFAULT_SPONSORED_CONFIG: SponsoredProductPricingConfig = {
  defaultCpc: 20,
  minBudget: 2000
};

export const INITIAL_SPONSORED_CAMPAIGNS: SponsoredProductCampaign[] = [
  {
    id: 'sp-camp-001',
    userId: 'u2',
    userName: 'Amina Textiles & Co.',
    userEmail: 'amina@baloguntextiles.ng',
    productId: 'p1',
    productName: 'Authentic Handmade Ankara Fabric Wax Print',
    productPrice: 18500,
    productImage: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80',
    productCategory: 'Fashion',
    productMarketName: 'Balogun Market, Lagos',
    productSellerName: 'Amina Textiles & Co.',
    budget: 10000,
    cpc: 20,
    status: 'active',
    createdAt: 'Aug 11, 2026',
    startDate: 'Aug 11, 2026',
    analytics: {
      impressions: 4850,
      validClicks: 215,
      invalidClicks: 14,
      ctr: 4.43,
      spend: 4300, // 215 * 20
      remainingBudget: 5700,
      salesAttributedCount: 18,
      salesAttributedRevenue: 333000
    }
  },
  {
    id: 'sp-camp-002',
    userId: 'u3',
    userName: 'Aba Artisan Guild',
    userEmail: 'guild@ariaria-leather.org',
    productId: 'p2',
    productName: 'Hand-Carved Wooden Heritage Mask',
    productPrice: 12000,
    productImage: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
    productCategory: 'Arts & Crafts',
    productMarketName: 'Ariaria Market, Aba',
    productSellerName: 'Aba Artisan Guild',
    budget: 8000,
    cpc: 20,
    status: 'active',
    createdAt: 'Aug 12, 2026',
    startDate: 'Aug 12, 2026',
    analytics: {
      impressions: 3200,
      validClicks: 160,
      invalidClicks: 8,
      ctr: 5.0,
      spend: 3200, // 160 * 20
      remainingBudget: 4800,
      salesAttributedCount: 11,
      salesAttributedRevenue: 132000
    }
  },
  {
    id: 'sp-camp-003',
    userId: 'u4',
    userName: 'Organic Glow Organics',
    userEmail: 'glow@marketplaza.ng',
    productId: 'p3',
    productName: 'Organic Whipped Shea Butter Cream',
    productPrice: 6500,
    productImage: 'https://images.unsplash.com/photo-1608248597359-bb43644f6bf8?auto=format&fit=crop&w=800&q=80',
    productCategory: 'Beauty & Skincare',
    productMarketName: 'Kurmi Market, Kano',
    productSellerName: 'Organic Glow Organics',
    budget: 5000,
    cpc: 20,
    status: 'active',
    createdAt: 'Aug 14, 2026',
    startDate: 'Aug 14, 2026',
    analytics: {
      impressions: 1950,
      validClicks: 90,
      invalidClicks: 5,
      ctr: 4.61,
      spend: 1800,
      remainingBudget: 3200,
      salesAttributedCount: 7,
      salesAttributedRevenue: 45500
    }
  }
];

export const DEFAULT_OFFSITE_CONFIG: OffSitePricingConfig = {
  productPostPrice: 50000,
  contentFeaturePrice: 100000
};

export const INITIAL_OFFSITE_REQUESTS: OffSiteAdRequest[] = [
  {
    id: 'off-req-001',
    userId: 'u2',
    userName: 'Amina Textiles & Co.',
    userEmail: 'amina@baloguntextiles.ng',
    type: 'product_post',
    packageName: 'Product Post Campaign',
    price: 50000,
    productId: 'p1',
    productName: 'Authentic Handmade Ankara Fabric Wax Print',
    businessName: 'Amina Textiles & Co.',
    description: 'Promote our high-density wax print collection across Marketplaza Instagram & TikTok pages targeting fashion designers in Lagos and Abuja.',
    preferredChannels: ['Instagram', 'TikTok'],
    contactPhone: '+234 803 123 4567',
    contactEmail: 'amina@baloguntextiles.ng',
    supportingMediaUrls: ['https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80'],
    additionalInstructions: 'Highlight that we ship nationwide via Marketplaza PSS delivery agents in 24 hours.',
    status: 'processing',
    createdAt: 'Aug 13, 2026',
    approvedAt: 'Aug 14, 2026',
    adminNotes: 'Assigned to Content Team. Reel video asset scheduled for filming on Monday at Balogun Market.'
  },
  {
    id: 'off-req-002',
    userId: 'u3',
    userName: 'Aba Artisan Guild',
    userEmail: 'guild@ariaria-leather.org',
    type: 'content_feature',
    packageName: 'Video Shout-out Feature',
    price: 100000,
    businessName: 'Heritage Leatherworks Aba',
    description: 'Feature shout-out for our genuine handmade leather footwear and travel bags in Marketplaza marketing videos.',
    preferredChannels: ['Instagram', 'TikTok', 'WhatsApp', 'Facebook'],
    supportingMediaUrls: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'],
    additionalInstructions: 'Highlight handcrafted quality and nationwide dispatch.',
    status: 'submitted',
    createdAt: 'Aug 16, 2026'
  }
];
