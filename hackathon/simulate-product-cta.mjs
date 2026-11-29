#!/usr/bin/env node
/**
 * Simulated traffic for the Marketplaza "Product CTA Copy" experiment (flag: product_cta_experiment).
 *
 * For each simulated shopper it does what the real app does:
 *   1. asks Flagsmith which variant this identity gets (Edge SDK API, transient identity),
 *   2. sends a $flag_exposure event when the identity is enrolled in the running experiment,
 *   3. sends add_to_bag_clicked / checkout_completed events according to a behaviour model.
 *
 * Events go to the same Flagsmith events API the JS SDK (12.6.0) uses, in the same shape.
 * The behaviour model plants a known effect so you can check the experiment recovers it.
 *
 * Usage:
 *   node hackathon/simulate-product-cta.mjs --dry-run            # read variants only, send nothing
 *   node hackathon/simulate-product-cta.mjs --users 900          # send events to Development
 *   node hackathon/simulate-product-cta.mjs --env-key <client key> --users 900
 *
 * Node 18+ (global fetch). No dependencies. Uses only the public client-side environment key.
 */

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
    return acc;
  }, [])
);

const ENV_KEY = String(args['env-key'] || 'AzMmbkKNRm49WnKnZkUGKy'); // Development client key (public)
const USERS = Number(args.users || 900);
const DRY_RUN = Boolean(args['dry-run']);
const RUN_ID = String(args['run-id'] || Date.now().toString(36));
const FLAG = 'product_cta_experiment';
const SDK_API = 'https://edge.api.flagsmith.com/api/v1/';
const EVENTS_API = 'https://events.api.flagsmith.com/v1/events';
const SDK_VERSION = '12.6.0';

// Behaviour model (assumed, for the simulation only). Hypothesis: putting escrow safety on the button the
// shopper is about to press raises add-to-bag; urgency copy ("Order Now", "Save to Bag") does not.
const MODEL = {
  control:              { addToBag: 0.18, checkoutGivenBag: 0.35 },
  escrow_protected_cta: { addToBag: 0.21, checkoutGivenBag: 0.38 },
  instant_order_cta:    { addToBag: 0.17, checkoutGivenBag: 0.33 },
  risk_free_cta:        { addToBag: 0.20, checkoutGivenBag: 0.39 },
  secure_bag_cta:       { addToBag: 0.25, checkoutGivenBag: 0.36 },
};

// Seeded RNG so a run is reproducible for a given run id
let seed = [...RUN_ID].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 2166136261);
const rand = () => { // mulberry32
  let t = (seed = (seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

async function variantFor(identifier) {
  const url = `${SDK_API}identities/?identifier=${encodeURIComponent(identifier)}&transient=true`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { 'X-Environment-Key': ENV_KEY } });
    if (res.ok) {
      const body = await res.json();
      const flag = (body.flags || []).find(f => f.feature?.name === FLAG);
      if (!flag) throw new Error(`Flag ${FLAG} not found in this environment`);
      return {
        value: flag.feature_state_value,
        variant: flag.variant ?? null,
        experiment: flag.metadata?.experiment || null,
      };
    }
    if (res.status === 401 || res.status === 403) throw new Error(`SDK API refused the environment key (${res.status})`);
    await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
  }
  throw new Error(`SDK API failed for ${identifier}`);
}

async function sendEvents(events) {
  for (let i = 0; i < events.length; i += 400) {
    const chunk = events.slice(i, i + 400);
    const res = await fetch(EVENTS_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Environment-Key': ENV_KEY,
        'Flagsmith-SDK-User-Agent': `flagsmith-js-sdk/${SDK_VERSION}`,
      },
      body: JSON.stringify({ events: chunk }),
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Events API returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
  }
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

const ids = Array.from({ length: USERS }, (_, i) => `sim_cta_${RUN_ID}_${String(i).padStart(4, '0')}`);
console.log(`${DRY_RUN ? 'Dry run' : 'Run'} ${RUN_ID}: ${USERS} simulated shoppers, flag ${FLAG}`);

const assignments = await pool(ids, 12, id => variantFor(id));

const tally = {};
const events = [];
let notEnrolled = 0;
let unlabeled = 0;
const start = Date.now() - USERS * 1000; // spread visits over the recent past

assignments.forEach((a, i) => {
  const identifier = ids[i];
  const arm = String(a.value);
  if (!a.experiment?.in_experiment) { notEnrolled++; return; }
  if (!a.variant) unlabeled++;
  const t = tally[arm] ||= { exposed: 0, addToBag: 0, checkout: 0 };
  const m = MODEL[arm] || MODEL.control;
  const at = start + i * 1000;
  const base = { identifier, traits: null };

  t.exposed++;
  events.push({ ...base, event: '$flag_exposure', feature_name: FLAG, value: a.variant ?? arm,
    metadata: { experiment_id: a.experiment.id, sdk_version: SDK_VERSION, simulated: true }, timestamp: at });

  if (rand() < m.addToBag) {
    t.addToBag++;
    events.push({ ...base, event: 'add_to_bag_clicked', feature_name: null, value: null,
      metadata: { product_cta_variant: arm, sdk_version: SDK_VERSION, simulated: true }, timestamp: at + 8000 });
    if (rand() < m.checkoutGivenBag) {
      t.checkout++;
      events.push({ ...base, event: 'checkout_completed', feature_name: null, value: null,
        metadata: { product_cta_variant: arm, sdk_version: SDK_VERSION, simulated: true }, timestamp: at + 60000 });
    }
  }
});

console.log('\nvariant                 exposed  add_to_bag   rate   checkout');
for (const [arm, t] of Object.entries(tally)) {
  console.log(`${arm.padEnd(22)} ${String(t.exposed).padStart(8)} ${String(t.addToBag).padStart(11)} ${(100 * t.addToBag / t.exposed).toFixed(1).padStart(6)}% ${String(t.checkout).padStart(10)}`);
}
if (notEnrolled) console.log(`\n${notEnrolled} identities were outside the experiment rollout (no exposure sent).`);
if (unlabeled) console.log(`Warning: ${unlabeled} enrolled identities came back with no variant label. Give each variation a key in Flagsmith.`);

if (DRY_RUN) {
  console.log(`\nDry run: ${events.length} events built, none sent.`);
} else {
  await sendEvents(events);
  console.log(`\nSent ${events.length} events to Flagsmith. Results refresh at most every 5 minutes.`);
}
