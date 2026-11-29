import assert from 'node:assert/strict';
import test from 'node:test';
import { belongsToSeller, getEscrowViewerRole, hasCurrentOnlinePresence, hasSellerAccess, isGatewayPaymentConfirmed, matchesProductCategory } from '../src/utils/marketplaceBugRules';

test('unknown presence is never displayed as online', () => {
  assert.equal(hasCurrentOnlinePresence(undefined), false);
  assert.equal(hasCurrentOnlinePresence({}), false);
  assert.equal(hasCurrentOnlinePresence({ isOnline: false }), false);
  assert.equal(hasCurrentOnlinePresence({ isOnline: true }), true);
});

test('seller access requires a backend seller role or shop and authentication', () => {
  assert.equal(hasSellerAccess({ role: 'buyer', isSeller: true }, true), false);
  assert.equal(hasSellerAccess({ role: 'buyer', sellerRole: 'none' }, true), false);
  assert.equal(hasSellerAccess({ role: 'seller', sellerRole: 'regular' }, true), true);
  assert.equal(hasSellerAccess({ role: 'buyer', seller_role: 'premium' }, true), true);
  assert.equal(hasSellerAccess({ role: 'seller' }, false), false);
});

test('payment is accepted only when backend verification explicitly confirms it', () => {
  assert.equal(isGatewayPaymentConfirmed({ status: true, data: { status: 'pending', verified: false } }), false);
  assert.equal(isGatewayPaymentConfirmed({ status: true, data: { status: 'paid' } }), false);
  assert.equal(isGatewayPaymentConfirmed({ status: false, data: { verified: true } }), false);
  assert.equal(isGatewayPaymentConfirmed({ status: true, data: { status: 'success', verified: true } }), true);
});

test('seller order view only includes orders tied to the signed-in seller', () => {
  const order = { sellerId: 'seller-1', sellerSubOrders: [{ sellerId: 'seller-2' }] };
  assert.equal(belongsToSeller(order, 'seller-1'), true);
  assert.equal(belongsToSeller(order, 'seller-2'), true);
  assert.equal(belongsToSeller(order, 'buyer-1'), false);
  assert.equal(belongsToSeller(order, undefined), false);
});

test('dispatch refund UI role follows order ownership and active order workspace', () => {
  const order = { sellerId: 'seller-1' };
  assert.equal(getEscrowViewerRole(order, 'seller-1', true, 'customer_orders'), 'seller');
  assert.equal(getEscrowViewerRole(order, 'buyer-1', true, 'my_purchases'), 'buyer');
  assert.equal(getEscrowViewerRole(order, 'seller-1', false, 'customer_orders'), 'buyer');
});

test('category filters match common listing category names and aliases', () => {
  assert.equal(matchesProductCategory('Phones', 'Phones & Tablets'), true);
  assert.equal(matchesProductCategory('Mobile Phones', 'Electronics & Appliances'), true);
  assert.equal(matchesProductCategory('Electronics & Gadgets', 'Electronics & Appliances'), true);
  assert.equal(matchesProductCategory('Groceries & Foodstuffs', 'Food & Groceries'), true);
  assert.equal(matchesProductCategory('Furniture', 'Phones & Tablets'), false);
});
