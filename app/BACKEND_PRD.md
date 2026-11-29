# Marketplaza: Complete A-to-Z Head-to-Head Product Requirement Document (PRD) & Technical Architecture Specification

**Document Version:** 1.0.0 (Production Blueprint)  
**Target Systems:** Social Commerce Discovery, 256-Bit Bank-Grade Escrow Core, Fintech Ledger, Physical Market Mapping, Self-Serve Billboard Ads  
**Last Updated:** August 2026

---

## 1. Executive Summary & Product Architecture

**Marketplaza** is a Social Commerce & Fintech Super-App engineered for physical open-air African trade hubs (Alaba International, Balogun, Computer Village, Ariaria, Kurmi, Main Market Onitsha, Wuse) and modern digital consumers.

### The Three Core Engines:
1. **TikTok-Style Discovery & Social Commerce**: Vertical feed with full-screen media carousels (photos & short-form video), engagement telemetry (likes, shares, comments, dwell-time weighting), and physical merchant stall canopies.
2. **256-Bit Bank-Grade Escrow & Fintech Core**: Instant virtual dedicated NUBAN accounts (Wema/Moniepoint/Providus), 4-digit transaction PIN authorization, double-entry financial ledger, and atomic escrow state machines with 48-hour inspection countdowns.
3. **Monetization & Ecosystem Networks**: Native self-serve Billboard advertising banners, Genesis Shield seller verification badges, Reseller affiliate commission links, and Builder network equity/revenue splits.

---

## 2. System Entity-Relationship & Relational Database Schema (PostgreSQL)

