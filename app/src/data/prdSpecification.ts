export * from './prd85PointsData';

export const BACKEND_PRD_DOCUMENT = `# Marketplaza: Complete Master Technical & System Architecture PRD
**Version:** 2.0.0 (Production Head-to-Head Specification)  
**Derivation:** 100% Derived Directly from Marketplaza MVP Prototype Screens, Operations Admin Console & Logic  
**Scope:** Exhaustive End-to-End System, Database DDL, State Machines, Complete Admin Dashboard, APIs, Business Logic & Security

---

## 1. Executive System Overview & Platform Architecture

Marketplaza is an African social commerce marketplace connecting buyers with physical merchant shops located in major open-air markets across Nigeria and West Africa (Balogun Market, New Benin Market, Onitsha Main Market, Kurmi Market, Oil Mill Market, Alaba International Market, Ariaria International Market, and Wuse Market).

The platform couples high-engagement media feeds (interactive video carousels, TikTok-style vertical playback, live search, and physical market directory browsing) with a bank-grade **256-Bit Escrow Clearinghouse**, **Pay Small Small (PSS) deposit milestones**, **Community Reseller 10% commission engine**, **Courier Delivery Agent verification & 4-digit OTP handoff**, **Builder Community Growth Network**, and an **Enterprise Operations Admin Console**.

### Technology Stack & Infrastructure:
- **Backend Runtime:** PHP 8.2+ / PHP 8.3 (Strict Typing, PSR-12 Standard)
- **API Framework:** Laravel 11 / Modern PHP REST API with FormRequest runtime validation & Eloquent ORM
- **Primary Database:** MySQL 8.0+ (InnoDB Storage Engine with strict ACID transactions, row-level locks \`FOR UPDATE\`, and utf8mb4 collation)
- **Cache & Message Broker:** Redis 7 (Laravel Horizon, Pub/Sub for realtime feeds, rate limiting, and background workers)
- **Wallet & Banking Infrastructure:** Powered directly by a licensed commercial/microfinance partner bank (Direct Bank-as-a-Service API, e.g. Wema Bank ALAT BaaS / Providus Bank / Moniepoint MFB Direct BaaS API) for dedicated CBN-regulated NUBAN issuance and instant NIP (Nigeria Inter-Bank Settlement System) clearing directly with the bank — **NOT intermediary payment rails or gateway aggregators**.
- **Identity & PIN:** Argon2id salted hashes for 4-digit Transaction PINs and SMS OTP verification

---

## 2. Master Screen-by-Screen Functional Specifications (Screens 1 to 16)

This section details every single screen designed in the prototype in exact order:

### Screen 1: Splash Screen & Onboarding
- **State Management:** Auto-transitions after 2000ms timer to Welcome screen if unauthenticated.
- **Visual Elements:** Marketplaza Shield Logo, tagline "Africa's Premier Escrow Commerce", glowing background mesh.
- **Backend Flow:** Client issues handshake check to \`GET /api/v1/auth/session\` to validate existing JWT / Laravel Sanctum session tokens.

### Screen 2: Welcome & Auth Entry
- **Options:** Login with Phone / Email, Continue with Google OAuth, or Browse as Guest.
- **Guest Restrictions:** Guests can browse feeds and directories; checkout, selling, reselling, or courier actions trigger login redirect with seamless \`pendingAction\` resume.

### Screen 3: User Authentication & 6-Digit OTP Verification
- **Fields:** Full Name, Email, Phone (+234), Password, and Referral Code (supports URL params \`?ref=\` or \`?ref_code=\`).
- **OTP Protocol:** Generates 6-digit numeric OTP with 120s countdown timer and 30s resend cooldown.
- **Password Reset Flow:** Email lookup -> 6-digit OTP -> New password submission.

### Screen 4: Home Feed & Multi-View Social Discovery
- **Header:** Marketplaza Logo, Location Selector (Lagos, Abuja, Accra, Port Harcourt, Kano, Aba), Multi-Currency Pill (₦ NGN, GH₵ GHS, KSh KES, $ USD), Notification Bell with live unread badge, Cart Icon.
- **Search Bar:** Real-time query matching, voice search modal, visual camera search trigger, and Category Filter Bar (20+ granular categories: Groceries, Fashion, Fabrics & Textiles, Phones & Tablets, Electronics, Solar & Power, Auto Parts, etc.).
- **Top Rotating Billboard Banner:** Displays active Merchant Product & Brand Billboard ads (7, 14, 30 days) with impression and click tracking.
- **Feed Modes:**
  1. *Grid Feed:* 2-column masonry cards with Genesis badge, physical market label, price, PSS (from 10% deposit) badge, and Resell commission tag.
  2. *TikTok Video Feed:* Vertical immersive video player with sound toggle, heart like counter, comments, seller profile peek, follow button, and direct "Buy Now" bottom sheet.
  3. *Top Earners Leaderboard:* Displays top resellers and builders with earnings, rank badges, and payout proofs.
  4. *PSS Mode:* Filtered showcase of products supporting 10% minimum initial deposit lock.

### Screen 5: Physical Open-Air Markets Directory
- **Catalog of Markets:** Balogun Market, New Benin, Onitsha Main Market, Kurmi, Oil Mill, Alaba International, Ariaria International, Wuse Market.
- **Data Points:** Market cover banner, physical address, city, state, rating (4.6 - 4.9), verified shop count.
- **Filter Tabs & Search:** Instant search by market name or state.

### Screen 6: Physical Merchant Shop Storefront
- **Shop Visuals:** Custom canopy awning banner, shop code (e.g. #B-12, #A-04), Merchant Name, Genesis Shield badge.
- **Action Triggers:** Direct Call Merchant, Message Shop Owner, Follow Merchant toggle.
- **Shop Inventory:** Tabbed product catalog with category chips, unit stock indicators, and direct Escrow Purchase triggers.

### Screen 7: Product Details & Media Carousel
- **Media Gallery:** Multi-image swiper + 15-second shop video player with autoplay.
- **Product Metadata:** Condition badge (Brand New, Used - Like New, Refurbished), Available Sizes, Colors, and Custom Variants.
- **Financial Details:** Real-time multi-currency price converter, units sold, verified seller card.
- **Escrow Guarantee Box:** "100% Payment Held in Escrow until physical delivery inspection".
- **PSS Calculator:** Shows 10% minimum initial deposit amount and flexible installment schedule.
- **Resell Action:** Opens Reseller Markup sheet with WhatsApp status link generation.

### Screen 8: Instant Escrow Buy Now Sheet
- **Variant Selection:** Size selector pills, color chips, custom option dropdowns, quantity stepper with live stock limit validation.
- **Itemized Ledger:** Product Subtotal + Delivery Fee (or Free Seller Delivery) = Total Escrow Lock Amount.
- **Handoff Generation:** Generates 4-digit Buyer Security Delivery Code.

### Screen 9: 4-Step Checkout Overlay & 4-Digit Transaction PIN
- **Step 1 (Address):** Buyer Full Name, Phone Number, Delivery Address, City/LGA.
- **Step 2 (Dispatch):** Standard Delivery vs Express Dispatch options with calculated shipping rate.
- **Step 3 (Payment):** Wallet Balance vs Direct Bank Transfer. Validates wallet balance against total.
- **Step 4 (Confirm & PIN):** Displays item summary and prompts for 4-Digit Transaction PIN (OPay/PalmPay style keypad). Validates PIN against stored hash with 3-attempt lockout.

### Screen 10: Shopping Cart & Active Orders Hub
- **Cart Management:** Quantity update (+/-), remove item, live subtotal computation.
- **Active Orders Timeline:** Order ID, status badges (\`pending\`, \`accepted\`, \`processing\`, \`in_transit\`, \`delivered\`, \`completed\`, \`disputed\`).
- **Dispute Filing:** Allows buyer to raise dispute with reason, description, and photo evidence, freezing escrow settlement.

### Screen 11: Merchant Center (Sell Tab)
- **Merchant Role Tiers:** Regular Seller vs Premium Seller (₦15,000 activation fee) with higher limits and Genesis Shield.
- **Product Publishing Form:**
  - Drag-and-drop photo/video uploader with cover photo selection.
  - Title, Category dropdown, Description, Condition selector.
  - Price, Stock count, Physical Market dropdown, State/LGA picker.
  - Reseller Toggle: Enable/Disable community reselling and configure commission % (5% to 50%).
  - Delivery Toggle: Include delivery in price or let buyer pay calculated fee.
  - Variant Builder: Sizes, colors, and custom attributes.
- **Shop Inventory Manager:** Edit listing, pause/unpause sales, fast stock update, delete listing.
- **Merchant Order Management:** Accept order, assign delivery agent from directory, reject order with reason, track active waybills.

### Screen 12: Business & Genesis Shield Verification
- **Requirements:** Physical shop photo, merchant selfie, CAC registration document (optional for Tier 1), business location and phone.
- **Verification Criteria:** Physical shop existence, NIN ID match, market union endorsement, 50+ completed escrow orders.
- **Admin Review Pipeline:** Submissions appear in Admin Console with approve/reject workflows.

### Screen 13: Wallet Balance & PSS Installment Ledger (Direct Bank Powered)
- **Wallet Balances:** Available Balance (withdraw ready) + Escrow Locked Balance (orders in transit).
- **Dedicated Real Bank Virtual Account:** Auto-generated CBN-regulated NUBAN issued directly via licensed partner bank BaaS API (Wema Bank / Providus Bank / Moniepoint MFB) for instant direct deposits.
- **Instant Direct Bank NIP Withdrawal:** Amount input + Bank selector + Account Number verification + 4-digit PIN authorization (flat ₦50 fee via direct NIP clearing).
- **Pay Small Small (PSS) Active Tracker:** Installment plan cards with progress percentage bar, next payment due date, and manual pay milestone button.
- **Immutable Transaction History:** Deposit, Escrow Lock, Escrow Release, Commission Earning, Withdrawal with date, reference code, and status.

### Screen 14: Community Reseller Network & Link Generator
- **Dashboard Metrics:** Total Commission Earned, Pending Escrow Commissions, Total Referred Orders.
- **Markup Link Generator:** Allows reseller to add optional markup (e.g. +₦2,000) or keep base price, earning base commission + full markup.
- **One-Click WhatsApp Status Share:** Auto-formats persuasive copy with product image, price, and affiliate link.
- **Top Earners Leaderboard:** Ranks top resellers weekly and monthly with payout proof flyers.

### Screen 15: Rider Delivery Agent & 4-Digit OTP Settlement Portal
- **Courier Onboarding:** NIN ID document upload, selfie capture, vehicle type (Motorcycle, Van, Bicycle), assigned market selection.
- **Active Waybills:** Pickup shop location, seller contact, delivery drop-off point, buyer phone.
- **Delivery Confirmation:** Rider enters the buyer's 4-digit security OTP code on keypad. On valid match, escrow releases instantly to seller and courier fee is credited to rider wallet.

### Screen 16: Builder Network
- **Builder Tiers:** Bronze Builder, Silver Builder, Gold Master, Market Director.
- **Builder Dashboard:** Team GMV generated, direct referred merchants count, override commission rates, revenue share balance.

---

## 3. Complete Operations Admin Dashboard & Platform Governance Specification

The Marketplaza Operations Admin Dashboard is an enterprise command center providing oversight and governance across 11 core functional modules:

### 1. Operations Security & Authentication Guard
- **Authentication**: Dedicated credentials gate (\`admin@marketplaza.app\`), multi-factor authentication, and automatic session invalidation.
- **Payday Global Switch**: Master toggling mechanism enabling scheduled platform-wide affiliate and reseller commission batch settlements.

### 2. Tab 1: System Overview & Telemetry
- **Key Metrics Grid**: Live tracking of Total Users, Active Merchants, Product Catalog count, Total Orders, Completed Escrows, Active Disputes, and Platform Revenue.
- **Real-Time Activity Stream**: Websocket sync of incoming orders, new catalog listings, and dispute state changes.
- **System Safeguards**: Automated health status indicators for Escrow Locking Engine, 2% Revenue Allocation Engine, and Fraud Detection filters.

### 3. Tab 2: Marketplaza Ads & Promotion System
- **Sponsored Product Ads (CPC)**:
  - Review queue for CPC campaigns (\`pending_review\`, \`active\`, \`paused\`, \`completed\`, \`rejected\`).
  - CPC Pricing Configurator: Default CPC (e.g. ₦20) and Minimum Campaign Budget (₦2,000).
- **Top Billboard Banner Ads**:
  - Moderation queue for 7-day (₦15,000), 14-day (₦28,000), and 30-day (₦50,000) Explore Page banner campaigns.
  - Priority rotation reordering and real-time impression/click counter telemetry.
- **Off-Site Social Media Ads**:
  - Workflow to review, approve, and mark complete external promotions across official Marketplaza Instagram, TikTok, and Facebook channels (Post: ₦50,000, Video Feature: ₦100,000).

### 4. Tab 3: Users Management & Role RBAC
- **User Directory**: Search by name or email with filtering by role (\`Buyer\`, \`Seller\`, \`Reseller\`, \`Delivery Agent\`).
- **Account Actions**: View comprehensive user profiles, inspect order histories, and toggle account suspension (\`active\` vs \`suspended\`).

### 5. Tab 4: Sellers & Trusted Business Verifications
- **Business Verification Review Queue**: Inspection of submitted shop photos, representative selfies, and CAC registration documents.
- **One-Click Approval / Rejection**: Approve to grant official "Trusted Seller" and Genesis Shield badges, or reject with a specified reason.
- **Vendor Directory**: Browse all merchants, view active listings count, total units sold, and verify merchant physical shop locations.

### 6. Tab 5: Catalog Product Moderation
- **Global Catalog Search**: Search and filter by name, category, or merchant.
- **Listing Governance**: Admin ability to pause/unpause listings for safety or permanently remove violating catalog items.

### 7. Tab 6: Orders Monitoring & Full Lifecycle Inspection
- **Lifecycle Filter**: Filter across \`pending\`, \`accepted\`, \`processing\`, \`completed\`, \`disputed\`, \`dispute_resolved\`, \`rejected\`, and \`cancelled\`.
- **Deep Inspector Modal**: Inspect buyer details, seller shop, variant selections, courier waybills, and financial escrow allocations.

### 8. Tab 7: Escrow Management & Dispute Adjudication
- **48-Hour Seller Dispatch SLA Countdown**:
  - Ticking countdown timer starts immediately upon escrow payment locking (48 Hours Max limit).
  - Visible in real-time to both buyer and seller in order tracking views.
  - Delivery window guideline: Most sellers deliver in 1–12 hrs; long-distance sellers can take up to 48 hrs.
  - Automated Buyer Refund: If seller fails to dispatch within 48 hrs, buyer can claim an instant 100% automated refund back to their wallet balance.
- **Escrow Financial Gauges**: Real-time display of Active Locked Escrow, Released Funds, and Total Refunded Volume.
- **Dispute Adjudication Court**:
  - Inspect dispute reasons, buyer descriptions, and uploaded defect photos.
  - **Rule in Favor of Buyer**: Triggers instant full refund from escrow back to buyer's available wallet balance.
  - **Rule in Favor of Seller**: Overrides dispute and force-releases locked escrow funds to seller's wallet.
- **In-Flight Escrow Queue (Unresponsive Buyer Override)**: Manual admin release for orders physically delivered where buyer forgot or refused to input OTP.

### 9. Tab 8: Comprehensive Revenue & Accounting Breakdown
- **4-Stream Revenue Accounting**:
  1. *Product Sales Platform Fee (2%)*: Split into 1% Net Platform Revenue, 0.5% Seller Referrer Commission, 0.5% Buyer Referrer Commission.
  2. *Reseller Role Subscriptions*: ₦10,000 fee split 50% (₦5,000) Net Platform Revenue and 50% (₦5,000) Referrer Commission.
  3. *Premium Seller Subscriptions*: ₦15,000 fee split 50% (₦7,500) Net Platform Revenue and 50% (₦7,500) Referrer Commission.
  4. *Advertising Revenue*: 100% Net Platform Revenue from Billboard and Off-Site ad campaigns.
- **Financial Accounting Rule**: Zero platform fee recognized on cancelled, rejected, or refunded orders.

### 10. Tab 9: Delivery Partners & Courier Roster
- **Courier Verification Pipeline**: Inspect Government NIN/Voter's Card, driver selfie, vehicle type, and assigned home market.
- **Roster Management**: Approve couriers, reject unverified submissions, or suspend bad actors.

### 11. Tab 10 & 11: Markets Directory Editor & Sandbox Utilities
- **Market Hub Editor**: Add new physical open-air markets, edit shop count, upload market banner covers, and update physical addresses.
- **Sandbox Test Bench**: Reset database states, simulate incoming commission webhooks, toggle empty states, and trigger test success toasts.

---

## 4. Complete MySQL 8.0+ Database Schemas (DDL - InnoDB Engine)

\`\`\`sql
-- Set Default Storage Engine and Character Set
SET default_storage_engine = 'InnoDB';
SET NAMES utf8mb4;

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NULL,
  phone VARCHAR(25) UNIQUE NOT NULL,
  marketplaza_id VARCHAR(30) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  pin_hash VARCHAR(255) NULL, -- Argon2id 4-digit transaction PIN
  pin_failed_attempts INT UNSIGNED DEFAULT 0,
  pin_locked_until TIMESTAMP NULL,
  avatar_url TEXT NULL,
  role ENUM('buyer', 'seller', 'builder', 'reseller', 'courier', 'admin') DEFAULT 'buyer',
  seller_role ENUM('none', 'regular', 'premium') DEFAULT 'none',
  is_verified TINYINT(1) DEFAULT 0,
  is_genesis_member TINYINT(1) DEFAULT 0,
  is_reseller TINYINT(1) DEFAULT 0,
  is_builder TINYINT(1) DEFAULT 0,
  builder_rank ENUM('Bronze Builder', 'Silver Builder', 'Gold Master', 'Market Director') DEFAULT 'Bronze Builder',
  referred_by VARCHAR(30) NULL,
  total_referred_count INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_phone (phone),
  INDEX idx_marketplaza_id (marketplaza_id),
  INDEX idx_referred_by (referred_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. WALLETS TABLE (DIRECT BANK POWERED)
CREATE TABLE IF NOT EXISTS wallets (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) UNIQUE NOT NULL,
  available_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  escrow_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  virtual_nuban VARCHAR(20) UNIQUE NULL,
  virtual_bank_name VARCHAR(100) DEFAULT 'Partner Commercial Bank (CBN Licensed)',
  virtual_account_name VARCHAR(150) NULL,
  ledger_integrity_hash VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_virtual_nuban (virtual_nuban)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. WALLET TRANSACTIONS LEDGER (IMMUTABLE)
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id CHAR(36) PRIMARY KEY,
  wallet_id CHAR(36) NOT NULL,
  type ENUM('deposit', 'withdraw', 'payment', 'earning', 'escrow_hold', 'escrow_release', 'refund') NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  reference VARCHAR(64) UNIQUE NOT NULL,
  description TEXT NOT NULL,
  status ENUM('pending', 'completed', 'failed', 'reversed') DEFAULT 'completed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallet_tx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
  INDEX idx_reference (reference),
  INDEX idx_wallet_created (wallet_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. MARKETS TABLE
CREATE TABLE IF NOT EXISTS markets (
  id VARCHAR(20) PRIMARY KEY, -- 'm1', 'm2' ...
  name VARCHAR(120) NOT NULL,
  location VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  image_url TEXT NOT NULL,
  description TEXT NOT NULL,
  rating DECIMAL(3,2) DEFAULT 4.80,
  sellers_count INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_market_state (state),
  INDEX idx_market_city (city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS products (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  image_url TEXT NOT NULL,
  images_json JSON NULL,
  video_url TEXT NULL,
  market_id VARCHAR(20) NULL,
  market_name VARCHAR(150) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  seller_name VARCHAR(120) NOT NULL,
  stock INT UNSIGNED DEFAULT 1,
  \`condition\` VARCHAR(50) DEFAULT 'New',
  units_sold INT UNSIGNED DEFAULT 0,
  is_verified TINYINT(1) DEFAULT 0,
  is_premium_seller TINYINT(1) DEFAULT 0,
  is_genesis_member TINYINT(1) DEFAULT 0,
  is_paused TINYINT(1) DEFAULT 0,
  allow_resellers TINYINT(1) DEFAULT 0,
  reseller_commission_pct DECIMAL(5,2) DEFAULT 10.00,
  include_delivery_fee TINYINT(1) DEFAULT 0,
  estimated_delivery_fee DECIMAL(10,2) DEFAULT 1500.00,
  sizes JSON NULL,
  colors JSON NULL,
  variants JSON NULL,
  street_name VARCHAR(150) NULL,
  lga VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_products_market FOREIGN KEY (market_id) REFERENCES markets(id) ON DELETE SET NULL,
  INDEX idx_category (category),
  INDEX idx_seller (seller_id),
  INDEX idx_market (market_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. ORDERS & ESCROW STATE TABLE
CREATE TABLE IF NOT EXISTS orders (
  id CHAR(36) PRIMARY KEY,
  order_number VARCHAR(30) UNIQUE NOT NULL,
  buyer_id CHAR(36) NOT NULL,
  buyer_name VARCHAR(120) NOT NULL,
  buyer_phone VARCHAR(25) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  subtotal_amount DECIMAL(12,2) NOT NULL,
  delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 1500.00,
  delivery_fee_paid_by VARCHAR(10) DEFAULT 'buyer',
  escrow_protection_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL,
  status ENUM(
    'pending_payment',
    'payment_held_in_escrow',
    'merchant_accepted',
    'in_transit',
    'delivered_pending_inspection',
    'completed_funds_released',
    'disputed',
    'dispute_resolved',
    'refunded_to_buyer',
    'cancelled'
  ) DEFAULT 'payment_held_in_escrow',
  delivery_address TEXT NOT NULL,
  delivery_option VARCHAR(30) DEFAULT 'standard',
  buyer_otp_code VARCHAR(6) NOT NULL, -- 4-digit code for rider handoff
  escrow_paid_at TIMESTAMP NULL, -- Timestamp when escrow payment was captured
  dispatch_deadline_at TIMESTAMP NULL, -- 48-hour seller dispatch deadline
  inspection_period_hours INT UNSIGNED DEFAULT 48,
  inspection_expires_at TIMESTAMP NULL,
  reseller_id CHAR(36) NULL,
  reseller_commission_amount DECIMAL(10,2) DEFAULT 0.00,
  reseller_commission_status VARCHAR(20) DEFAULT 'pending',
  courier_agent_id CHAR(36) NULL,
  dispute_reason TEXT NULL,
  dispute_description TEXT NULL,
  dispute_image_url TEXT NULL,
  dispute_resolution VARCHAR(30) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
  CONSTRAINT fk_orders_seller FOREIGN KEY (seller_id) REFERENCES users(id),
  CONSTRAINT fk_orders_reseller FOREIGN KEY (reseller_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_order_number (order_number),
  INDEX idx_orders_status (status),
  INDEX idx_orders_buyer (buyer_id),
  INDEX idx_orders_seller (seller_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. ORDER ITEMS
CREATE TABLE IF NOT EXISTS order_items (
  id CHAR(36) PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(12,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  selected_size VARCHAR(50) NULL,
  selected_color VARCHAR(50) NULL,
  selected_variants JSON NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. PAY SMALL SMALL (PSS) INSTALLMENT CONTRACTS
CREATE TABLE IF NOT EXISTS pss_plans (
  id CHAR(36) PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  deposit_amount DECIMAL(12,2) NOT NULL,
  remaining_balance DECIMAL(12,2) NOT NULL,
  installments_count INT UNSIGNED DEFAULT 4,
  installments_paid INT UNSIGNED DEFAULT 1,
  next_due_date DATE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pss_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_pss_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_pss_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. BILLBOARD & SPONSORED ADS CAMPAIGNS
CREATE TABLE IF NOT EXISTS billboard_campaigns (
  id CHAR(36) PRIMARY KEY,
  type ENUM('product', 'brand') NOT NULL,
  user_id CHAR(36) NOT NULL,
  user_name VARCHAR(120) NOT NULL,
  status ENUM('draft', 'pending_review', 'approved', 'scheduled', 'active', 'paused', 'completed', 'rejected') DEFAULT 'pending_review',
  duration_days INT UNSIGNED NOT NULL, -- 7, 14, 30
  price DECIMAL(12,2) NOT NULL,
  product_id CHAR(36) NULL,
  brand_name VARCHAR(150) NULL,
  headline VARCHAR(200) NULL,
  creative_url TEXT NULL,
  destination_url TEXT NULL,
  call_to_action VARCHAR(50) NULL,
  impressions INT UNSIGNED DEFAULT 0,
  clicks INT UNSIGNED DEFAULT 0,
  spend DECIMAL(12,2) DEFAULT 0.00,
  start_date TIMESTAMP NULL,
  end_date TIMESTAMP NULL,
  order_index INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_billboard_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_billboard_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  INDEX idx_billboard_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. BUSINESS & COURIER VERIFICATIONS
CREATE TABLE IF NOT EXISTS business_verifications (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  seller_name VARCHAR(120) NOT NULL,
  business_location TEXT NOT NULL,
  business_phone VARCHAR(25) NOT NULL,
  shop_photo_url TEXT NOT NULL,
  selfie_url TEXT NOT NULL,
  cac_certificate_url TEXT NULL,
  status ENUM('unverified', 'pending', 'approved', 'rejected') DEFAULT 'pending',
  rejection_reason TEXT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_business_verif_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_biz_verif_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS courier_verifications (
  id CHAR(36) PRIMARY KEY,
  courier_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  vehicle_type VARCHAR(50) NOT NULL,
  assigned_market VARCHAR(100) NOT NULL,
  government_id_type VARCHAR(50) NOT NULL,
  government_id_urls JSON NOT NULL,
  selfie_url TEXT NOT NULL,
  status ENUM('unverified', 'pending', 'approved', 'rejected') DEFAULT 'pending',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_courier_verif_user FOREIGN KEY (courier_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_courier_verif_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
\`\`\`

---

## 5. 256-Bit Escrow State Machine & ACID Transaction Rules (PHP / MySQL)

### State Lifecycle:
\`\`\`
[payment_held_in_escrow] 
    │
    ▼ (Merchant Accepts)
[merchant_accepted] 
    │
    ▼ (Assigned to Courier)
[in_transit] 
    │
    ▼ (Rider Delivers to Buyer)
[delivered_pending_inspection] ──(48-Hour Timer Starts)──┐
    │                                                     │
    ├──▶ [completed_funds_released] (Buyer Enters OTP     │ (If disputed)
    │     or 48-Hour Inspection Timer Expires)            ▼
    │                                                [disputed]
    │                                                     │
    ▼                                                     ├──▶ [refunded_to_buyer]
[Seller Wallet Credited Net + Reseller Split]             └──▶ [completed_funds_released]
\`\`\`

### Atomic Settlement Query (PHP PDO / MySQL InnoDB Transaction with Row-Level Locks):
\`\`\`sql
-- Set Transaction Isolation Level
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
START TRANSACTION;

-- 1. Lock Buyer, Seller, and Reseller Wallet Rows Exclusively
SELECT id, available_balance, escrow_balance FROM wallets WHERE user_id = :seller_id FOR UPDATE;
SELECT id, available_balance, escrow_balance FROM wallets WHERE user_id = :buyer_id FOR UPDATE;

-- 2. Validate OTP code match and update order status
UPDATE orders 
SET status = 'completed_funds_released', updated_at = CURRENT_TIMESTAMP
WHERE id = :order_id AND buyer_otp_code = :submitted_otp AND status = 'in_transit';

-- 3. Release Funds to Seller Available Balance
UPDATE wallets 
SET available_balance = available_balance + :seller_net_amount
WHERE user_id = :seller_id;

-- 4. Credit Reseller Commission (if applicable)
UPDATE wallets 
SET available_balance = available_balance + :reseller_commission_amount
WHERE user_id = :reseller_id;

-- 5. Record Immutable Financial Ledger Entries
INSERT INTO wallet_transactions (id, wallet_id, type, amount, reference, description, status)
VALUES 
  (UUID(), :seller_wallet_id, 'escrow_release', :seller_net_amount, :ref1, CONCAT('Escrow payout for Order #', :order_num), 'completed'),
  (UUID(), :reseller_wallet_id, 'earning', :reseller_commission_amount, :ref2, CONCAT('Reseller commission for Order #', :order_num), 'completed');

COMMIT;
\`\`\`

---

## 6. Exhaustive REST API Endpoints Specification (PHP / Laravel Architecture)

### Auth & Security
- \`POST /api/v1/auth/signup\` — Register with phone, email, name, password, and optional ref code.
- \`POST /api/v1/auth/verify-otp\` — Verifies 6-digit registration/reset code.
- \`POST /api/v1/auth/login\` — Authenticate and retrieve JWT Bearer token / Laravel Sanctum token.
- \`POST /api/v1/auth/pin/setup\` — Sets 4-digit Argon2id transaction PIN.
- \`POST /api/v1/auth/pin/verify\` — Validates 4-digit PIN with 3-strike lockout.

### Feed, Markets & Products
- \`GET /api/v1/feed\` — Paginated product feed with category filter, search query, and personalization affinity score.
- \`GET /api/v1/markets\` — List of 8 open-air markets with verified shop metrics.
- \`GET /api/v1/markets/{id}/shops\` — Merchant shop canopy cards and direct inventory.
- \`POST /api/v1/products\` — Create product listing with images, video, market assignment, variants, and reseller %.
- \`PUT /api/v1/products/{id}\` — Update listing details, condition, and pricing.
- \`PATCH /api/v1/products/{id}/toggle-pause\` — Pause or unpause product visibility.
- \`PATCH /api/v1/products/{id}/stock\` — Fast stock increment/decrement.

### Escrow Orders & Checkout
- \`POST /api/v1/orders/checkout\` — Authorizes order from wallet with 4-digit PIN; locks funds in escrow.
- \`POST /api/v1/orders/{id}/accept\` — Merchant accepts incoming order.
- \`POST /api/v1/orders/{id}/dispatch\` — Assigns waybill to courier partner.
- \`POST /api/v1/orders/{id}/verify-otp-release\` — Courier enters buyer's 4-digit OTP to complete delivery and release funds.
- \`POST /api/v1/orders/{id}/dispute\` — Buyer opens dispute, freezing escrow release for admin mediation.

### Admin Operations Endpoints
- \`POST /api/v1/admin/auth/login\` — Admin credential authentication.
- \`GET /api/v1/admin/overview\` — Global metrics and live websocket feed.
- \`POST /api/v1/admin/verifications/{id}/approve\` — Approves Trusted Seller CAC verification.
- \`POST /api/v1/admin/verifications/{id}/reject\` — Rejects verification with formal reason.
- \`POST /api/v1/admin/disputes/{id}/resolve\` — Adjudicates dispute (refund buyer vs release to seller).
- \`POST /api/v1/admin/orders/{id}/force-release\` — Override release of in-flight escrow funds to merchant.
- \`PATCH /api/v1/admin/users/{id}/toggle-status\` — Suspends or restores user accounts.
- \`POST /api/v1/admin/ads/billboard/{id}/approve\` — Approves pending billboard ad campaign.
- \`POST /api/v1/admin/couriers/{id}/approve\` — Approves delivery rider onboarding application.

### Direct Partner Bank Webhook Rails
- \`POST /api/v1/webhooks/partner-bank\` — Direct Bank BaaS NUBAN credit notification (validates SHA-512 HMAC / RSA bank signature and atomically credits wallet balance).
`;

