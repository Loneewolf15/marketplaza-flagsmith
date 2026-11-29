export type StoreType =
  | 'verified_physical_shop'
  | 'online_home_vendor'
  | 'preorder_dropshipper'
  | 'digital_creator';

export type AvailabilityStatus = 'in_stock' | 'preorder' | 'made_to_order';
export type FulfillmentType = 'physical_delivery' | 'digital_download' | 'service_booking';

export interface StoreTypeMeta {
  id: StoreType;
  label: string;
  shortLabel: string;
  description: string;
}

export const STORE_TYPES: StoreTypeMeta[] = [
  {
    id: 'verified_physical_shop',
    label: 'Verified Physical Shop',
    shortLabel: 'Physical Shop',
    description: 'Has a verifiable shop address in a physical market hub.',
  },
  {
    id: 'online_home_vendor',
    label: 'Online / Home-Based Vendor',
    shortLabel: 'WhatsApp / Home',
    description: 'Operates from home via WhatsApp or social with dispatch delivery.',
  },
  {
    id: 'preorder_dropshipper',
    label: 'Pre-Order / Dropshipper',
    shortLabel: 'Pre-Order',
    description: 'Ships within a custom lead-time window (e.g. 7-14 days).',
  },
  {
    id: 'digital_creator',
    label: 'Digital Creator / Service Provider',
    shortLabel: 'Digital / Service',
    description: 'Instant digital download or remote delivery.',
  },
];

export interface TaxonomyDepartment {
  id: string;
  name: string;
  shortName: string;
  categories: string[];
}