```sql
-- EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS, IDENTITIES & KYC
CREATE TYPE user_role AS ENUM ('buyer', 'seller', 'builder', 'reseller', 'courier', 'admin');
CREATE TYPE verification_tier AS ENUM ('tier_0_unverified', 'tier_1_bvn', 'tier_2_nin', 'tier_3_cac_verified');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    avatar_url TEXT,
    role user_role DEFAULT 'buyer',
    verification_tier verification_tier DEFAULT 'tier_0_unverified',
    has_genesis_shield BOOLEAN DEFAULT FALSE,
    genesis_shield_expires_at TIMESTAMPTZ,
    transaction_pin_hash VARCHAR(255), -- Argon2id hash
    pin_attempts_failed INT DEFAULT 0,
    pin_locked_until TIMESTAMPTZ,
    bvn_hash VARCHAR(255),
    nin_hash VARCHAR(255),
    cac_rc_number VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. WALLETS & FINANCIAL ACCOUNTS
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICTED,
    currency VARCHAR(3) DEFAULT 'NGN',
    available_balance NUMERIC(15, 2) DEFAULT 0.00 CHECK (available_balance >= 0),
    escrow_locked_balance NUMERIC(15, 2) DEFAULT 0.00 CHECK (escrow_locked_balance >= 0),
    lifetime_earnings NUMERIC(15, 2) DEFAULT 0.00,
    virtual_account_bank_name VARCHAR(100), -- 'Wema Bank' / 'Moniepoint'
    virtual_account_number VARCHAR(20) UNIQUE,
    virtual_account_name VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. FINANCIAL DOUBLE-ENTRY LEDGER
CREATE TYPE transaction_type AS ENUM (
    'wallet_deposit', 
    'escrow_hold', 
    'escrow_release', 
    'escrow_refund', 
    'withdrawal_payout', 
    'billboard_ad_payment',
    'reseller_commission',
    'builder_dividend',
    'genesis_subscription',
    'platform_service_fee'
);
CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'failed', 'reversed');

CREATE TABLE ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference VARCHAR(100) UNIQUE NOT NULL,
    source_wallet_id UUID REFERENCES wallets(id),
    destination_wallet_id UUID REFERENCES wallets(id),
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    fee NUMERIC(15, 2) DEFAULT 0.00,
    type transaction_type NOT NULL,
    status transaction_status DEFAULT 'pending',
    idempotency_key VARCHAR(100) UNIQUE NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. PHYSICAL OPEN-AIR MARKETS & SHOPS
CREATE TABLE physical_markets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL, -- e.g. 'Balogun Market', 'Alaba International'
    state VARCHAR(50) NOT NULL,
    city VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    cover_image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id),
    market_id UUID REFERENCES physical_markets(id),
    name VARCHAR(150) NOT NULL,
    stall_number VARCHAR(50), -- e.g. 'Stall #B-12, Block 4'
    description TEXT,
    banner_url TEXT,
    logo_url TEXT,
    awning_color VARCHAR(20) DEFAULT '#FF6B00',
    rating_average NUMERIC(3, 2) DEFAULT 5.00,
    total_sales_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PRODUCTS & MULTIMEDIA
CREATE TYPE product_condition AS ENUM ('brand_new', 'open_box', 'refurbished', 'foreign_used');

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(15, 2) NOT NULL CHECK (price > 0),
    slash_price NUMERIC(15, 2),
    stock_quantity INT NOT NULL DEFAULT 1,
    condition product_condition DEFAULT 'brand_new',
    category VARCHAR(100) NOT NULL,
    tags TEXT[],
    views_count INT DEFAULT 0,
    likes_count INT DEFAULT 0,
    shares_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    reseller_commission_percent NUMERIC(5, 2) DEFAULT 10.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    media_type VARCHAR(10) NOT NULL, -- 'image' or 'video'
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    display_order INT DEFAULT 0,
    duration_seconds NUMERIC(5, 2)
);

-- 6. 256-BIT ESCROW ORDERS
CREATE TYPE escrow_order_status AS ENUM (
    'created',
    'payment_held_in_escrow',
    'courier_assigned',
    'in_transit',
    'delivered_pending_inspection',
    'inspection_accepted',
    'funds_released_to_seller',
    'disputed',
    'refunded_to_buyer'
);

CREATE TABLE escrow_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    buyer_id UUID NOT NULL REFERENCES users(id),
    seller_id UUID NOT NULL REFERENCES users(id),
    product_id UUID NOT NULL REFERENCES products(id),
    reseller_id UUID REFERENCES users(id),
    product_quantity INT DEFAULT 1,
    item_amount NUMERIC(15, 2) NOT NULL,
    delivery_fee NUMERIC(15, 2) DEFAULT 0.00,
    escrow_service_fee NUMERIC(15, 2) DEFAULT 0.00,
    reseller_commission_amount NUMERIC(15, 2) DEFAULT 0.00,
    total_amount NUMERIC(15, 2) NOT NULL,
    status escrow_order_status DEFAULT 'created',
    delivery_address TEXT NOT NULL,
    delivery_phone VARCHAR(20) NOT NULL,
    courier_id UUID REFERENCES users(id),
    courier_tracking_code VARCHAR(100),
    delivery_confirmation_otp VARCHAR(6),
    auto_release_deadline TIMESTAMPTZ, -- 48 hours post delivery
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. BILLBOARD ADVERTISING CAMPAIGNS
CREATE TYPE billboard_status AS ENUM ('draft', 'pending_payment', 'active', 'paused', 'expired');

CREATE TABLE billboard_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(150) NOT NULL,
    headline VARCHAR(255) NOT NULL,
    creative_url TEXT NOT NULL,
    target_product_id UUID REFERENCES products(id),
    target_url TEXT,
    budget_allocated NUMERIC(15, 2) NOT NULL,
    budget_spent NUMERIC(15, 2) DEFAULT 0.00,
    cost_per_impression NUMERIC(10, 4) NOT NULL,
    total_impressions_served INT DEFAULT 0,
    total_clicks INT DEFAULT 0,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    status billboard_status DEFAULT 'pending_payment',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 3. 256-Bit Bank-Grade Escrow State Machine & Concurrency Rules

```
                       [Order Created & Checkout Ingested]
                                        │
                                        ▼
                   [Validate 4-Digit Argon2 Transaction PIN]
                          │                           │
                   (Invalid PIN)                (Valid PIN)
                          ▼                           ▼
                 [Increment Failed Count]    [Check Available Balance >= Total]
                 (Lock @ 3 fails / 30 mins)          │
                                                     ▼
                                        [Atomic DB Serializable Transaction]
                                        1. wallets.available_balance -= Total
                                        2. wallets.escrow_locked_balance += Total
                                        3. ledger_transactions.insert(type: 'escrow_hold')
                                        4. escrow_orders.status = 'payment_held_in_escrow'
                                                     │
                                                     ▼
                                        [Seller Dispatches Courier]
                                        • Courier Assigned + Tracking code
                                        • escrow_orders.status = 'in_transit'
                                                     │
                                                     ▼
                                        [Courier Delivers + OTP Verified]
                                        • escrow_orders.status = 'delivered_pending_inspection'
                                        • auto_release_deadline = NOW() + INTERVAL '48 HOURS'
                                                     │
                             ┌───────────────────────┴───────────────────────┐
                             ▼                                               ▼
               [Buyer Confirms / 48h Timer]                         [Buyer Raises Dispute]
                             │                                               │
                             ▼                                               ▼
              [Atomic Settlement Release]                           [Admin Mediation Room]
              1. wallets.escrow_locked -= Total                              │
              2. seller_wallet.available += (Item - Fee - Comm)     ┌────────┴────────┐
              3. reseller_wallet.available += Comm                  ▼                 ▼
              4. platform_wallet.available += Fee             [Refund Buyer]   [Release to Seller]
              5. escrow_orders.status = 'funds_released_to_seller'
