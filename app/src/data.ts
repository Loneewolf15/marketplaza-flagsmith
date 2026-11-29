import { Market, Product, UserAccount } from './types';
import { INITIAL_PSS_PRODUCTS } from './data/pssData';
import garriBagImg from './assets/images/bag_of_garri_1786262019582.jpg';
import beansBagImg from './assets/images/bag_of_beans_1786262034615.jpg';
import balogunBannerImg from './assets/images/balogun_market_banner_1786619834527.jpg';
import newBeninBannerImg from './assets/images/new_benin_market_banner_1786619847866.jpg';
import onitshaBannerImg from './assets/images/onitsha_market_banner_1786619862170.jpg';
import kurmiBannerImg from './assets/images/kurmi_market_banner_1786619875456.jpg';
import oilMillBannerImg from './assets/images/oil_mill_banner_1786619891186.jpg';
import alabaBannerImg from './assets/images/alaba_market_banner_1786619905862.jpg';
import ariariaBannerImg from './assets/images/ariaria_market_banner_1786619920322.jpg';
import wuseBannerImg from './assets/images/wuse_market_banner_1786619931601.jpg';

export const MARKETS: Market[] = [
  {
    id: 'm1',
    name: 'Balogun Market',
    location: 'Lagos Island',
    city: 'Lagos',
    state: 'Lagos State',
    image: balogunBannerImg,
    description: 'The ultimate hub for colorful Ankara textiles, high fashion, footwear, and bespoke African tailoring.',
    rating: 4.8,
    sellersCount: 1420,
    marketType: 'physical',
  },
  {
    id: 'm2',
    name: 'New Benin Market',
    location: 'Benin-Sapele Road',
    city: 'Benin City',
    state: 'Edo State',
    image: newBeninBannerImg,
    description: 'A historic market famous for traditional beads, bronze crafts, textiles, organic foods, and cosmetics.',
    rating: 4.7,
    sellersCount: 980,
    marketType: 'physical',
  },
  {
    id: 'm3',
    name: 'Onitsha Main Market',
    location: 'Main Market Road',
    city: 'Onitsha',
    state: 'Anambra State',
    image: onitshaBannerImg,
    description: 'One of the largest markets in West Africa, featuring immense wholesale trading, textiles, electronics, and local craftsmanship.',
    rating: 4.9,
    sellersCount: 1650,
    marketType: 'physical',
  },
  {
    id: 'm4',
    name: 'Kurmi Market',
    location: 'Kano Old City',
    city: 'Kano',
    state: 'Kano State',
    image: kurmiBannerImg,
    description: 'A historic centuries-old market specializing in handcrafted leather goods, dyed fabrics, traditional spices, and pottery.',
    rating: 4.6,
    sellersCount: 1100,
    marketType: 'physical',
  },
  {
    id: 'm5',
    name: 'Oil Mill Market',
    location: 'Rumokwurushi',
    city: 'Port Harcourt',
    state: 'Rivers State',
    image: oilMillBannerImg,
    description: 'A bustling market in Port Harcourt, famous for fashion accessories, local clothing, unique leather products, and food items.',
    rating: 4.7,
    sellersCount: 1250,
    marketType: 'physical',
  },
  {
    id: 'm6',
    name: 'Alaba International Market',
    location: 'Ojo Expressway',
    city: 'Lagos',
    state: 'Lagos State',
    image: alabaBannerImg,
    description: 'The largest electronics, computers, and home appliances hub in West Africa. Renowned for genuine tech, wholesale deals, and accessories.',
    rating: 4.8,
    sellersCount: 3200,
    marketType: 'physical',
  },
  {
    id: 'm8',
    name: 'Ariaria International Market',
    location: 'Aba Expressway',
    city: 'Aba',
    state: 'Abia State',
    image: ariariaBannerImg,
    description: 'Known worldwide as the "China of Africa", famous for premium handmade leather goods, quality footwear, and manufacturing.',
    rating: 4.7,
    sellersCount: 2500,
    marketType: 'physical',
  },
  {
    id: 'm7',
    name: 'Wuse Market',
    location: 'Wuse Zone 5',
    city: 'Abuja',
    state: 'FCT Abuja',
    image: wuseBannerImg,
    description: 'The premier modern marketplace in Abuja, offering polished fashion collections, cosmetics, electronics, and home decors.',
    rating: 4.9,
    sellersCount: 1500,
    marketType: 'physical',
  },
  {
    id: 'm9',
    name: 'Ikeja Market',
    location: 'Otigba / Computer Village Axis',
    city: 'Ikeja',
    state: 'Lagos State',
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
    description: 'High-energy physical retail & commercial market hub in Ikeja, Lagos, known for gadgets, hardware accessories, and retail fashion.',
    rating: 4.8,
    sellersCount: 2100,
    marketType: 'physical',
  },
  {
    id: 'm10',
    name: 'Ogida Market',
    location: 'Siluko Road, Ogida',
    city: 'Benin City',
    state: 'Edo State',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    description: 'Renowned physical market in Benin City famous for wholesale farm harvests, grains, plantains, palm oil, and fresh food staples.',
    rating: 4.7,
    sellersCount: 890,
    marketType: 'physical',
  },
  {
    id: 'vm1',
    name: 'Pan-Nigeria Online Wholesale Store',
    location: 'Verified Digital Axis',
    city: 'Lagos',
    state: 'Lagos State',
    image: 'https://images.unsplash.com/photo-1555421689-491a97ff2040?auto=format&fit=crop&w=1200&q=80',
    description: 'Direct 24/7 online store network connecting certified wholesale vendors across Nigeria with video verification, live pricing, and courier dispatch.',
    rating: 4.9,
    sellersCount: 850,
    marketType: 'virtual',
  },
  {
    id: 'vm2',
    name: 'Silicon West Online Gadget Store',
    location: 'Tech Corridor Online',
    city: 'Lagos',
    state: 'Lagos State',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    description: 'West Africa verified online store for smartphones, laptops, accessories, gaming consoles, and verified device repairs.',
    rating: 4.8,
    sellersCount: 620,
    marketType: 'virtual',
  },
  {
    id: 'vm3',
    name: 'AgroDirect Online Farm Produce Store',
    location: 'Northern Agricultural Axis',
    city: 'Kano',
    state: 'Kano State',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=80',
    description: 'Direct farm-to-doorstep online vendor store connecting bulk grain farmers, tubers, oil millers, and produce distributors directly to buyers.',
    rating: 4.7,
    sellersCount: 590,
    marketType: 'virtual',
  },
  {
    id: 'vm4',
    name: 'AfriCraft Online Artisan Store',
    location: 'Heritage Craft Network',
    city: 'Benin City',
    state: 'Edo State',
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=1200&q=80',
    description: 'Curated online artisan store collective featuring master sculptors, bronze smiths, bespoke beadmakers, and handloom textile artisans.',
    rating: 4.9,
    sellersCount: 410,
    marketType: 'virtual',
  }
];