export const PAN_AFRICAN_DEPARTMENTS: TaxonomyDepartment[] = [
  {
    id: 'DEPT_PHONES_TECH',
    name: 'Phones, Gadgets & Computer Village Tech',
    shortName: 'Phones & Tech',
    categories: [
      'Smartphones (Brand New & UK-Used)',
      'Feature Phones & Basic Devices',
      'Laptops & MacBooks (New & Refurbished)',
      'Tablets & iPads',
      'Phone Cases, Screen Guards & Pouches',
      'Chargers, Fast Adapters & Power Banks',
      'Earbuds, AirPods & Headphones',
      'Smartwatches & Fitness Trackers',
      'Bluetooth Speakers & Soundbars',
      'Desktop PCs, Monitors & CPUs',
      'Networking, MiFi, Routers & Starlink Gear',
      'Computer Accessories (Mice, Keyboards, Drives)',
      'Gaming Consoles, Pads & Video Games',
      'Cameras, Ring Lights & Content Creator Gear',
      'Ring Lights, Tripods, Microphones & Content Kits',
    ],
  },
  {
    id: 'DEPT_FASHION_FABRICS',
    name: 'Fashion, Fabrics & Balogun / Aba Styles',
    shortName: 'Fashion & Fabrics',
    categories: [
      'Womens Ready-to-Wear (Gowns, Tops, Two-Pieces)',
      'Mens Casual & Corporate Wear',
      'Traditional & Native Attire (Senator, Agbada, Isiagu, Buba)',
      'Fabrics & Textiles (Ankara, Aso-Oke, Lace, Adire, Guinea)',
      'Thrift & Okrika (Grade A / First-Grade Bales & Pieces)',
      'Kids & Baby Clothing',
      'Activewear, Jerseys & Gym Wear',
      'Underwear, Lingerie, Boxers & Singlets',
      'Sleepwear, Loungewear & Pyjamas',
      'Maternity & Nursing Wear',
      'Bridal, Aso-Ebi & Event Outfits',
      'Pre-Order Fashion & Imported Pieces (China/Turkey/UK)',
      'Curated Thrift Boxes & Mystery Bundles',
      'Custom Prints (Branded T-Shirts, Mugs, Tote Bags, Jerseys)',
    ],
  },
  {
    id: 'DEPT_FOOTWEAR_BAGS',
    name: 'Footwear, Bags & Accessories',
    shortName: 'Footwear & Bags',
    categories: [
      'Womens Heels, Flats & Sandals',
      'Mens Corporate Shoes, Loafers & Brogues',
      'Sneakers & Streetwear Footwear',
      'Handmade Leather Palm Slippers & Slides (Aba Made)',
      'Kids & School Shoes',
      'Handbags, Clutches & Crossbody Bags',
      'Backpacks, Laptop Bags & School Bags',
      'Travelling Boxes & Luggage Sets',
      'Wristwatches (Luxury, Casual & Smart)',
      'Jewelry (Gold-Plated, Sterling Silver, Waist Beads)',
      'Sunglasses & Optical Frames',
      'Caps, Hats, Gele & Headwraps',
      'Belts, Wallets & Cardholders',
    ],
  },
  {
    id: 'DEPT_BEAUTY_HAIR',
    name: 'Beauty, Hair & Personal Care',
    shortName: 'Beauty & Hair',
    categories: [
      'Human Hair Wigs, Bundles & Frontals',
      'Braiding Hair, Extensions & Attachments',
      'Hair Care (Relaxers, Oils, Edge Control, Shampoos)',
      'Barbing & Salon Equipment (Clippers, Dryers, Steamers)',
      'Skincare (Creams, Serums, Black Soap, Body Oils)',
      'Makeup & Cosmetics (Foundations, Lipsticks, Lashes)',
      'Perfumes, Body Mists & Arabian Oils (Oud)',
      'Men’s Grooming & Beard Care',
      'Bath, Shower & Toiletries',
      'Nail Care, Press-Ons & Pedicure Kits',
      'Oral Care & Hygiene Products',
    ],
  },
  {
    id: 'DEPT_POWER_SOLAR',
    name: 'Power, Solar & Alaba Electronics',
    shortName: 'Power & Solar',
    categories: [
      'Solar Panels, Inverters & Lithium Batteries',
      'Petrol & Diesel Generators',
      'Rechargeable Fans, Lamps & Torchlights',
      'Voltage Stabilizers, Surge Protectors & Extension Boxes',
      'Smart TVs & Android TV Boxes',
      'Home Theatres & Public Address (PA) Systems',
      'Air Conditioners & Standing Fans',
      'Refrigerators & Deep Freezers',
      'Washing Machines & Dryers',
      'Electrical Fittings, Cables & Bulbs',
    ],
  },
  {
    id: 'DEPT_HOME_DECOR',
    name: 'Home, Furniture & Interior Decor',
    shortName: 'Home & Decor',
    categories: [
      'Living Room Sofas, Center Tables & TV Consoles',
      'Bedroom Beds, Wardrobes & Dressers',
      'Mattresses, Pillows & Orthopedic Foams',
      'Bedsheets, Duvets & Throw Pillows',
      'Curtains, Window Blinds & Rods',
      'Rugs, Center Carpets & Foot Mats',
      'Wall Art, Clocks & Mirrors',
      'Lighting, Chandeliers & Bedside Lamps',
      'Plastic Chairs, Tables & Storage Racks',
      'Home Fragrance, Reed Diffusers & Scented Candles',
      'Custom Gift Boxes, Hampers & Surprise Packages',
      'Scented Candles, Room Sprays & Handmade Crafts',
    ],
  },
  {
    id: 'DEPT_KITCHEN_DINING',
    name: 'Kitchen, Cookware & Dining',
    shortName: 'Kitchen & Dining',
    categories: [
      'Gas Cookers, Cylinders & Burners',
      'Blenders, Yam Pounders & Food Processors',
      'Air Fryers, Microwaves & Electric Kettles',
      'Cookware Sets (Pots, Non-Stick Pans, Pressure Pots)',
      'Food Flasks, Coolers & Insulated Jugs',
      'Plates, Serving Dishes & Cutlery Sets',
      'Cups, Mugs, Wine Glasses & Water Bottles',
      'Kitchen Utensils, Knives & Chopping Boards',
      'Food Storage Containers & Spice Racks',
    ],
  },
  {
    id: 'DEPT_FOODSTUFFS_GROCERIES',
    name: 'Foodstuffs, Groceries & Provisions',
    shortName: 'Food & Groceries',
    categories: [
      'Grains & Staples (Rice, Beans, Garri, Semovita, Yam)',
      'Cooking Oils & Condiments (Palm Oil, Vegetable Oil, Spices)',
      'Proteins & Frozen Foods (Fish, Chicken, Beef, Snails)',
      'Fresh Farm Produce, Fruits & Vegetables',
      'Beverages, Teas, Coffee & Cereals',
      'Snacks, Biscuits, Chin-Chin & Pastries',
      'Drinks, Juices, Soft Drinks & Bottled Water',
      'Wines, Spirits & Bitters',
      'Household Cleaning & Laundry Detergents',
      'Custom Cakes, Cupcakes & Celebration Pastries',
      'Small Chops, Finger Foods & Event Platters',
      'Homemade Soups, Stews & Meal Prep Bowls',
      'Healthy Smoothies, Zobo, Tigernut & Fresh Juices',
      'Shawarma, Grills, Barbecue & Fast Food',
    ],
  },
  {
    id: 'DEPT_BABY_KIDS',
    name: 'Baby, Kids & Maternity',
    shortName: 'Baby & Kids',
    categories: [
      'Diapers, Baby Wipes & Changing Mats',
      'Baby Food, Formula & Feeding Bottles',
      'Baby Skincare, Powders & Lotions',
      'Strollers, Baby Walkers, Cribs & Car Seats',
      'Educational Toys, Dolls & Action Figures',
      'Bicycles, Ride-On Cars & Outdoor Play',
      'School Supplies, Lunch Boxes & Stationery',
    ],
  },
  {
    id: 'DEPT_HEALTH_WELLNESS',
    name: 'Health, Wellness & Pharmacy',
    shortName: 'Health & Wellness',
    categories: [
      'Vitamins, Multivitamins & Immune Boosters',
      'Herbal Teas, Bitters & Natural Supplements',
      'First Aid Kits, Bandages & Antiseptics',
      'Medical Devices (BP Monitors, Glucometers, Thermometers)',
      'Sexual Wellness, Contraceptives & Lubricants',
      'Fitness Equipment (Dumbbells, Yoga Mats, Skipping Ropes)',
    ],
  },
  {
    id: 'DEPT_AUTO_TOOLS',
    name: 'Auto Parts, Building & Industrial Tools',
    shortName: 'Auto & Tools',
    categories: [
      'Car Accessories (Seat Covers, Mats, Phone Holders, Dashcams)',
      'Car Spare Parts, Tyres, Rims & Car Batteries',
      'Engine Oils, Lubricants & Car Care Detailing',
      'Motorcycle (Okada) & Tricycle (Keke) Parts',
      'Power Tools (Drills, Grinders, Welding Machines)',
      'Hand Tools, Toolboxes & Ladders',
      'Plumbing, Tiles, Paints & Building Materials',
      'CCTV Cameras, Smart Locks & Security Gear',
    ],
  },
  {
    id: 'DEPT_WHOLESALE_SERVICES',
    name: 'Wholesale Bales, Digital & Local Services',
    shortName: 'Wholesale & Digital',
    categories: [
      'Wholesale & Bulk Bundles (For Resellers)',
      'Packaging Materials (Nylons, Boxes, Branded Stickers, Tape)',
      'POS Terminals, Thermal Printers & Shop Equipment',
      'Books, Novels & Educational Materials',
      'Musical Instruments & Church/Studio Sound Gear',
      'Pet Food, Grooming & Accessories',
      'Digital Products (E-books, Courses, Templates)',
      'Event & Party Supplies (Souvenirs, Decorations)',
      'Repairs & Technical Services (Phone, Laptop, AC Repair)',
      'Tailoring, Fashion Design & Custom Styling',
      'Beauty, Hair & Makeup Services',
      'Dispatch, Logistics & Errand Services',
      'E-Books, Guides & Paid Newsletters',
      'Online Courses, Masterclasses & Coaching',
      'Digital Templates (Canva, Notion, Excel, CV Templates)',
      'Software, SaaS Subscriptions & Digital Licenses',
      'Stock Photos, Presets, Beats & Digital Art',
      'Event Tickets, Webinars & Paid Communities',
      'Graphic Design, Branding & Logo Creation',
      'Social Media Management & Video Editing',
      'Web Development, UI/UX & Tech Services',
      'Virtual Assistance, Copywriting & CV Writing',
      'Personal Shopping & Procurement Services (China/US/UK Sourcing)',
      'Aesthetic Packaging (Thank-You Cards, Branded Stickers, Mailer Bags)',
      'Dropshipping & Wholesale Supplier Catalogs',
      'WhatsApp Commerce Tools & Vendor Automation',
    ],
  },
];

export function buildWhatsAppQuickShareText(params: {
  title: string;
  priceNaira: number;
  productUrl: string;
  availability?: string;
  sellerName?: string;
}): string {
  const statusLine =
    params.availability === 'preorder'
      ? 'Availability: Pre-Order'
      : params.availability === 'made_to_order'
        ? 'Availability: Made-to-Order'
        : 'Availability: In Stock (Ready to Dispatch)';
  return [
    `${params.title}`,
    `Price: NGN ${Number(params.priceNaira || 0).toLocaleString()}`,
    statusLine,
    params.sellerName ? `Vendor: ${params.sellerName}` : '',
    `Order safely with Escrow Protection: ${params.productUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}