```

---

## 4. Complete REST & WebSocket API Specification

### A. Authentication, PIN Security & Profiles
* `POST /api/v1/auth/otp/request` — Request phone SMS code.
* `POST /api/v1/auth/otp/verify` — Validate OTP, return JWT tokens (`access_token`, `refresh_token`).
* `POST /api/v1/auth/pin/setup` — Save 4-digit PIN (Argon2id salted hash).
* `POST /api/v1/auth/pin/verify` — Authorize financial transaction (Rate limit: 3 attempts / 30m).
* `GET /api/v1/users/me` — Return user profile, KYC tier, wallet balances, and Genesis Shield.

### B. Algorithmic Feed & Social Interactions
* `GET /api/v1/feed/for-you?page=1&limit=10` — Curation algorithm ranking:
  $$\text{Score} = (\text{DwellTime} \times 0.4) + (\text{Likes} \times 0.2) + (\text{CategoryAffinity} \times 0.3) + (\text{GenesisBoost} \times 0.1)$$
* `POST /api/v1/products/:id/telemetry` — Ingest `{ type: 'dwell', ms: 4500 }`, `{ type: 'like' }`, `{ type: 'share' }`.
* `POST /api/v1/shops/:id/follow` — Toggle store subscription.

### C. Physical Markets, Stalls & Products
* `GET /api/v1/markets` — List all open-air markets with GPS coordinates and stall counts.
* `GET /api/v1/markets/:id/shops` — List merchant stalls inside a specific physical market.
* `GET /api/v1/shops/:id` — Stall storefront details, canopy awning, seller rating.
* `POST /api/v1/products` — Create listing with multiple image/video CDN links.
* `GET /api/v1/products/:id` — Single product details, condition, and seller guarantees.

### D. Fintech Wallets & Virtual Accounts
* `GET /api/v1/wallet` — Real-time available, escrow-locked, and total balances.
* `POST /api/v1/wallet/virtual-account/generate` — Provision dedicated NUBAN (Wema/Moniepoint).
* `POST /api/v1/wallet/withdraw` — Withdraw to external Nigerian commercial bank (requires PIN).
* `GET /api/v1/wallet/ledger` — Double-entry audit ledger with receipt metadata.

### E. 256-Bit Escrow Checkout & Dispute System
* `POST /api/v1/orders/checkout` — Lock funds into escrow, create order.
* `PATCH /api/v1/orders/:id/dispatch` — Seller sets courier & tracking code.
* `PATCH /api/v1/orders/:id/confirm-receipt` — Buyer releases escrow funds to seller.
* `POST /api/v1/orders/:id/dispute` — Buyer freezes escrow and triggers mediation review.

### F. Billboard Advertising & Partner Tiers
* `GET /api/v1/billboard/active` — Return top rotating banner campaigns.
* `POST /api/v1/billboard/create` — Setup CPM campaign and debit advertiser wallet.
* `POST /api/v1/partners/reseller/generate-link` — Create custom referral link with 10% commission.
* `POST /api/v1/partners/builder/join` — Register builder profile and track ecosystem equity.

---

## 5. Webhook Specifications & Third-Party Banking

### Virtual Account Deposit Webhook (`POST /api/v1/webhooks/banking`)
```json
{
  "event": "charge.success",
  "data": {
    "reference": "DEP_9847291847",
    "amount": 5000000,
    "currency": "NGN",
    "channel": "dedicated_nuban",
    "customer": {
      "account_number": "9023481234",
      "bank_name": "Wema Bank"
    }
  }
}
```
**Webhook Security:** Verify `X-Paystack-Signature` using `crypto.createHmac('sha512', SECRET_KEY)`.

---

## 6. Non-Functional & Security Requirements
1. **ACID Concurrency:** All wallet debit/credit and escrow mutations MUST run in `SERIALIZABLE` or `REPEATABLE READ` transactions with `SELECT ... FOR UPDATE` row locks.
2. **Idempotency:** Every mutation endpoint enforces an `Idempotency-Key` HTTP header.
3. **Data Protection:** Zero plain-text storage of BVN, NIN, Card CVV, or Transaction PINs.
4. **Feed Latency:** Media prefetching endpoints cached via Redis with `< 100ms` P95 response.
