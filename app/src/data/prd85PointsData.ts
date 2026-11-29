export interface PrdPoint {
  num: number;
  title: string;
  category: string;
  summary: string;
  details: string;
}

export const PRD_CATEGORIES = [
  'All 85 Points',
  'Vision & Structure (1-4)',
  'Auth & Onboarding (5-8)',
  'Discovery & Commerce (9-15)',
  'Seller Ecosystem (16-24)',
  'Advertising (25)',
  'Wallet & Ledger (26-30)',
  'Profile & Roles (31-38)',
  'Discovery & PSS (39-44)',
  'Admin System (45-60)',
  'Sandbox & Commissions (61-63)',
  'System Architecture (64-69)',
  'Security & Standards (70-77)',
  'Mobile UX & Roadmap (78-80)',
  'Rules & Principles (81-85)'
];

export const PRD_85_POINTS: PrdPoint[] = [
  {
    num: 1,
    title: "PRODUCT VISION",
    category: "Vision & Structure (1-4)",
    summary: "Commerce infrastructure for physical markets, trades and everyday businesses.",
    details: `Marketplaza is commerce infrastructure for the physical markets, trades and businesses powering everyday life.

**The application connects:**
\`People → Businesses → Shops → Markets → Products → Transactions → Earnings → Communities\`

The app is the user-facing layer. Underneath it is a system responsible for commerce, payments, wallets, orders, delivery, commissions, referrals, advertising, PSS, seller management, Partner networks, verification and administration.

> **Core Mandate:** The product must be built as a real transactional system, not a simulated marketplace.`
  },
  {
    num: 2,
    title: "PRIMARY PRODUCT STRUCTURE",
    category: "Vision & Structure (1-4)",
    summary: "Strict dual navigation hierarchy: Top Navigation and Main Bottom Navigation.",
    details: `### Top Navigation
The top navigation must always be:
\`FOR YOU | EXPLORE | TOP EARNERS | PSS\`

- **For You:** Default product discovery experience.
- **Explore:** Search and broader discovery.
- **Top Earners:** Verified earnings leaderboard.
- **PSS:** Pay Small Small marketplace.

### Main Navigation
\`HOME | MARKET | SELL | WALLET | PROFILE\`

- **Home:** Opens For You.
- **Market:** Physical market discovery.
- **Sell:** Seller tools and seller management.
- **Wallet:** Balance, earnings and financial activity.
- **Profile:** Account, orders, shop and additional roles.

### Global
- Notifications are accessible throughout the authenticated experience.`
  },
  {
    num: 3,
    title: "USER ROLES",
    category: "Vision & Structure (1-4)",
    summary: "System-supported user roles and permissions.",
    details: `The system must support:

- **Buyer:** Default account role.
- **Regular Seller:** Basic seller account with up to 3 active listings.
- **Premium Seller:** ₦5,000/month, up to 50 active listings and access to Premium features.
- **Trusted Seller:** A Premium Seller whose Business Verification has been approved.
- **Reseller:** Activated through Reseller Hub for eligible Resell & Earn products.
- **Partner:** Activated Partner who selects a business category and onboards sellers within that category.
- **Delivery Agent:** Approved user responsible for deliveries.
- **Admin:** Authorized platform administrator.

> **Explicit Rule:** Wholesale Seller is not part of the product.
> A user may have multiple applicable capabilities/roles where the business rules permit it.`
  },
  {
    num: 4,
    title: "ROLE & PERMISSION PRINCIPLE",
    category: "Vision & Structure (1-4)",
    summary: "Server-enforced role and permission boundaries across all protected APIs.",
    details: `Permissions must be enforced on the backend.
The frontend may hide unavailable features for usability, but hiding a button is not authorization.

**Every protected API must verify:**
\`User → Authentication → Role → Permission → Resource Ownership → Account Status\`

**Example:**
A Regular Seller must never be able to call an API directly to:
- create a 4th active listing
- access Premium Analytics
- submit Business Verification
- create a PSS product

The backend must reject unauthorized actions even if the frontend is bypassed.`
  },
  {
    num: 5,
    title: "SPLASH SCREEN",
    category: "Auth & Onboarding (5-8)",
    summary: "First app entry screen, initialization, session verification, and routing logic.",
    details: `The first screen displayed when the application opens.

### UI
- Marketplaza logo
- Brand animation/loading state

### System Actions
1. Initialize application.
2. Check authentication/session.
3. Load required public configuration.
4. Determine account status.
5. Route user.

### Routing
- **New user** → Create Account
- **Existing unauthenticated user** → Sign In
- **Authenticated user** → For You
- **Suspended/restricted user** → Appropriate account-status screen`
  },
  {
    num: 6,
    title: "CREATE ACCOUNT",
    category: "Auth & Onboarding (5-8)",
    summary: "Registration options, input fields, backend initialization, and strict validation.",
    details: `### Registration Options
- Continue with Google
- Continue with Email

### Email Registration
**Fields:**
- Full Name
- Email
- Password
- Confirm Password
- Referral Code, if applicable

### Backend Actions
On successful registration:
1. Create User.
2. Assign Buyer as default role.
3. Create wallet.
4. Create notification preferences.
5. Process valid referral relationship.
6. Create authenticated session.

### Validation
- Required fields
- Valid email
- Password requirements
- Duplicate account protection
- Referral validation

> **Critical Rule:** The client must not be trusted to assign roles, balances or commissions.`
  },
  {
    num: 7,
    title: "SIGN IN",
    category: "Auth & Onboarding (5-8)",
    summary: "Credential authentication, OAuth, rate limiting, and session security.",
    details: `### Fields
- Email
- Password

### Actions
- Sign In
- Continue with Google
- Forgot Password
- Create Account

### Requirements
- Secure authentication
- Server-side credential verification
- Rate limiting
- Secure session handling
- Failed login handling
- Redirect to For You after successful authentication`
  },
  {
    num: 8,
    title: "FORGOT PASSWORD",
    category: "Auth & Onboarding (5-8)",
    summary: "Tokenized password reset lifecycle and invalidation rules.",
    details: `### Flow
\`Email → Verification → New Password → Confirmation → Sign In\`

### Requirements
- Secure reset token
- Token expiration
- Password validation
- Previous reset token invalidation
- Rate limiting
- Success/failure states`
  },
  {
    num: 9,
    title: "FOR YOU",
    category: "Discovery & Commerce (9-15)",
    summary: "Default home feed, product card elements, and backend-driven state requirements.",
    details: `This is the default Home experience. The feed should provide a fast, visual product-discovery experience.

### Product Card
May display:
- Image/video
- Product name
- Price
- Seller
- Shop
- Market
- Like
- Save
- Share
- Follow
- Buy Now
- Resell & Earn where eligible

### Feed Requirements
- Backend-driven product feed
- Pagination/infinite scroll
- Product availability check
- Current price from backend
- Loading state
- Empty state
- Error state

> **Rule:** The client must not determine product price or availability.`
  },
  {
    num: 10,
    title: "PRODUCT DETAILS",
    category: "Discovery & Commerce (9-15)",
    summary: "Complete product metadata display, stock status verification, and ownership validation.",
    details: `### Display
- Product media
- Product name
- Price
- Description
- Seller
- Shop
- Market
- Stock
- Variants
- Delivery information
- Buy Now
- Resell & Earn where eligible
- Save
- Share

### Requirements
- Current product data retrieved from backend
- Seller ownership validated
- Stock status verified
- Disabled/unavailable products cannot be purchased`
  },
  {
    num: 11,
    title: "BUY NOW / CHECKOUT",
    category: "Discovery & Commerce (9-15)",
    summary: "End-to-end checkout flow, server-side price calculation, and payment idempotency.",
    details: `### Flow
\`Buy Now → Quantity → Variant → Delivery Option → Address → Payment Method → Order Summary → Confirm → Processing → Result\`

### Order Summary
- Product price
- Quantity
- Delivery fee
- Applicable fees
- Total

### Critical Rule
The final amount must be calculated and verified by the backend.
**The client must never be trusted for:**
- Product price
- Quantity price calculation
- Delivery fee
- Platform fee
- Total
- Stock

### Payment
\`Initiated → Processing → Successful / Failed\`
- Possible state: Pending
- Payment becomes successful only after verified payment-provider/backend confirmation.

### Idempotency
Payment and order creation must support idempotency to prevent duplicate orders or wallet deductions.`
  },
  {
    num: 12,
    title: "ORDER SYSTEM",
    category: "Discovery & Commerce (9-15)",
    summary: "Order state machine, timeline tracking, and comprehensive references.",
    details: `### Primary Order States
\`Created → Paid → New → Accepted → In Delivery → Completed\`

### Additional States
- Rejected
- Cancelled
- Disputed

### Order Record
Must contain appropriate references to:
- Buyer
- Seller
- Product
- Shop
- Market
- Order items
- Amount
- Payment
- Delivery
- Status
- Timeline
- Timestamps

> **Requirement:** Every state change must be recorded.`
  },
  {
    num: 13,
    title: "RESELL & EARN",
    category: "Discovery & Commerce (9-15)",
    summary: "Reseller activation flow, qualification rules, and server-controlled commission engine.",
    details: `Available only for eligible products.

### Flow
\`Resell & Earn → Information → Confirm → Activated\`

### Requirements
- Show applicable earning information
- Create reseller/product relationship
- Prevent duplicate activation
- Track qualifying transaction
- Generate commission only when qualifying conditions are met
- Protect against fraudulent/duplicate commission

> **Rule:** Commission calculation is controlled by backend.`
  },
  {
    num: 14,
    title: "MARKET",
    category: "Discovery & Commerce (9-15)",
    summary: "Physical commerce structure, geographic hierarchy, and market discovery.",
    details: `Market represents the physical commerce structure.

### Hierarchy
\`STATE → LGA → MARKET → SHOP → PRODUCT\`

### Market Discovery
- Search
- Browse
- State
- LGA
- Market
- Shops
- Products

### Market Page
**Display:**
- Market information
- Shops
- Products
- Search
- Filters

> **Rule:** Location relationships must come from the database.`
  },
  {
    num: 15,
    title: "SHOPS",
    category: "Discovery & Commerce (9-15)",
    summary: "Physical merchant shop profiles, storefront inventory, and relational rules.",
    details: `### Shop Discovery
Users can search and browse shops.

### Shop Page
**Display:**
- Shop name
- Seller
- Market
- Products
- Seller information
- Follow
- Buy

### Rules
- Every shop belongs to a seller.
- Every shop belongs to a market.
- Products belong to shops.
- Disabled shops cannot be publicly displayed.`
  },
  {
    num: 16,
    title: "SELL",
    category: "Seller Ecosystem (16-24)",
    summary: "Central seller hub and core merchant management functional areas.",
    details: `The Sell section provides seller activation and management.

### Sections
- Regular Seller Activation
- Premium Seller Activation
- Seller Dashboard
- List Item
- My Products
- Orders
- Analytics
- Run Ads
- Business Verification`
  },
  {
    num: 17,
    title: "REGULAR SELLER",
    category: "Seller Ecosystem (16-24)",
    summary: "Basic seller account capabilities, 3-listing cap, and access restrictions.",
    details: `### Activation
User becomes a Regular Seller.

### Capabilities
- Seller Dashboard
- Create/manage products
- Manage shop
- Receive orders
- Accept/reject orders
- Process orders
- Basic sales information

### Listing Limit
**Maximum 3 active listings.**

### Restrictions
Regular Seller cannot access:
- Analytics Dashboard
- Business Verification
- Trusted Seller badge
- PSS seller functionality

> **Rule:** The backend must enforce all restrictions.`
  },
  {
    num: 18,
    title: "PREMIUM SELLER",
    category: "Seller Ecosystem (16-24)",
    summary: "Paid tier subscription (₦5,000/mo), 50 active listings, badge, and advanced tools.",
    details: `### Subscription
**₦5,000/month**

### Capabilities
Everything available to Regular Seller plus:
- Maximum 50 active listings
- Premium Seller badge
- Business Verification
- Seller Analytics
- PSS access

### Activation
\`Payment → Backend Verification → Premium Activation\`
- Premium status must be stored server-side.
- The client cannot simply mark an account as Premium.

### Subscription Tracking
The system must track:
- Start date
- Expiry date
- Status
- Payment reference
- Renewal/expiration state`
  },
  {
    num: 19,
    title: "SELLER DASHBOARD",
    category: "Seller Ecosystem (16-24)",
    summary: "Dashboard views for Regular and Premium sellers with permission gating.",
    details: `### Regular Seller Dashboard
**Display:**
- Sales
- Orders
- Products
- Shop
- Seller information
- Basic sales information

### Premium Seller Dashboard
Everything above plus:
- Analytics
- Business Verification
- Verification status
- Premium status
- PSS

### Dashboard Navigation
\`Overview | Products | Orders | Analytics | Shop | Verification | PSS\`

> **Rule:** Premium-only sections must be permission-protected.`
  },
  {
    num: 20,
    title: "LIST ITEM",
    category: "Seller Ecosystem (16-24)",
    summary: "Product publishing schema, variant support, validation, and listing limits.",
    details: `### Fields
- Product name
- Category
- Subcategory
- Description
- Price
- Stock
- Images
- Video where supported
- State
- LGA
- Market
- Shop
- Delivery information
- Variants
- Resell & Earn configuration where applicable

### Flow
\`List Item → Enter Information → Preview → Publish → Success\`

### Validation
- Required fields
- Valid category
- Valid market
- Valid shop
- Valid price
- Valid stock
- Seller ownership

### Listing Limits
- **Regular:** 3 active listings
- **Premium:** 50 active listings

> **Rule:** Limits must be enforced server-side.`
  },
  {
    num: 21,
    title: "MY PRODUCTS",
    category: "Seller Ecosystem (16-24)",
    summary: "Inventory state handling, stock actions, and audit logging of product changes.",
    details: `### Product States
- Active
- Out of Stock
- Paused
- Pending
- Rejected

### Actions
- View
- Edit
- Change price
- Update stock
- Restock
- Pause
- Unpublish
- Delete where permitted

### Requirements
- Sellers can only modify products they own.
- Important product changes must be audit logged.`
  },
  {
    num: 22,
    title: "SELLER ORDERS",
    category: "Seller Ecosystem (16-24)",
    summary: "Merchant order fulfillment, timeline visibility, and status transitions.",
    details: `### Display
- Order ID
- Buyer
- Product
- Quantity
- Amount
- Payment status
- Delivery information
- Order status
- Timeline

### Seller Actions
- Accept
- Reject
- Process
- Mark ready for delivery
- Update permitted delivery status

> **Rule:** All state changes are validated server-side.`
  },
  {
    num: 23,
    title: "SELLER ANALYTICS",
    category: "Seller Ecosystem (16-24)",
    summary: "Premium seller telemetry, verified platform records, and ownership protection.",
    details: `> **Access:** Premium Seller only.

### Metrics
- Sales
- GMV
- Orders
- Product performance
- Sales trends
- Top products
- Earnings
- Other approved metrics

### Requirements
- Analytics must be generated from verified platform records.
- A seller can only access their own analytics.`
  },
  {
    num: 24,
    title: "BUSINESS VERIFICATION",
    category: "Seller Ecosystem (16-24)",
    summary: "Document submission, admin review, and unlocking the Trusted Seller badge.",
    details: `> **Access:** Premium Seller only.

### Flow
\`Business Verification → Submit Information/Documents → Pending → Admin Review → Approved / Rejected\`

### Approval
Successful approval grants:
**Trusted Seller Badge**

### Important Business Rule
Trusted Seller is not a separate paid activation.
\`Premium Seller + Approved Business Verification = Trusted Seller\`

### Requirements
- Premium permission required
- Secure document handling
- Admin approval/rejection
- Status tracking
- Audit trail`
  },
  {
    num: 25,
    title: "RUN ADS",
    category: "Advertising (25)",
    summary: "Native ads channels: Sponsored (CPC=₦20), Billboard (max 10), and Off-site.",
    details: `Advertising charges are deducted from the user's wallet.

### Sell • Sponsored
Sponsored Product CPC = **₦20**

### Brand • Billboard
- Maximum 10 active billboards
- Default display duration = **5 seconds**

### Reach • Off-site
Approved external/off-platform promotion.

### My Ads Display
- Active
- Paused
- Completed
- Spend
- Performance
- Status

### Rules
- Wallet balance verified server-side
- Advertising charges recorded
- Ad approval controlled by Admin
- No ad spend can exceed authorized balance
- Ad activity logged`
  },
  {
    num: 26,
    title: "WALLET",
    category: "Wallet & Ledger (26-30)",
    summary: "Fintech balance hub, PIN authorization, and double-entry ledger architecture.",
    details: `### Wallet Home Display
- Available balance
- Earnings
- Transaction history
- Fund Wallet
- Withdraw
- Wallet PIN
- Change PIN

> **Core Requirement:** The wallet must use a ledger-based architecture.`
  },
  {
    num: 27,
    title: "WALLET LEDGER",
    category: "Wallet & Ledger (26-30)",
    summary: "Strict double-entry ledger logging for every balance mutation in the system.",
    details: `Every financial movement must generate a ledger record.

### Examples:
- Wallet funding
- Withdrawal
- Purchase
- Earnings
- Commission
- Advertising
- Premium activation
- Reseller activation
- Partner activation
- Refund
- Other approved financial events

### Each transaction should have:
- Unique reference
- Type
- Amount
- Status
- Source
- Destination where applicable
- Timestamp
- Related entity/transaction`
  },
  {
    num: 28,
    title: "CHANGE WALLET PIN",
    category: "Wallet & Ledger (26-30)",
    summary: "Secure PIN update lifecycle, rate limiting, and salted hash storage.",
    details: `### Flow
\`Current PIN → New PIN → Confirm → Success\`

### Rules
- Verify current PIN
- Securely store PIN
- Never store plain-text PIN
- Rate-limit attempts`
  },
  {
    num: 29,
    title: "FUND WALLET",
    category: "Wallet & Ledger (26-30)",
    summary: "Inbound balance funding, verified provider integration, and credit prevention.",
    details: `### Flow
\`Fund Wallet → Amount → Payment Method → Confirm → Processing → Success / Failure\`

### Rules
- Payment provider integration
- Backend verification
- Credit wallet only after verified payment
- Failed payment must not credit wallet
- Ledger entry created
- Duplicate credit prevented`
  },
  {
    num: 30,
    title: "WITHDRAW",
    category: "Wallet & Ledger (26-30)",
    summary: "Outbound transfer processing, recipient validation, and PIN authentication.",
    details: `### Flow
\`Withdraw → Amount → Recipient/Bank Details → Confirm Recipient → PIN → Processing → Success / Failure\`

### Rules
- Verify available balance
- Verify recipient
- Require Wallet PIN
- Process server-side
- Prevent duplicate withdrawal
- Create ledger record
- Track withdrawal status`
  },
  {
    num: 31,
    title: "PROFILE",
    category: "Profile & Roles (31-38)",
    summary: "Central user profile hub, orders, shop management, and role dashboards.",
    details: `### Sections
- My Orders
- Saved Favorites
- My Shop
- Reseller Hub
- Delivery Agent
- Partner
- Partner Dashboard
- Platform Settings
- Help & Support
- Sign Out`
  },
  {
    num: 32,
    title: "MY ORDERS",
    category: "Profile & Roles (31-38)",
    summary: "Order history filters, full order breakdown, and delivery timeline inspection.",
    details: `### Filters
- All
- Active
- Completed
- Cancelled
- Disputed

### Order Details
- Order ID
- Product
- Seller
- Shop
- Amount
- Payment
- Delivery
- Status
- Timeline`
  },
  {
    num: 33,
    title: "SAVED FAVORITES",
    category: "Profile & Roles (31-38)",
    summary: "Bookmarked products, user sync, and deleted item graceful handling.",
    details: `Users can save/unsave products.

### Requirements
- Save product
- Remove product
- Display saved products
- Handle unavailable/deleted products
- Sync with account`
  },
  {
    num: 34,
    title: "MY SHOP",
    category: "Profile & Roles (31-38)",
    summary: "Seller storefront management, market association, and visibility controls.",
    details: `Available to sellers.

### Display
- Shop name
- Seller
- Market
- Products
- Shop information
- Shop status

> **Rule:** Seller can manage permitted shop information.`
  },
  {
    num: 35,
    title: "RESELLER HUB",
    category: "Profile & Roles (31-38)",
    summary: "Reseller activation (₦10,000), 50% activation commission, and catalog discovery.",
    details: `### Activation
**₦10,000**

### Capabilities
- Eligible product discovery
- Resell & Earn activation
- Active resells
- Commission tracking
- Reseller earnings
- Activity history

### Activation Commission
Current reseller activation commission:
**50%**

> **Rule:** The exact recipient and qualifying relationship must be determined by the referral/commission rules stored by the backend.`
  },
  {
    num: 36,
    title: "DELIVERY AGENT",
    category: "Profile & Roles (31-38)",
    summary: "Courier onboarding, verification, dispatch state transitions, and earnings.",
    details: `### Onboarding
\`Apply → Information → Verification → Submit → Review → Approved / Rejected\`

### Information
- Personal details
- Contact information
- Required delivery information/documents
- Other Admin-approved requirements

### Approved Agent Can:
- Receive assignments
- View delivery details
- Accept assignments
- Update delivery status
- View completed deliveries
- View relevant earnings

### Delivery States
\`Assigned → Accepted → Picked Up → In Delivery → Delivered\`

**Additional:**
- Failed
- Returned`
  },
  {
    num: 37,
    title: "PARTNER",
    category: "Profile & Roles (31-38)",
    summary: "Business category onboarding, 50% activation commission, and partner role flow.",
    details: `Partner is a business onboarding and earning role.

### Activation
Current Partner activation commission:
**50%**

### Partner Flow
\`Partner Activation → Select Business Category → Partner Dashboard\`

### Categories Examples:
- Fashion
- Food
- Electronics
- Beauty
- Household
- Other Admin-approved categories

> **Rule:** The selected category determines the seller category the Partner focuses on onboarding.`
  },
  {
    num: 38,
    title: "PARTNER DASHBOARD",
    category: "Profile & Roles (31-38)",
    summary: "Partner network analytics, Seller GMV tracking, Rank 1 to 7, and rewards.",
    details: `### Navigation
\`Overview | My Network | Seller GMV | Commission | Rank | Analytics\`

### Overview Display:
- Selected business category
- Sellers onboarded
- Seller GMV
- Total Partner GMV
- Commission
- Current rank
- Next rank

### My Network Display:
- Sellers onboarded
- Seller status
- Individual Seller GMV
- Performance

### Seller GMV
Track GMV generated by sellers onboarded by the Partner.

### Partner GMV
Partner GMV is calculated from qualifying Seller GMV generated by the Partner's onboarded sellers.

### Rank
**Ranks:**
\`1 → 2 → 3 → 4 → 5 → 6 → 7\`

> **Rule:** Rank thresholds and rewards are configurable by Admin.`
  },
  {
    num: 39,
    title: "EXPLORE",
    category: "Discovery & PSS (39-44)",
    summary: "Comprehensive cross-entity search, faceted filters, and server-side sorting.",
    details: `Explore provides broader discovery.

### Search
- Products
- Categories
- Markets
- Shops
- Sellers

### Filters
- Category
- Price
- Market
- Location
- Seller
- Other approved filters

### Sorting
- Relevant
- Newest
- Price
- Popularity
- Other approved options

> **Rule:** Search and filtering should be server-side for large datasets.`
  },
  {
    num: 40,
    title: "TOP EARNERS",
    category: "Discovery & PSS (39-44)",
    summary: "Dedicated top navigation leaderboard powered by verified wallet earnings.",
    details: `Top Earners is a dedicated top-navigation destination.

### Navigation
\`For You | Explore | Top Earners | PSS\`

### Ranking Basis
**Verified wallet earnings.**

### Display
- Rank
- User
- Verified earnings
- Profile

### Filters
- Time period
- Other approved filters

### Rules
- Only verified earnings count
- Ranking calculated by backend
- Users cannot manually alter earnings
- Apply appropriate privacy rules`
  },
  {
    num: 41,
    title: "PSS — PAY SMALL SMALL",
    category: "Discovery & PSS (39-44)",
    summary: "Installment commerce, Premium Seller exclusivity, and solo/group plans.",
    details: `PSS is a dedicated top-navigation destination.

### Top Navigation
\`For You | Explore | Top Earners | PSS\`
PSS may also appear on eligible product cards.

### Seller Access
- Only Premium Sellers can offer/create PSS products.
- Regular Sellers cannot access PSS seller functionality.

### PSS Marketplace
**Display:**
- Product
- Total price
- PSS option
- Plan information

### Supported Plans:
- Solo plans
- Group plans`
  },
  {
    num: 42,
    title: "PSS PLAN",
    category: "Discovery & PSS (39-44)",
    summary: "Customer installment plan tracker, milestones, and payment schedule.",
    details: `### View My PSS Plan
**Display:**
- Product
- Total amount
- Amount paid
- Remaining amount
- Payment schedule
- Next payment
- Payment history
- Plan status`
  },
  {
    num: 43,
    title: "PSS INSTALLMENT PAYMENT",
    category: "Discovery & PSS (39-44)",
    summary: "Installment execution, server balance calculation, and duplicate prevention.",
    details: `### Flow
\`PSS Plan → Pay Installment → Amount → Payment Method → Confirmation → Processing → Success / Failure\`

### Requirements
- Track total paid
- Calculate remaining balance server-side
- Record payment history
- Verify each payment
- Update plan status
- Prevent duplicate payment

> **Rule:** Final product/order completion must follow the approved PSS business rules.`
  },
  {
    num: 44,
    title: "NOTIFICATIONS",
    category: "Discovery & PSS (39-44)",
    summary: "Global event notifications, deep links, and backend-triggered alerts.",
    details: `Notifications must be available globally.

### Types
- Orders
- Payments
- Wallet
- Earnings
- Commissions
- Product alerts
- Restock alerts
- Followers
- Verification
- Trusted Seller
- PSS
- Advertising
- Partner
- Reseller
- Delivery
- System announcements

### Requirements
- Read/unread state
- Notification history
- Deep links
- Backend-generated financial/order notifications`
  },
  {
    num: 45,
    title: "ADMIN SYSTEM",
    category: "Admin System (45-60)",
    summary: "Isolated enterprise operations environment with 15 governance tabs.",
    details: `Admin is a separate secure application/environment.

### Admin Navigation
\`Overview | Payday | Ads | Partners & Ranking | Users | Sellers | Products | Orders | Escrow & Disputes | Revenue | Delivery Agents | Markets | Location | Categories | Sandbox\``
  },
  {
    num: 46,
    title: "ADMIN LOGIN",
    category: "Admin System (45-60)",
    summary: "Admin credential authentication, RBAC authorization, and audit logging.",
    details: `### Requirements
- Secure authentication
- Admin session
- Admin RBAC
- Logout
- Rate limiting
- Audit logging`
  },
  {
    num: 47,
    title: "ADMIN OVERVIEW",
    category: "Admin System (45-60)",
    summary: "Real-time platform-wide telemetry, financial metrics, and operational health.",
    details: `### Display Platform-Wide Metrics:
- Users
- Sellers
- Products
- Orders
- Transactions
- Revenue
- Wallet activity
- Ads
- PSS
- Delivery
- Disputes
- Commissions`
  },
  {
    num: 48,
    title: "ADMIN PAYDAY",
    category: "Admin System (45-60)",
    summary: "Automated & manual payout batching, idempotent execution, and toggle control.",
    details: `### Controls
Payday ON/OFF toggle

### Display
- Pending payouts
- Processed payouts
- Failed payouts
- Total payout amount
- Payout records

### Requirements
- Idempotent payout processing
- Prevent duplicate payouts
- Record every payout
- Handle failures
- Audit all Payday actions`
  },
  {
    num: 49,
    title: "ADMIN ADS",
    category: "Admin System (45-60)",
    summary: "Ad approval moderation, billboard review, CPC configuration, and spend analytics.",
    details: `### Admin can:
- Review ads
- Approve/reject ads
- Pause ads
- Manage sponsored products
- Manage billboards
- View ad spend
- View performance
- Configure approved advertising settings`
  },
  {
    num: 50,
    title: "ADMIN PARTNER & RANKING",
    category: "Admin System (45-60)",
    summary: "Dynamic partner tier thresholds, rewards configuration, and commission rules.",
    details: `### Admin can manage:
- Partner categories
- Sellers onboarded
- Seller GMV
- Partner GMV
- Partner ranks
- Rank thresholds
- Rank rewards
- Commission rules
- Partner status

> **Important Rule:** Partner rank thresholds and rewards must be configurable from Admin and not permanently hard-coded into the application.`
  },
  {
    num: 51,
    title: "ADMIN USERS",
    category: "Admin System (45-60)",
    summary: "User management, profile inspection, role assignment, and account sanctions.",
    details: `### Admin can:
- Search users
- View profiles
- View roles
- View activity
- View status
- Restrict accounts
- Suspend accounts where authorized`
  },
  {
    num: 52,
    title: "ADMIN SELLERS",
    category: "Admin System (45-60)",
    summary: "Merchant oversight, tier verification, and Business Verification adjudication.",
    details: `### Admin can:
- Search sellers
- View seller details
- View seller tier
- View products
- View orders
- View Premium status
- View verification status
- Approve/reject Business Verification`
  },
  {
    num: 53,
    title: "ADMIN PRODUCTS",
    category: "Admin System (45-60)",
    summary: "Product moderation, catalog filtering, compliance disable, and seller tracking.",
    details: `### Admin can:
- Search products
- Review products
- Approve/reject where required
- Disable products
- View seller
- View activity`
  },
  {
    num: 54,
    title: "ADMIN ORDERS",
    category: "Admin System (45-60)",
    summary: "Global order lookup, detailed lifecycle inspect, and authorized interventions.",
    details: `### Admin can inspect:
- Order ID
- Buyer
- Seller
- Product
- Amount
- Payment
- Delivery
- Status
- Full timeline

> **Rule:** Authorized admins may perform approved interventions. Every intervention must be audit logged.`
  },
  {
    num: 55,
    title: "ESCROW & DISPUTES",
    category: "Admin System (45-60)",
    summary: "Custody oversight, dispute adjudication, release/refund commands, and audit trail.",
    details: `### Escrow Display:
- Active escrow
- Released escrow
- Disputed escrow

### Disputes Display:
- Buyer
- Seller
- Transaction
- Amount
- Reason
- Evidence
- Timeline
- Status

### Admin Actions:
- Review
- Resolve
- Release
- Refund
- Escalate

> **Rule:** All financial actions require authorization and audit logging.`
  },
  {
    num: 56,
    title: "REVENUE OVERVIEW",
    category: "Admin System (45-60)",
    summary: "Gross platform revenues, ad monetization, subscription splits, and 0.5% fee.",
    details: `### Display:
- Platform transaction fees
- Advertising revenue
- Activation revenue
- Premium subscription revenue
- Other approved revenue
- Transaction volume

### Current Platform Transaction Fee:
**0.5% per trade**

> **Rule:** The fee must be configurable where appropriate rather than hard-coded throughout the application.`
  },
  {
    num: 57,
    title: "ADMIN DELIVERY AGENTS",
    category: "Admin System (45-60)",
    summary: "Courier application review, KYC verification, suspension, and performance audit.",
    details: `### Admin can:
- Review applications
- Review verification
- Approve/reject
- Suspend
- View activity
- View performance`
  },
  {
    num: 58,
    title: "ADMIN MARKETS",
    category: "Admin System (45-60)",
    summary: "Physical market management, creation, updates, and associated shop directories.",
    details: `### Admin can:
- Create markets
- Edit markets
- Disable markets
- Manage market information
- View shops within markets`
  },
  {
    num: 59,
    title: "ADMIN LOCATION",
    category: "Admin System (45-60)",
    summary: "Geographic schema (State → LGA → Market) and database-driven locations.",
    details: `### Hierarchy
\`State → LGA → Market\`

### Admin can:
- Add State
- Add LGA
- Edit State/LGA
- Add Market
- Assign Market to LGA
- Disable locations

> **Rule:** Location data must be database-driven.`
  },
  {
    num: 60,
    title: "ADMIN CATEGORIES",
    category: "Admin System (45-60)",
    summary: "Catalog taxonomies, subcategories, display sequencing, and product mappings.",
    details: `### Admin can manage:
- Categories
- Subcategories
- Status
- Display order
- Product associations

> **Rule:** Categories must be database-driven.`
  },
  {
    num: 61,
    title: "SANDBOX",
    category: "Sandbox & Commissions (61-63)",
    summary: "Isolated simulation environment with zero production leakage guarantee.",
    details: `Sandbox must be isolated from production.

### Admin can simulate:
- Users
- Sellers
- Products
- Orders
- Payments
- Wallet transactions
- Escrow
- Disputes
- Commissions
- Payday
- Ads
- PSS
- Reseller
- Partner
- Delivery

### Absolute Rule
**Sandbox must never affect:**
- Production users
- Production balances
- Production orders
- Production transactions
- Production commissions
- Production payouts
- Production data`
  },
  {
    num: 62,
    title: "REFERRAL SYSTEM",
    category: "Sandbox & Commissions (61-63)",
    summary: "Referral attribution, anti-self-referral protection, and qualifying milestones.",
    details: `### The referral system must store:
- Referrer
- Referred user
- Referral type
- Qualifying event
- Commission
- Status
- Timestamp

### Rules:
- Prevent duplicate attribution
- Prevent prohibited self-referrals
- Track qualifying events
- Generate commission only after qualifying conditions
- Protect against manipulation`
  },
  {
    num: 63,
    title: "COMMISSION SYSTEM",
    category: "Sandbox & Commissions (61-63)",
    summary: "6 supported commission types, immutable ledger records, and auditability.",
    details: `### Supported Commission Types:
- Seller Referral
- Buyer Referral
- Reseller Activation
- Premium Activation
- Partner Activation
- Resell & Earn

### Each commission record should contain:
- Recipient
- Source/referrer
- Type
- Qualifying event
- Related transaction
- Amount
- Status
- Reference
- Timestamp

### Rules:
- Calculate server-side
- Prevent duplicates
- Support reversal where required
- Maintain audit trail`
  },
  {
    num: 64,
    title: "FINANCIAL ARCHITECTURE",
    category: "System Architecture (64-69)",
    summary: "Backend single source of truth; zero client-side financial trust.",
    details: `The backend is the single source of truth for all financial data.

**The client must never determine:**
- Wallet balance
- Product price
- Final order total
- Delivery fee
- Platform fee
- Commission
- Premium status
- Payment success
- Withdrawal approval
- Payout status

> **Rule:** Every financial movement must be recorded in the ledger.`
  },
  {
    num: 65,
    title: "PAYMENT ARCHITECTURE",
    category: "System Architecture (64-69)",
    summary: "Payment data schema, provider verification, and lifecycle states.",
    details: `### Every payment must have:
- Unique reference
- User
- Amount
- Currency
- Purpose
- Related entity
- Provider reference
- Status
- Timestamp

### Payment Lifecycle:
\`Initiated → Processing → Successful / Failed\`
*(Possible: Pending)*

> **Mandate:** Never credit a wallet, release funds or finalize a financial event based solely on frontend confirmation.`
  },
  {
    num: 66,
    title: "ORDER ARCHITECTURE",
    category: "System Architecture (64-69)",
    summary: "Relational order model connecting buyer, seller, shop, market, and payment.",
    details: `### Order must connect relevant:
- Buyer
- Seller
- Shop
- Market
- Product
- Payment
- Delivery
- Amount
- Status
- Timeline

> **Rule:** Every order state transition must be recorded.`
  },
  {
    num: 67,
    title: "ESCROW ARCHITECTURE",
    category: "System Architecture (64-69)",
    summary: "Atomic escrow pipeline, fulfillment milestones, release, and refund conditions.",
    details: `### Where escrow applies:
\`Payment → Escrow → Fulfillment → Completion → Release\`

Disputed orders can prevent release.

### Release / refund actions must:
- Be authorized
- Update ledger
- Update escrow
- Update order
- Create audit log`
  },
  {
    num: 68,
    title: "DATABASE MODEL",
    category: "System Architecture (64-69)",
    summary: "Minimum supported entities across Identity, Commerce, Location, and Finance.",
    details: `At minimum, the system should support these entities:

### Identity
- Users
- Roles
- Permissions
- Admin Users

### Commerce
- Sellers
- Shops
- Products
- Categories
- Orders
- Order Items

### Location
- States
- LGAs
- Markets

### Finance
- Wallets
- Wallet Transactions
- Payments
- Commissions
- Referrals
- Escrow
- Disputes

### Seller/Business
- Premium Subscriptions
- Business Verification

### Earnings
- Resellers
- Partners
- Partner Seller Relationships
- Partner GMV
- Partner Ranks
- Partner Rewards

### Delivery
- Delivery Agents
- Deliveries

### Engagement
- Favorites
- Follows
- Notifications

### Advertising
- Ads
- Sponsored Products
- Billboards

### PSS
- PSS Products/Eligibility
- PSS Plans
- PSS Payments

### System
- Audit Logs
- App Configuration`
  },
  {
    num: 69,
    title: "IMPORTANT DATA RELATIONSHIPS",
    category: "System Architecture (64-69)",
    summary: "Core architectural relationships designed into the database rather than frontend.",
    details: `### Core commerce relationship:
\`User → Seller → Shop → Market → LGA → State\`

### Product relationship:
\`Seller → Shop → Product → Category\`

### Order relationship:
\`Buyer → Order → Order Items → Product → Seller\`

### Financial relationship:
\`User → Wallet → Wallet Transaction\`

### Payment relationship:
\`Order → Payment → Escrow where applicable\`

### Partner relationship:
\`Partner → Onboarded Seller → Seller GMV → Partner GMV → Rank → Reward\`

### Referral relationship:
\`Referrer → Referred User → Qualifying Event → Commission\`

> **Principle:** These relationships must be designed into the database rather than recreated manually in the frontend.`
  },
  {
    num: 70,
    title: "SECURITY",
    category: "Security & Standards (70-77)",
    summary: "Authentication, RBAC, input sanitization, financial protection, and PIN safety.",
    details: `### Authentication
- Secure authentication
- Password hashing
- Secure sessions
- Session expiration/management

### Authorization
- Server-side RBAC.

### Input
- Validate all input
- Sanitize appropriate data
- Protect APIs

### Financial
- Idempotency
- Payment verification
- Ledger integrity
- Wallet protection
- PIN security

### Admin
- Separate authentication
- Admin RBAC
- Audit logging
- Rate limiting

### Documents
- Business Verification documents must be securely stored and access-controlled.`
  },
  {
    num: 71,
    title: "AUDIT LOGGING",
    category: "Security & Standards (70-77)",
    summary: "Immutable audit trail specifications for administrative and financial events.",
    details: `Audit important actions including:
- Account changes
- Product creation/editing/disabling
- Order status changes
- Wallet funding
- Withdrawals
- Commission creation/reversal
- Premium activation
- Reseller activation
- Partner activation
- Business Verification
- Trusted Seller approval
- Partner rank changes
- Escrow release
- Refund
- Dispute resolution
- Payday
- Advertising actions
- Admin actions

### Audit records should identify:
- Actor
- Action
- Target
- Previous state where appropriate
- New state where appropriate
- Timestamp
- Reference`
  },
  {
    num: 72,
    title: "SEARCH & PERFORMANCE",
    category: "Security & Standards (70-77)",
    summary: "Server-side queries, pagination, caching, and slow-network resilience.",
    details: `Search/filtering for large datasets should be handled server-side.

### The application should support:
- Pagination
- Efficient queries
- Lazy loading where appropriate
- Image optimization
- Video optimization
- Caching where appropriate
- API error handling

> **Performance Rule:** The product feed must remain usable on slower connections.`
  },
  {
    num: 73,
    title: "GENERAL UI STATES",
    category: "Security & Standards (70-77)",
    summary: "Comprehensive screen states: Loading, Empty, Error, Success, and Processing.",
    details: `Every relevant screen and action must support:
- Loading
- Empty
- Error
- Success
- Failed
- Pending
- Processing
- Confirmation
- Offline/network failure where applicable

### Example:
A withdrawal cannot simply stop at a spinner.
It must eventually communicate:
\`Processing → Success / Failed\``
  },
  {
    num: 74,
    title: "NOTIFICATION TRIGGERS",
    category: "Security & Standards (70-77)",
    summary: "Backend event triggers generating verified user alerts and updates.",
    details: `Notifications should be generated from backend events.

### Examples:
- \`Order created → Seller notification\`
- \`Order accepted → Buyer notification\`
- \`Payment successful → Relevant user notification\`
- \`Withdrawal completed → User notification\`
- \`Commission earned → User notification\`
- \`Verification approved → Seller notification\`
- \`Restock → Followers/eligible users notification\`
- \`PSS payment due → Relevant notification\`

> **Rule:** Notifications must not be fabricated by the frontend.`
  },
  {
    num: 75,
    title: "CONFIGURATION",
    category: "Security & Standards (70-77)",
    summary: "Admin-managed dynamic parameters without hardcoded frontend values.",
    details: `Business values that may change should be configurable from backend/Admin where appropriate.

### Examples:
- Transaction fee
- Premium price
- Listing limits
- Reseller activation price
- Partner activation rules
- Partner rank thresholds
- Partner rewards
- Ad pricing
- Billboard limits
- PSS rules
- Payday settings
- Approved categories

> **Mandate:** Do not scatter these values throughout frontend code.`
  },
  {
    num: 76,
    title: "API PRINCIPLES",
    category: "Security & Standards (70-77)",
    summary: "Uniform REST standards, idempotency, consistent responses, and validation.",
    details: `APIs must be:
- Authenticated where required
- Authorized
- Validated
- Idempotent for sensitive operations
- Consistent in response structure
- Properly error-handled
- Audited where required

> **Design Rule:** The frontend should consume backend state rather than recreate business logic.`
  },
  {
    num: 77,
    title: "ERROR HANDLING",
    category: "Security & Standards (70-77)",
    summary: "Meaningful HTTP and domain error states translated into clear user guidance.",
    details: `Every API and user action should return meaningful states.

### Examples:
- Unauthorized
- Forbidden
- Not found
- Validation error
- Insufficient balance
- Out of stock
- Payment failed
- Payment pending
- Duplicate request
- Service unavailable

> **UI Rule:** The UI must translate these into clear user-facing messages.`
  },
  {
    num: 78,
    title: "MOBILE-FIRST DESIGN",
    category: "Mobile UX & Roadmap (78-80)",
    summary: "Mobile consumer ergonomics, responsive scaling, and desktop density.",
    details: `Marketplaza should primarily feel like a modern consumer application.

### Requirements:
- Mobile-first layouts
- Responsive desktop experience
- Fast navigation
- Smooth product feed
- Clear CTAs
- Optimized media
- Consistent components
- Consistent typography
- Consistent spacing
- Consistent interaction patterns

*Note: Admin may use a more information-dense dashboard interface.*`
  },
  {
    num: 79,
    title: "BUILD ORDER",
    category: "Mobile UX & Roadmap (78-80)",
    summary: "11-phase sequential dependency roadmap from Foundation to Production Readiness.",
    details: `The developer should build the system in dependency order, while preserving the user-facing journey beginning with Splash Screen.

### Phase 1 — Foundation
\`Splash → Authentication → User → Roles/Permissions → Database → API Foundation\`

### Phase 2 — Commerce Foundation
\`Markets → Shops → Categories → Products → For You → Explore → Product Details\`

### Phase 3 — Transactions
\`Wallet → Payments → Checkout → Orders → Escrow\`

### Phase 4 — Seller System
\`Seller Activation → Seller Dashboard → List Item → My Products → Seller Orders\`

### Phase 5 — Earnings
\`Commissions → Referrals → Resell & Earn → Reseller Hub → Wallet Earnings\`

### Phase 6 — Premium
\`Premium Subscription → Analytics → Business Verification → Trusted Seller → PSS\`

### Phase 7 — Network
\`Partner → Seller Onboarding → Seller GMV → Partner GMV → Rank → Rewards\`

### Phase 8 — Delivery
\`Delivery Agent → Verification → Assignment → Delivery Tracking → Completion\`

### Phase 9 — Growth
\`Ads → Notifications → Top Earners\`

### Phase 10 — Administration
\`Admin → Users → Sellers → Products → Orders → Finance → Disputes → Ads → Partners → Delivery → Markets → Categories → Payday\`

### Phase 11 — Testing
\`Sandbox → End-to-End Testing → Security Testing → Payment Testing → Production Readiness\``
  },
  {
    num: 80,
    title: "CORE USER JOURNEYS",
    category: "Mobile UX & Roadmap (78-80)",
    summary: "End-to-end critical paths for all 9 key platform user personas.",
    details: `### Buyer
\`Create Account → For You → Product → Buy Now → Checkout → Payment → Order → Delivery → Completed\`

### Seller
\`Become Seller → Seller Dashboard → List Product → Receive Order → Accept → Fulfill → Delivery → Completed\`

### Premium Seller
\`Premium Activation → Seller Dashboard → List Products → Analytics → Business Verification → Trusted Seller\`

### Reseller
\`Reseller Activation → Reseller Hub → Eligible Product → Resell & Earn → Qualifying Sale → Commission → Wallet\`

### Partner
\`Partner Activation → Select Category → Onboard Sellers → Seller GMV → Partner GMV → Rank → Rewards\`

### Delivery Agent
\`Apply → Verification → Approval → Assignment → Pickup → Delivery → Completion → Earnings\`

### Wallet
\`Fund → Wallet → Earn/Receive → Withdraw → PIN → Processing → Completed\`

### PSS
\`Premium Seller → Eligible PSS Product → Buyer PSS Plan → Installments → Fully Paid → Completion\`

### Admin
\`Admin Login → Overview → Manage Platform → Finance → Users → Sellers → Products → Orders → Disputes → Partners → Ads → Delivery → Payday\``
  },
  {
    num: 81,
    title: "MVP ACCEPTANCE CRITERIA",
    category: "Rules & Principles (81-85)",
    summary: "November launch definition of functional completeness across all 8 user roles.",
    details: `The November launch build is considered functionally complete only when the critical paths work end-to-end.

### Buyer (A user can):
- Create an account
- Sign in
- Browse For You
- Search Explore
- Browse Markets
- Open Shops
- View Products
- Purchase products
- Make verified payment
- Receive an order
- Track order
- Complete order
- View wallet
- Withdraw eligible funds

### Seller (A seller can):
- Activate seller account
- Create shop
- List products within their limit
- Manage stock
- Receive orders
- Accept/reject orders
- Fulfill orders
- View sales

### Premium Seller (A Premium Seller can):
- Activate subscription
- List up to 50 active products
- Access Analytics
- Submit Business Verification
- Access PSS
- Become Trusted Seller after approval

### Earnings (Users can):
- Earn qualifying commissions
- View verified earnings
- View wallet transactions
- Withdraw eligible funds

### Reseller (A Reseller can):
- Activate
- Find eligible products
- Resell
- Generate qualifying commission
- Track earnings

### Partner (A Partner can):
- Activate
- Select category
- Onboard sellers
- Track Seller GMV
- Track Partner GMV
- Progress through ranks
- Receive applicable rewards

### Delivery (An approved Delivery Agent can):
- Receive assignment
- Accept assignment
- Update delivery status
- Complete delivery
- View relevant earnings

### Admin (Admin can):
- Manage platform users
- Manage sellers
- Manage products
- Manage markets/categories
- Review verification
- Manage orders
- Manage disputes
- Manage ads
- Manage Partners/ranks
- Manage delivery agents
- Manage Payday
- View revenue
- Use isolated Sandbox`
  },
  {
    num: 82,
    title: "DEFINITION OF DONE",
    category: "Rules & Principles (81-85)",
    summary: "Full stack engineering completeness criteria beyond visual UI existence.",
    details: `A feature is not complete because the screen exists.

**A feature is complete only when:**
\`UI → API → Database → Business Logic → Permissions → Validation → Financial Logic where applicable → Error Handling → Loading/Empty/Success States → Notifications where applicable → Audit Trail where applicable → End-to-End Testing\`

### For financial features:
\`UI → API → Server Validation → Payment Verification → Ledger → Business Logic → State Update → Notification → Audit\``
  },
  {
    num: 83,
    title: "NON-NEGOTIABLE DEVELOPMENT RULES",
    category: "Rules & Principles (81-85)",
    summary: "12 foundational engineering axioms that cannot be broken under any condition.",
    details: `1. **Never trust the client with financial values.**
2. **Never trust the client with permissions.**
3. **Never trust the client with payment success.**
4. **Never allow duplicate financial transactions.**
5. **Never allow sellers to access another seller's data.**
6. **Never allow Regular Sellers to bypass Premium restrictions.**
7. **Never allow unverified Business Verification to grant Trusted status.**
8. **Never allow Sandbox data to touch production.**
9. **Every important financial/state change must be traceable.**
10. **Business rules must live primarily in the backend, not only in the frontend.**
11. **Configurable business values should not be hard-coded unnecessarily.**
12. **Production data must have proper authorization boundaries.**`
  },
  {
    num: 84,
    title: "FINAL NAVIGATION REFERENCE",
    category: "Rules & Principles (81-85)",
    summary: "Canonical routing and navigation taxonomy for the production app.",
    details: `### TOP NAVIGATION
\`FOR YOU | EXPLORE | TOP EARNERS | PSS\`

### MAIN NAVIGATION
\`HOME | MARKET | SELL | WALLET | PROFILE\`

### HOME
- **For You**

### PROFILE
\`My Orders | Favorites | My Shop | Reseller Hub | Delivery Agent | Partner | Partner Dashboard | Settings | Help & Support | Sign Out\``
  },
  {
    num: 85,
    title: "FINAL PRODUCT PRINCIPLE",
    category: "Rules & Principles (81-85)",
    summary: "Connected commerce system architecture: surface presentation vs foundation platform.",
    details: `Marketplaza must be built as a connected commerce system.

**The visible product is:**
\`For You → Explore → Top Earners → PSS\`
*and:*
\`Home → Market → Sell → Wallet → Profile\`

**But underneath those screens is the actual platform:**
\`Users → Businesses → Markets → Products → Orders → Payments → Wallets → Delivery → Earnings → Commissions → Networks → Ownership\`

> **Architectural Standard:** The developer should build the system so these layers work together as one platform rather than as disconnected features.`
  }
];

export function getFull85PointMarkdown(): string {
  let doc = `# MARKETPLAZA\n## FINAL PRODUCT REQUIREMENTS DOCUMENT\n\n`;
  doc += `**Product:** Marketplaza  \n`;
  doc += `**Website:** Marketplaza.app  \n`;
  doc += `**Target Launch:** November 2026  \n`;
  doc += `**Product Type:** Commerce Platform / Mobile-first Web App / PWA  \n\n`;
  doc += `---\n\n`;

  PRD_85_POINTS.forEach((p) => {
    doc += `## ${p.num}. ${p.title}\n\n`;
    doc += `${p.details}\n\n---\n\n`;
  });

  return doc;
}