const RAW_INITIAL_PRODUCTS: Product[] = [
  ...INITIAL_PSS_PRODUCTS,
  // FOOD & GROCERIES
  {
    id: 'p1',
    name: 'Premium Rice (50kg Bag)',
    price: 85000,
    category: 'Groceries',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?auto=format&fit=crop&w=1200&q=80'
    ],
    videoUrl: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Video_of_rice.webm/Video_of_rice.webm.480p.vp9.webm',
    video: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Video_of_rice.webm/Video_of_rice.webm.480p.vp9.webm',
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Arewa Grain Merchants',
    sellerId: 's1',
    unitsSold: 890,
    isVerified: true,
    isPremiumSeller: true,
    isGenesisMember: true,
    condition: 'New',
    sizes: ['50kg Bag', '25kg Half-Bag', '100kg Double-Bag'],
    allowResellers: true,
    resellerCommission: 10,
    description: 'Grade-A 50kg bag of stone-free, well-parboiled long grain rice. Clean, non-sticky texture, sourced directly from top northern mills. Perfect for family celebrations, restaurants, and monthly household stocking.'
  },
  {
    id: 'p2',
    name: 'Brown Beans (25kg)',
    price: 45000,
    category: 'Groceries',
    image: beansBagImg,
    images: [
      beansBagImg,
      'https://images.unsplash.com/photo-1551462147-37885acc36f1?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm4',
    marketName: 'Kurmi Market, Kano',
    sellerName: 'Kano Grain Depot',
    sellerId: 's2',
    unitsSold: 640,
    isVerified: true,
    condition: 'New',
    sizes: ['25kg Bag', '50kg Bag', '10kg Paint Bucket'],
    description: 'Clean, sweet Oloyin brown beans (25kg bag). Well sorted, stone-free, and high in protein. Cooks quickly and tastes rich for Gbegiri, Akara, or Moi-Moi.'
  },
  {
    id: 'p3',
    name: 'Garri (10kg)',
    price: 18000,
    category: 'Groceries',
    image: garriBagImg,
    images: [
      garriBagImg,
      'https://images.unsplash.com/photo-1621996346565-e3def6164286?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Bodija Market, Ibadan',
    sellerName: 'Ijebu Processing Hub',
    sellerId: 's3',
    unitsSold: 1250,
    isVerified: true,
    condition: 'New',
    sizes: ['10kg Bag', '25kg Bag', '50kg Bag'],
    variants: [
      { name: 'Garri Type', values: ['Ijebu White (Crispy & Sour)', 'Yellow Palm Garri (Smooth)'] }
    ],
    description: 'Crispy, sour, and well-fried authentic Ijebu Garri (10kg bag). Extremely clean, dry, and swells very well. Excellent for drinking with cold water and groundnuts or making smooth Eba.'
  },
  {
    id: 'p4',
    name: 'Palm Oil (5 Litres)',
    price: 12000,
    category: 'Groceries',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm3',
    marketName: 'Onitsha Main Market, Anambra',
    sellerName: 'Nnewi Oil Processing Co.',
    sellerId: 's4',
    unitsSold: 510,
    isVerified: true,
    condition: 'New',
    sizes: ['5 Litres Keg', '10 Litres Keg', '25 Litres Gallon'],
    allowResellers: true,
    resellerCommission: 10,
    description: '100% unadulterated red palm oil (5L keg). Cold-pressed from fresh oil palm fruit with rich aroma, natural deep color, and no water additives.'
  },
  {
    id: 'p5',
    name: 'Fresh Tomatoes Basket',
    price: 10000,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Mile 12 Market, Lagos',
    sellerName: 'Jos Farmers Co-Op',
    sellerId: 's5',
    unitsSold: 980,
    isVerified: true,
    condition: 'New',
    sizes: ['Small Basket', 'Medium Basket (Standard)', 'Big Raffia Basket'],
    description: 'Fresh, firm, plump red tomatoes harvested directly from Jos farms. Packed in a medium basket. Perfect for thick stew, Jollof rice, and salads.'
  },
  {
    id: 'p6',
    name: 'Fresh Pepper Basket',
    price: 8000,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1588879460618-924a4968c344?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1588879460618-924a4968c344?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Mile 12 Market, Lagos',
    sellerName: 'Mama Chinedu Fresh Produce',
    sellerId: 's6',
    unitsSold: 1120,
    isVerified: false,
    condition: 'New',
    sizes: ['Small Basket', 'Medium Basket', 'Large Sack'],
    variants: [
      { name: 'Pepper Type', values: ['Red Rodo (Scotch Bonnet)', 'Tatase (Bell Pepper)', 'Shombo (Chili)'] }
    ],
    description: 'Spicy red Rodo (scotch bonnet) and Tatase pepper basket. Freshly plucked, aromatic, and fiery red for rich Nigerian stews and soups.'
  },
  {
    id: 'p7',
    name: 'Fresh Plantain Bunch',
    price: 7000,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm2',
    marketName: 'New Benin Market, Benin City',
    sellerName: 'Edo Agro Suppliers',
    sellerId: 's7',
    unitsSold: 450,
    isVerified: true,
    condition: 'New',
    variants: [
      { name: 'Ripeness', values: ['Ripe (Yellow - Sweet)', 'Unripe (Green - Firm)'] }
    ],
    description: 'Large, heavy bunch of organic plantain from Edo State farms. Sweet when ripe for dodo, or firm green for plantain chips and Bole.'
  },
  {
    id: 'p8',
    name: 'Eggs (30 Pieces)',
    price: 8500,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Sunshine Poultry Farms',
    sellerId: 's8',
    unitsSold: 1850,
    isVerified: true,
    condition: 'New',
    sizes: ['1 Crate (30 Eggs)', '2 Crates (60 Eggs)', '5 Crates (150 Eggs)'],
    description: 'Crate of 30 jumbo-sized fresh farm eggs. Deep golden yolks, thick shells, and packed carefully with protective egg trays.'
  },
  {
    id: 'p9',
    name: 'Frozen Chicken',
    price: 15000,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm5',
    marketName: 'Oil Mill Market, Port Harcourt',
    sellerName: 'ColdChain Poultry Express',
    sellerId: 's9',
    unitsSold: 730,
    isVerified: true,
    condition: 'New',
    sizes: ['Medium (2.0kg)', 'Large (2.5kg)', 'Jumbo (3.2kg)'],
    variants: [
      { name: 'Cut Style', values: ['Whole Dressed Chicken', 'Pre-Cut (8 Pieces)', 'Pre-Cut (12 Pieces)'] }
    ],
    description: 'Full 2.5kg processed frozen hard chicken. Cleaned, dressed, and flash-frozen. Tender, tasty, and ready for grilling or boiling.'
  },
  {
    id: 'p10',
    name: 'Fresh Fish',
    price: 12000,
    category: 'Fresh Food',
    image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm5',
    marketName: 'Oil Mill Market, Port Harcourt',
    sellerName: 'Niger Delta Fishery',
    sellerId: 's10',
    unitsSold: 610,
    isVerified: true,
    condition: 'New',
    variants: [
      { name: 'Fish Variety', values: ['Live Point & Kill Catfish (3kg)', 'Fresh Atlantic Croaker (3kg)', 'Fresh Tilapia (3kg)'] }
    ],
    description: 'Freshly caught Catfish and Croaker (3kg pack). Cleaned, gutted, and chilled. Excellent for pepper soup, point-and-kill barbecue, or frying.'
  },

  // FASHION
  {
    id: 'p11',
    name: "Men's Premium T-Shirt",
    price: 8000,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=80'
    ],
    videoUrl: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d4/Sailor_Ingenuity_-_How_to_Make_a_Face_Mask_from_a_White_T-Shirt.webm/Sailor_Ingenuity_-_How_to_Make_a_Face_Mask_from_a_White_T-Shirt.webm.480p.vp9.webm',
    video: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d4/Sailor_Ingenuity_-_How_to_Make_a_Face_Mask_from_a_White_T-Shirt.webm/Sailor_Ingenuity_-_How_to_Make_a_Face_Mask_from_a_White_T-Shirt.webm.480p.vp9.webm',
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Balogun Urban Wear',
    sellerId: 's11',
    unitsSold: 1420,
    isVerified: true,
    condition: 'New',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['White', 'Black', 'Navy Blue', 'Forest Green'],
    allowResellers: true,
    resellerCommission: 15,
    description: '100% heavy cotton crew neck plain T-Shirt. Breathable, non-fading color, relaxed street fit. Premium stitching that retains shape after multiple washes.'
  },
  {
    id: 'p12',
    name: "Women's Dress",
    price: 15000,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Amina Couture & Ankara',
    sellerId: 's12',
    unitsSold: 830,
    isVerified: true,
    condition: 'New',
    sizes: ['UK 8 (S)', 'UK 10 (M)', 'UK 12 (L)', 'UK 14 (XL)'],
    colors: ['Ankara Floral', 'Royal Blue', 'Sunset Orange'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Elegant modern African print / floral midi dress. Made with soft stretch fabric that flatters all silhouettes. Ideal for dinners, office, or Sunday church.'
  },
  {
    id: 'p13',
    name: 'Jeans Trousers',
    price: 18000,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1582552938357-32b906df40cb?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm8',
    marketName: 'Ariaria International Market, Aba',
    sellerName: 'Ariaria Denim Hub',
    sellerId: 's13',
    unitsSold: 960,
    isVerified: true,
    condition: 'New',
    sizes: ['30', '32', '34', '36', '38'],
    colors: ['Classic Blue', 'Vintage Black', 'Light Wash'],
    description: 'Classic slim-fit stretch denim jeans. Durable metal zipper, reinforced copper rivets, deep pockets, and comfortable waistband.'
  },
  {
    id: 'p14',
    name: 'Sneakers',
    price: 25000,
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Peak Kicks Store',
    sellerId: 's14',
    unitsSold: 1580,
    isVerified: true,
    isPremiumSeller: true,
    isGenesisMember: true,
    condition: 'New',
    sizes: ['40', '41', '42', '43', '44', '45'],
    colors: ['Red & White', 'Black & Grey', 'Triple White'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Unisex high-performance street sneakers. Cushioned sole, breathable mesh upper, lightweight build, and non-slip rubber grip for daily wear.'
  },
  {
    id: 'p15',
    name: 'Handbag',
    price: 12000,
    category: 'Fashion Accessories',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm4',
    marketName: 'Kurmi Market, Kano',
    sellerName: 'Kano Leather Crafters',
    sellerId: 's15',
    unitsSold: 540,
    isVerified: true,
    condition: 'New',
    colors: ['Tan Brown', 'Midnight Black', 'Ruby Red'],
    allowResellers: true,
    resellerCommission: 15,
    description: 'Handcrafted genuine leather tote handbag with gold-tone hardware. Includes detachable shoulder strap, zip closure, and multiple interior compartments.'
  },

  // ELECTRONICS
  {
    id: 'p16',
    name: 'Android Smartphone',
    price: 120000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Computer Village Tech Direct',
    sellerId: 's16',
    unitsSold: 890,
    isVerified: true,
    isPremiumSeller: true,
    condition: 'New',
    colors: ['Phantom Black', 'Glacier Silver', 'Deep Sea Blue'],
    variants: [
      { name: 'Storage', values: ['128GB (6GB RAM)', '256GB (8GB RAM)'] }
    ],
    allowResellers: true,
    resellerCommission: 10,
    description: 'Feature-rich Android Smartphone with 6.6" FHD+ AMOLED 90Hz display, 128GB ROM + 6GB RAM, 50MP AI Dual Camera, and 5000mAh battery with 33W fast charge.'
  },
  {
    id: 'p17',
    name: 'Bluetooth Earbuds',
    price: 15000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Tech Pioneer',
    sellerId: 's17',
    unitsSold: 1250,
    isVerified: true,
    condition: 'New',
    colors: ['Matte Black', 'Pure White'],
    allowResellers: true,
    resellerCommission: 15,
    description: 'True wireless stereo earbuds with active noise cancellation, deep bass drivers, IPX5 sweat resistance, and 28-hour total playtime with charging case.'
  },
  {
    id: 'p18',
    name: 'Phone Charger',
    price: 7000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Chidi Digital Hub',
    sellerId: 's18',
    unitsSold: 2100,
    isVerified: true,
    condition: 'New',
    colors: ['Glossy White', 'Matte Black'],
    variants: [
      { name: 'Cable Connector', values: ['Type-C to Type-C', 'Type-C to Lightning (iPhone)', 'Dual USB-A & Type-C'] }
    ],
    allowResellers: true,
    resellerCommission: 12,
    description: '33W Super Fast Wall Charger with Dual Type-C & USB-A ports. Built-in smart chip prevents overcharging and overheating. Compatible with iPhones and Androids.'
  },
  {
    id: 'p19',
    name: 'Phone Case',
    price: 3000,
    category: 'Electronics Accessories',
    image: 'https://images.unsplash.com/photo-1601593378579-d655f05809ef?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1601593378579-d655f05809ef?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1586105251261-72a756497a11?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Gadget Shield Nigeria',
    sellerId: 's19',
    unitsSold: 1750,
    isVerified: false,
    condition: 'New',
    colors: ['Crystal Clear', 'Smoke Black', 'Deep Navy', 'Lavender Purple'],
    variants: [
      { name: 'Phone Model', values: ['iPhone 15/16 Pro Max', 'iPhone 13/14 Pro', 'Samsung Galaxy S24 Ultra', 'Redmi Note 13'] }
    ],
    description: 'Shockproof anti-scratch clear TPU phone cover with raised camera bump protection and tactile button covers. Crystal clear, non-yellowing design.'
  },
  {
    id: 'p20',
    name: 'Bluetooth Speaker',
    price: 20000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Tech Pioneer',
    sellerId: 's20',
    unitsSold: 780,
    isVerified: true,
    condition: 'New',
    colors: ['Stealth Black', 'Ocean Blue', 'Army Camouflage'],
    allowResellers: true,
    resellerCommission: 10,
    description: 'Portable 20W Waterproof Wireless Bluetooth Speaker with 360-degree surround sound, punchy bass, RGB ambient lights, and up to 12 hours playtime.'
  },

  // HOME & LIVING
  {
    id: 'p21',
    name: 'Cooking Pot Set',
    price: 35000,
    category: 'Home & Kitchen',
    image: 'https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm3',
    marketName: 'Onitsha Main Market, Anambra',
    sellerName: 'Onitsha Kitchenware Mart',
    sellerId: 's21',
    unitsSold: 420,
    isVerified: true,
    condition: 'New',
    colors: ['Silver Stainless', 'Granite Black', 'Rose Gold'],
    variants: [
      { name: 'Set Size', values: ['5-Piece Cookware Set', '7-Piece Deluxe Set', '10-Piece Grand Master Set'] }
    ],
    allowResellers: true,
    resellerCommission: 12,
    description: '5-Piece Non-stick Stainless Steel Cookware Set with heat-resistant tempered glass lids. Heavy induction bottom for even heat distribution.'
  },
  {
    id: 'p22',
    name: 'Gas Cooker',
    price: 70000,
    category: 'Home Appliances',
    image: 'https://images.unsplash.com/photo-1527011046414-4781f1f94f8c?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1527011046414-4781f1f94f8c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1588854337221-4cf9fa96059c?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Abuja Home Appliance Hub',
    sellerId: 's22',
    unitsSold: 310,
    isVerified: true,
    condition: 'New',
    colors: ['Stainless Silver', 'Tempered Black Glass'],
    variants: [
      { name: 'Burner Configuration', values: ['3 Burners + 1 Electric Hotplate', '4 Gas Burners (Standard)'] }
    ],
    description: '4-Burner Tabletop Stainless Steel Gas Cooker with automatic pulse ignition, heavy cast iron pan supports, and flame failure safety.'
  },
  {
    id: 'p23',
    name: 'Plastic Chair Set',
    price: 25000,
    category: 'Furniture',
    image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm8',
    marketName: 'Ariaria International Market, Aba',
    sellerName: 'Aba Plastics & Furniture',
    sellerId: 's23',
    unitsSold: 670,
    isVerified: true,
    condition: 'New',
    colors: ['Pure White', 'Royal Blue', 'Burgundy Wine', 'Forest Green'],
    sizes: ['Set of 4 Chairs', 'Set of 6 Chairs', 'Set of 12 Chairs'],
    description: 'Set of 4 heavy-duty weatherproof armless plastic chairs. High load capacity, ergonomic backrest, and stackable design for home, events, or church usage.'
  },
  {
    id: 'p24',
    name: 'Ceiling Fan',
    price: 40000,
    category: 'Home Appliances',
    image: 'https://images.unsplash.com/photo-1618941709602-92849f611d20?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1618941709602-92849f611d20?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Power & Electricals',
    sellerId: 's24',
    unitsSold: 850,
    isVerified: true,
    condition: 'New',
    colors: ['White', 'Matte Brown', 'Metallic Silver'],
    sizes: ['56 Inch (Standard)', '48 Inch (Compact)'],
    description: '56-inch 3-Blade High-Speed Industrial Ceiling Fan. Pure copper motor, 5-speed regulator included, low noise operation, and energy efficient.'
  },
  {
    id: 'p25',
    name: 'Mattress',
    price: 80000,
    category: 'Furniture',
    image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm2',
    marketName: 'New Benin Market, Benin City',
    sellerName: 'Foam World Nigeria',
    sellerId: 's25',
    unitsSold: 290,
    isVerified: true,
    condition: 'New',
    sizes: ['6x6 ft (8 Inches Thick)', '6x6 ft (10 Inches Deluxe)', '6x4.5 ft (Double Bed)', '6x3.5 ft (Single Bed)'],
    variants: [
      { name: 'Firmness', values: ['Orthopedic Semi-Firm', 'Super Firm Spine-Care', 'Plush Quilted'] }
    ],
    description: 'High-density Orthopedic 6x6 feet double mattress. Breathable quilted fabric, anti-dust mite treatment, and ergonomic back support for restful sleep.'
  },

  // BUILDING & BUSINESS SUPPLIES
  {
    id: 'p26',
    name: 'Cement Bag',
    price: 12000,
    category: 'Building Materials',
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b7?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm3',
    marketName: 'Onitsha Main Market, Anambra',
    sellerName: 'Dangote Building Supplies Depot',
    sellerId: 's26',
    unitsSold: 5400,
    isVerified: true,
    isPremiumSeller: true,
    condition: 'New',
    sizes: ['50kg Single Bag', '100 Bags (Trailer Pallet)', '600 Bags (Full Trailer Load)'],
    variants: [
      { name: 'Brand / Grade', values: ['Dangote 3X 42.5N', 'BUA PowerPlus 42.5R', 'Elephant Supaset 42.5N'] }
    ],
    description: 'Grade 42.5N Portland Cement 50kg bag. Fast setting time, high compressive strength for block moulding, concreting, and plastering.'
  },
  {
    id: 'p27',
    name: 'Paint Bucket',
    price: 25000,
    category: 'Building Materials',
    image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Pinnacle Paints & Coating',
    sellerId: 's27',
    unitsSold: 380,
    isVerified: true,
    condition: 'New',
    colors: ['Off-White', 'Warm Beige', 'Charcoal Grey', 'Sky Blue', 'Light Terracotta'],
    sizes: ['20 Litre Drum', '4 Litre Gallon'],
    variants: [
      { name: 'Finish Type', values: ['Silk Emulsion (Washable)', 'Matt Satin Finish', 'Gloss Enamel (Wood/Metal)'] }
    ],
    description: '20 Litre Premium Silk Emulsion Interior & Exterior Paint. Washable, fungus resistant, low odor, and provides long-lasting vivid wall coverage.'
  },
  {
    id: 'p28',
    name: 'School Backpack',
    price: 10000,
    category: 'Stationery & Kids',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'EduSmart Stationery Hub',
    sellerId: 's28',
    unitsSold: 1100,
    isVerified: true,
    condition: 'New',
    colors: ['Midnight Black', 'Navy & Grey', 'Pastel Pink', 'Teal Green'],
    sizes: ['Medium 15.6" Laptop', 'Large 17.3" High-Capacity'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Ergonomic water-resistant laptop & school backpack with padded shoulder straps, USB charging port, and multiple zipped compartments.'
  },
  {
    id: 'p29',
    name: 'Beauty Cosmetics Set',
    price: 20000,
    category: 'Beauty',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm2',
    marketName: 'New Benin Market, Benin City',
    sellerName: 'Mama Kelechi Cosmetics',
    sellerId: 's29',
    unitsSold: 920,
    isVerified: true,
    condition: 'New',
    variants: [
      { name: 'Shade Tone', values: ['Deep Caramel Tone', 'Rich Ebony / Cocoa', 'Warm Honey / Golden'] }
    ],
    allowResellers: true,
    resellerCommission: 15,
    description: 'Complete All-in-One Makeup & Skincare Gift Set. Includes liquid foundation palette, matte lipsticks, eyeshadow kit, setting spray, and organic shea moisturizer.'
  },
  {
    id: 'p30',
    name: 'Car Engine Oil',
    price: 15000,
    category: 'Auto Parts',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Auto Parts Direct',
    sellerId: 's30',
    unitsSold: 840,
    isVerified: true,
    condition: 'New',
    sizes: ['4 Litres Bottle', '1 Litre Top-Up', 'Case of 4x4L'],
    variants: [
      { name: 'Viscosity Grade', values: ['20W-50 (Standard)', '5W-30 (Full Synthetic)', '5W-20 (Modern Engines)'] }
    ],
    description: '4 Litre 20W-50 Synthetic Motor Engine Oil. Protects against sludge formation, reduces engine wear, improves mileage, and withstands high operating temperatures.'
  },
  {
    id: 'p31',
    name: 'Firman 3.5KVA Soundproof Generator',
    price: 385000,
    category: 'Home Appliances',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Mikano & Power Gen Direct',
    sellerId: 's31',
    unitsSold: 620,
    isVerified: true,
    condition: 'New',
    colors: ['Red & Black', 'Yellow & Black'],
    variants: [
      { name: 'Fuel Starter Type', values: ['Dual Fuel (Petrol + Gas Carburetor)', 'Standard Petrol Key-Start'] }
    ],
    allowResellers: true,
    resellerCommission: 10,
    description: 'Heavy-duty 3.5KVA dual-fuel petrol generator with 100% copper coil, electric key starter, low-noise soundproof casing, and automatic voltage regulator (AVR).'
  },
  {
    id: 'p32',
    name: 'HP Pavilion 15 Core i7 16GB RAM / 512GB SSD Laptop',
    price: 720000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'TechHub Computers',
    sellerId: 's32',
    unitsSold: 940,
    isVerified: true,
    isPremiumSeller: true,
    condition: 'New',
    colors: ['Natural Silver', 'Warm Gold', 'Space Grey'],
    variants: [
      { name: 'Configuration', values: ['16GB RAM / 512GB SSD', '16GB RAM / 1TB SSD', '32GB RAM / 1TB SSD'] }
    ],
    allowResellers: true,
    resellerCommission: 8,
    description: 'High-performance HP Pavilion laptop powered by 12th Gen Intel Core i7, 16GB DDR4 RAM, 512GB NVMe SSD, 15.6" FHD IPS micro-edge anti-glare display, and backlit keyboard.'
  },
  {
    id: 'p33',
    name: 'iPhone 17 Pro Max 256GB Titanium',
    price: 2450000,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'iStore Gadgets Abuja',
    sellerId: 's33',
    unitsSold: 410,
    isVerified: true,
    isPremiumSeller: true,
    condition: 'New',
    colors: ['Natural Titanium', 'Black Titanium', 'White Titanium', 'Desert Titanium'],
    variants: [
      { name: 'Storage Capacity', values: ['256GB', '512GB', '1TB'] }
    ],
    allowResellers: true,
    resellerCommission: 5,
    description: 'Latest flagship iPhone 17 Pro Max 256GB in Natural Titanium finish. Features the groundbreaking A19 Pro chip, Super Retina XDR ProMotion display, periscope telephoto camera, and all-day battery life.'
  },
  {
    id: 'p34',
    name: 'LG 9kg Automatic Front Load Washing Machine',
    price: 460000,
    category: 'Home Appliances',
    image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Home Electronics',
    sellerId: 's34',
    unitsSold: 380,
    isVerified: true,
    condition: 'New',
    colors: ['Silver Metallic', 'Classic White', 'Dark Graphite'],
    sizes: ['9kg Capacity', '10.5kg Large Family', '8kg Standard'],
    allowResellers: true,
    resellerCommission: 10,
    description: 'LG 9kg Inverter Direct Drive Smart Front Load Washing Machine with Steam Allergy Care, energy-saving AI DD technology, quiet motor operation, and quick 14-min wash option.'
  },
  {
    id: 'p35',
    name: 'Mercedes-Benz GLK 350 4MATIC SUV',
    price: 14500000,
    category: 'Auto Parts',
    image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm7',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Abuja Premier Motors',
    sellerId: 's35',
    unitsSold: 45,
    isVerified: true,
    isPremiumSeller: true,
    condition: 'Used - Like New',
    colors: ['Obsidian Black', 'Iridium Silver', 'Polar White'],
    variants: [
      { name: 'Interior Leather', values: ['Ebony Black Nappa Leather', 'Beige Luxury Leather'] }
    ],
    allowResellers: true,
    resellerCommission: 3,
    description: 'Tokunbo Foreign Used 2015 Mercedes-Benz GLK 350 4MATIC SUV. Pristine black leather interior, dual panoramic sunroof, 3.5L V6 engine, reverse backup camera, custom alloy rims, and full customs duty paid.'
  },
  {
    id: 'p36',
    name: 'Binatone 18" Standing Fan with Remote Control',
    price: 38500,
    category: 'Home Appliances',
    image: 'https://images.unsplash.com/photo-1618941723681-3c726b2158ef?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1618941723681-3c726b2158ef?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm3',
    marketName: 'Onitsha Main Market, Onitsha',
    sellerName: 'Onitsha Appliance Hub',
    sellerId: 's36',
    unitsSold: 1120,
    isVerified: true,
    condition: 'New',
    colors: ['Black & Silver', 'White & Blue'],
    sizes: ['18 Inch High Velocity', '20 Inch Industrial Stand'],
    allowResellers: true,
    resellerCommission: 10,
    description: 'Binatone 18-Inch High-Efficiency Standing Fan with Remote Control. 3-speed selector, heavy-duty long life copper motor, 5-blade high airflow design, and height-adjustable stand.'
  },
  {
    id: 'p37',
    name: 'Mouka Foam 6x6 Orthopedic Mattress',
    price: 185000,
    category: 'Furniture',
    image: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm5',
    marketName: 'Oil Mill Market, Port Harcourt',
    sellerName: 'Comfort Home & Bedding',
    sellerId: 's37',
    unitsSold: 580,
    isVerified: true,
    condition: 'New',
    sizes: ['6x6 ft (10" Flora Spine-Care)', '6x6 ft (12" Super Deluxe)', '6x4.5 ft (10" Queen)'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Mouka Flora 6x6 Foot High-Density Orthopedic Mattress. Designed to support proper posture, relieve back pain, and feature hypoallergenic quilted jacquard fabric.'
  },
  {
    id: 'p38',
    name: '18" Studio LED Ring Light with Tripod Stand',
    price: 28000,
    category: 'Electronics Accessories',
    image: 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Lagos Content Creator Supplies',
    sellerId: 's38',
    unitsSold: 1350,
    isVerified: true,
    condition: 'New',
    colors: ['Classic Black', 'Soft Pink', 'Pearl White'],
    sizes: ['18 Inch Ring Light (2.1m Stand)', '14 Inch Compact (1.6m Stand)', '21 Inch Pro Studio (2.1m Stand)'],
    variants: [
      { name: 'Light Mode', values: ['3-Tone (Warm / Cold / Daylight)', 'RGB Multi-Color Studio Flow'] }
    ],
    allowResellers: true,
    resellerCommission: 15,
    description: '18-Inch Dimmable Studio LED Ring Light with 2.1m Extendable Tripod Stand, bluetooth shutter remote, and 3 flexible phone holders for content creation, live streaming, and makeup artists.'
  },
  {
    id: 'p39',
    name: '3.5kVA Pure Sine Wave Hybrid Solar Inverter System',
    price: 345000,
    category: 'Generators, Solar & Power',
    image: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1545259741-2ea3ebf61fa3?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm2',
    marketName: 'Alaba International Market, Lagos',
    sellerName: 'Alaba Power Solar Hub',
    sellerId: 's39',
    unitsSold: 420,
    isVerified: true,
    condition: 'New',
    sizes: ['3.5kVA 24V Pure Sine Wave', '5.0kVA 48V Heavy Duty', '1.5kVA 12V Compact Home'],
    allowResellers: true,
    resellerCommission: 10,
    description: 'High-efficiency 3.5kVA 24V Pure Sine Wave Solar Hybrid Inverter with built-in MPPT solar charge controller, dual overload protection, and LCD smart display.'
  },
  {
    id: 'p40',
    name: 'Original 6-Yard Hollandais Wax Ankara Fabric Bundle',
    price: 24500,
    category: 'Fabrics & Textiles',
    image: 'https://images.unsplash.com/photo-1590736704728-f4730bb30770?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1590736704728-f4730bb30770?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Balogun Textile Haven',
    sellerId: 's40',
    unitsSold: 980,
    isVerified: true,
    condition: 'New',
    colors: ['Vibrant Orange & Teal Royal Swirl', 'Gold & Maroon Emperor Motif', 'Emerald Green Traditional Weave'],
    sizes: ['Full 6 Yards Piece (100% Cotton)', '12 Yards Wholesale Double Bundle'],
    allowResellers: true,
    resellerCommission: 15,
    description: '100% Premium Pure Cotton Hollandais Quality 6-Yard Wax Print Fabric. Fade-resistant dyes, soft handfeel, and perfect for bridal lace combinations, senator styles, and bespoke traditional wear.'
  },
  {
    id: 'p41',
    name: '21V Cordless Brushless Impact Drill & 24-Piece Tool Kit',
    price: 48000,
    category: 'Tools & Electrical Hardware',
    image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1581147036324-c17ac41dfa6c?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm4',
    marketName: 'Onitsha Main Market, Anambra',
    sellerName: 'Eastern Hardware & Tool Direct',
    sellerId: 's41',
    unitsSold: 650,
    isVerified: true,
    condition: 'New',
    sizes: ['21V Kit (2 Batteries + 24pc Case)', '18V Standard Kit (1 Battery)'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Heavy duty 21V Cordless Lithium-Ion Impact Drill with 2 rechargeable batteries, variable torque settings, LED work light, and complete 24-piece screwdriver, masonry drill bit, and socket tool case.'
  },
  {
    id: 'p42',
    name: 'Organic Moringa, Ginger & Turmeric Immune Wellness Tea (60 Bags)',
    price: 8500,
    category: 'Health & Wellness',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm6',
    marketName: 'Wuse Market, Abuja',
    sellerName: 'Naija Pure Natural Wellness',
    sellerId: 's42',
    unitsSold: 1200,
    isVerified: true,
    condition: 'New',
    sizes: ['60 Tea Bags Family Pack', '120 Tea Bags Duo Value Pack'],
    allowResellers: true,
    resellerCommission: 20,
    description: 'All-natural Nigerian herbal formulation combining sun-dried Moringa Oleifera leaves, ginger root, and wild turmeric. Certified pure organic antioxidant booster for daily vitality and digestion.'
  },
  {
    id: 'p43',
    name: 'Nigeria Super Eagles Official Match Home Jersey',
    price: 16500,
    category: 'Sports, Fitness & Outdoor',
    image: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Super Fan Sportswear',
    sellerId: 's43',
    unitsSold: 2150,
    isVerified: true,
    condition: 'New',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    allowResellers: true,
    resellerCommission: 15,
    description: 'Breathable Dri-FIT official Nigerian national team match home jersey with eagle feather graphic detailing, embroidered federation crest, and sweat-wicking athletic mesh.'
  },
  {
    id: 'p44',
    name: 'Smart Kids 7-Inch Educational Android Tablet with Drop-Proof Case',
    price: 42000,
    category: 'Baby, Kids & Toys',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm3',
    marketName: 'Computer Village, Lagos',
    sellerName: 'Kids Tech & Learning Hub',
    sellerId: 's44',
    unitsSold: 890,
    isVerified: true,
    condition: 'New',
    colors: ['Vibrant Sky Blue', 'Candy Pink', 'Jungle Green'],
    sizes: ['32GB ROM / 2GB RAM + Kids Apps', '64GB ROM / 4GB RAM + Stylus Pen'],
    allowResellers: true,
    resellerCommission: 10,
    description: '7-Inch IPS HD Display Kids Learning Tablet with parental controls, preloaded offline educational games and spelling apps, silicone bumper drop-proof stand case, and eye-protection blue light filter.'
  },
  {
    id: 'p45',
    name: 'Heavy-Duty Biodegradable Courier Packaging Mailer Bags (100 Pcs)',
    price: 12000,
    category: 'General Merchandise & Packaging',
    image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=1200&q=80',
    images: [
      'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80'
    ],
    marketId: 'm1',
    marketName: 'Balogun Market, Lagos',
    sellerName: 'Idumota SME Packaging Wholesalers',
    sellerId: 's45',
    unitsSold: 3400,
    isVerified: true,
    condition: 'New',
    sizes: ['Medium 10x13 Inch (100 pcs)', 'Large 12x15.5 Inch (100 pcs)', 'Extra Large 14x19 Inch (100 pcs)'],
    allowResellers: true,
    resellerCommission: 12,
    description: 'Tear-proof, waterproof, tamper-evident courier dispatch mailer bags with self-adhesive strip and document pouch. Essential for e-commerce vendors, dispatch riders, and clothing boutiques.'
  }
];

export const INITIAL_PRODUCTS: Product[] = RAW_INITIAL_PRODUCTS.map(p => {
  if (p.state && p.state.trim()) {
    return p;
  }
  let derivedState = 'Lagos';
  if (p.marketId) {
    const matchedMarket = MARKETS.find(m => m.id === p.marketId);
    if (matchedMarket && matchedMarket.state) {
      derivedState = matchedMarket.state.replace(/\s+State$/i, '').trim();
      if (derivedState.toLowerCase().includes('abuja')) derivedState = 'FCT Abuja';
    }
  }
  if (p.marketName) {
    const mn = p.marketName.toLowerCase();
    if (mn.includes('abuja') || mn.includes('wuse')) derivedState = 'FCT Abuja';
    else if (mn.includes('kano') || mn.includes('kurmi')) derivedState = 'Kano';
    else if (mn.includes('ibadan') || mn.includes('bodija') || mn.includes('dugbe') || mn.includes('oyo')) derivedState = 'Oyo';
    else if (mn.includes('onitsha') || mn.includes('anambra')) derivedState = 'Anambra';
    else if (mn.includes('benin') || mn.includes('edo')) derivedState = 'Edo';
    else if (mn.includes('rivers') || mn.includes('port harcourt') || mn.includes('oil mill')) derivedState = 'Rivers';
    else if (mn.includes('aba') || mn.includes('ariaria') || mn.includes('abia')) derivedState = 'Abia';
    else if (mn.includes('lagos') || mn.includes('balogun') || mn.includes('alaba') || mn.includes('mile 12') || mn.includes('computer village')) derivedState = 'Lagos';
  }
  return {
    ...p,
    state: derivedState
  };
});

export const CATEGORIES = [
  'All',
  'Fashion',
  'Fabrics & Textiles',
  'Fashion Accessories',
  'Phones & Tablets',
  'Electronics & Appliances',
  'Phone & Tech Accessories',
  'Generators, Solar & Power',
  'Groceries & Foodstuffs',
  'Fresh Produce & Meat',
  'Beauty, Hair & Skincare',
  'Health & Wellness',
  'Home, Kitchen & Dining',
  'Furniture & Interior Decor',
  'Tools & Electrical Hardware',
  'Building Materials',
  'Auto Parts & Accessories',
  'Baby, Kids & Toys',
  'Stationery, Books & Office',
  'Sports, Fitness & Outdoor',
  'General Merchandise & Packaging',
  'Other'
];

// Generate 44 Sellers corresponding to all active vendors in INITIAL_PRODUCTS
const sellerUsersList: UserAccount[] = Array.from(new Set(INITIAL_PRODUCTS.map(p => p.sellerName || 'Marketplaza Seller'))).map((name, idx) => {
  const cleanEmail = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '@marketplaza.seller';
  const relatedProduct = INITIAL_PRODUCTS.find(p => p.sellerName === name);
  return {
    id: `seller-${idx + 1}`,
    name,
    email: cleanEmail,
    phone: `+234 80${(idx % 9) + 1} ${100 + idx} ${2000 + idx * 7}`,
    role: 'Seller',
    status: 'active',
    joinedDate: 'Jan 2026',
    ordersCount: relatedProduct ? Math.floor((relatedProduct.unitsSold || 50) / 3) : 24,
    avatar: relatedProduct?.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  };
});

export const INITIAL_USERS: UserAccount[] = [
  // Buyers
  {
    id: 'usr-1',
    name: 'Chioma Adebayo',
    email: 'chioma.a@gmail.com',
    phone: '+234 803 123 4567',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Jan 12, 2026',
    ordersCount: 14,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b2',
    name: 'Kelechi Okafor',
    email: 'kelechi.okafor@gmail.com',
    phone: '+234 802 345 6789',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Jan 18, 2026',
    ordersCount: 9,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b3',
    name: 'Aisha Mohammed',
    email: 'aisha.m@yahoo.com',
    phone: '+234 813 999 8877',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Feb 02, 2026',
    ordersCount: 18,
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b4',
    name: 'Oluwaseun Adeleke',
    email: 'seun.adeleke@gmail.com',
    phone: '+234 701 555 4321',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Feb 14, 2026',
    ordersCount: 22,
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b5',
    name: 'Tariq Sanusi',
    email: 'tariq.sanusi@outlook.com',
    phone: '+234 809 111 2233',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Mar 01, 2026',
    ordersCount: 6,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b6',
    name: 'Ngozi Obi',
    email: 'ngozi.obi@gmail.com',
    phone: '+234 814 777 6655',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Mar 10, 2026',
    ordersCount: 11,
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b7',
    name: 'Amina Yusuf',
    email: 'amina.yusuf@gmail.com',
    phone: '+234 808 333 4411',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'Apr 02, 2026',
    ordersCount: 5,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-b8',
    name: 'Kofi Mensah',
    email: 'kofi.mensah@ghanamarkets.com',
    phone: '+233 24 555 1234',
    role: 'Buyer',
    status: 'active',
    joinedDate: 'May 11, 2026',
    ordersCount: 3,
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80'
  },

  // Resellers
  {
    id: 'usr-r1',
    name: 'Emeka Nwosu',
    email: 'emeka.n@outlooks.com',
    phone: '+234 811 444 5555',
    role: 'Reseller',
    status: 'active',
    joinedDate: 'Mar 19, 2026',
    ordersCount: 42,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-r2',
    name: 'Fatima Aliyu',
    email: 'fatima.aliyu@resellhub.ng',
    phone: '+234 802 666 7788',
    role: 'Reseller',
    status: 'active',
    joinedDate: 'Jan 25, 2026',
    ordersCount: 31,
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-r3',
    name: 'Zainab Bello',
    email: 'zainab.b@fashiondeals.ng',
    phone: '+234 818 222 3344',
    role: 'Reseller',
    status: 'active',
    joinedDate: 'Feb 10, 2026',
    ordersCount: 19,
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-r4',
    name: 'Babajide Alao',
    email: 'babajide.a@yahoo.com',
    phone: '+234 802 987 6543',
    role: 'Reseller',
    status: 'active',
    joinedDate: 'Feb 03, 2026',
    ordersCount: 28,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  },

  // Delivery Agents
  {
    id: 'usr-d1',
    name: 'Ibrahim Danjuma',
    email: 'ibrahim.d@speedlogistics.ng',
    phone: '+234 705 333 2211',
    role: 'Delivery Agent',
    status: 'active',
    joinedDate: 'Apr 05, 2026',
    ordersCount: 89,
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-d2',
    name: 'Chigozie Okeke',
    email: 'chigozie.o@expresscouriers.ng',
    phone: '+234 803 777 9900',
    role: 'Delivery Agent',
    status: 'active',
    joinedDate: 'Feb 18, 2026',
    ordersCount: 64,
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-d3',
    name: 'Musa Haruna',
    email: 'musa.h@kanoriders.ng',
    phone: '+234 812 333 8811',
    role: 'Delivery Agent',
    status: 'active',
    joinedDate: 'Mar 05, 2026',
    ordersCount: 52,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'usr-d4',
    name: 'Emeka Eze',
    email: 'emeka.eze@onitshadelivery.ng',
    phone: '+234 806 444 1122',
    role: 'Delivery Agent',
    status: 'active',
    joinedDate: 'Apr 12, 2026',
    ordersCount: 41,
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80'
  },

  // All 44 Verified Marketplace Sellers
  ...sellerUsersList
];