export const PRODUCT_BUSINESS_PRD = `# Marketplaza: Complete Product & Business Requirements Document (PRD)

**Product Name:** Marketplaza  
**Mission:** Digitizing Africa's multi-billion dollar physical open-air markets through social video discovery, 256-bit escrow buyer protection, community reselling, and courier logistics.

---

## 1. Product Vision & Value Proposition

Traditional open-air markets across Africa (Balogun, Kurmi, Ariaria, Onitsha, Alaba, Wuse, New Benin, Oil Mill) account for over 80% of consumer retail volume but suffer from trust deficits, "payment before delivery" scams, traffic congestion, and fragmented logistics.

Marketplaza provides a modern, trusted digital gateway to these iconic markets:
- **Physical Shop Authenticity:** Verified merchant shops (#B-12) with Genesis Shield badges.
- **256-Bit Escrow Protection:** 100% money-back guarantee with 48-hour inspection countdowns.
- **Direct Bank-Powered Wallet:** Real CBN-regulated NUBANs issued directly by partner commercial banks and instant NIP clearing (no payment rails/intermediaries).
- **Social Video Discovery:** TikTok-style walkthrough clips and interactive carousels.
- **Pay Small Small (PSS):** 10% minimum deposit lock enabling installment milestones for high-ticket goods.
- **Community Reseller Network:** 10% commission engine enabling anyone to sell shop inventory via WhatsApp.

---

## 2. Target Personas & Core Workflows

1. **The Physical Shop Merchant (e.g. Mama Bose, Balogun Market):**
   - Digitizes physical inventory with phone photos and 15-second clips.
   - Accepts orders with verified buyer funds already locked in escrow.
   - Hands parcels to verified market couriers and receives instant wallet payouts upon OTP handoff.

2. **The Social Shopper (e.g. Chioma, Working Professional):**
   - Discovers authentic fabrics and groceries directly from source markets.
   - Buys with 1-click escrow protection or locks deals with 10% minimum PSS deposits.
   - Inspects goods upon delivery before giving the 4-digit OTP to the courier.

3. **The Community Reseller (e.g. Tunde, University Student):**
   - Generates customized referral links with optional price markup.
   - Posts directly to WhatsApp Status and earns automated commissions on delivered orders.

4. **The Verified Courier Rider (e.g. Chinedu, Lagos Island Logistics):**
   - Verifies government NIN ID and picks up waybills from market shops.
   - Inputs the buyer's 4-digit OTP upon doorstep delivery to trigger instant payouts.

5. **The Platform Administrator (Operations Console):**
   - Monitors live GMV, active escrow locks, and 2% platform fee allocations.
   - Adjudicates buyer-merchant disputes and audits CAC business verifications & courier NIN IDs.
   - Curates the physical market directory and manages the 3-tier advertising network.
`;
