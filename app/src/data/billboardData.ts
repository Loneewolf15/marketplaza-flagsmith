import { BillboardCampaign, BillboardPricingConfig } from '../types';
import balogunBannerImg from '../assets/images/balogun_market_banner_1786619834527.jpg';
import alabaBannerImg from '../assets/images/alaba_market_banner_1786619905862.jpg';
import ariariaBannerImg from '../assets/images/ariaria_market_banner_1786619920322.jpg';

export const DEFAULT_BILLBOARD_CONFIG: BillboardPricingConfig = {
  sevenDays: 50000,
  fourteenDays: 90000,
  thirtyDays: 150000,
  maxActiveAds: 10,
  rotationIntervalSeconds: 5
};

export const INITIAL_BILLBOARD_CAMPAIGNS: BillboardCampaign[] = [
  {
    id: 'bb-camp-001',
    type: 'product',
    userId: 'u2',
    userName: 'Amina Textiles & Co.',
    userEmail: 'amina@baloguntextiles.ng',
    status: 'active',
    createdAt: 'Aug 10, 2026',
    durationDays: 14,
    price: 90000,
    productId: 'p1',
    productName: 'Authentic Handmade Ankara Fabric Wax Print',
    productPrice: 18500,
    productImage: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80',
    productCategory: 'Fashion',
    productMarketName: 'Balogun Market, Lagos',
    productSellerName: 'Amina Textiles & Co.',
    orderIndex: 0,
    startDate: 'Aug 10, 2026',
    endDate: 'Aug 24, 2026',
    analytics: {
      impressions: 1240,
      clicks: 142,
      spend: 90000
    }
  },
  {
    id: 'bb-camp-002',
    type: 'brand',
    userId: 'u3',
    userName: 'Aba Artisan Guild',
    userEmail: 'guild@ariaria-leather.org',
    status: 'active',
    createdAt: 'Aug 12, 2026',
    durationDays: 30,
    price: 150000,
    brandName: 'Heritage Leatherworks Aba',
    headline: 'Handcrafted Premium Leather Bags & Shoes',
    tagline: 'Direct from Ariaria International Market to your doorstep with escrow guarantee.',
    creativeUrl: ariariaBannerImg,
    destinationUrl: 'https://marketplaza.ng/brand/heritage-aba',
    callToAction: 'Explore Collection',
    orderIndex: 1,
    startDate: 'Aug 12, 2026',
    endDate: 'Sep 11, 2026',
    analytics: {
      impressions: 980,
      clicks: 95,
      spend: 150000
    }
  },
  {
    id: 'bb-camp-003',
    type: 'product',
    userId: 'u4',
    userName: 'Lagos Streetwear Lab',
    userEmail: 'streetwear@lagoslab.io',
    status: 'active',
    createdAt: 'Aug 14, 2026',
    durationDays: 7,
    price: 50000,
    productId: 'p0',
    productName: 'Vintage Suede High-Top Sneakers',
    productPrice: 32000,
    productImage: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80',
    productCategory: 'Footwear',
    productMarketName: 'Yaba Street Hub, Lagos',
    productSellerName: 'Lagos Streetwear Lab',
    orderIndex: 2,
    startDate: 'Aug 14, 2026',
    endDate: 'Aug 21, 2026',
    analytics: {
      impressions: 740,
      clicks: 88,
      spend: 50000
    }
  },
  {
    id: 'bb-camp-004',
    type: 'brand',
    userId: 'u5',
    userName: 'Alaba Tech Express',
    userEmail: 'wholesale@alabatech.ng',
    status: 'pending_review',
    createdAt: 'Aug 16, 2026',
    durationDays: 14,
    price: 90000,
    brandName: 'Alaba Mega Electronics Hub',
    headline: 'Wholesale Certified Audio & Studio Tech',
    tagline: 'West Africa’s top verified distributor of studio headphones and power banks.',
    creativeUrl: alabaBannerImg,
    destinationUrl: 'https://marketplaza.ng/brand/alaba-tech',
    callToAction: 'View Wholesale Catalog',
    orderIndex: 3,
    analytics: {
      impressions: 0,
      clicks: 0,
      spend: 90000
    }
  }
];
