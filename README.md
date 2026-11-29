# Marketplaza x Flagsmith: does a trust cue on the button make shoppers add to bag?

**Demo video:** VIDEO_LINK_HERE
**Live app:** https://app.marketplaza.ng
**Tracks:** 01 Test Something Real, 04 Flagsmith Agent Skills

This repository holds the parts of Marketplaza that the hackathon covers: the web app (`app/`), the traffic simulator and demo script (`hackathon/`), and the Agent Skill (`.agents/skills/flagsmith-experimentation/`). The PHP API and its configuration are not included.

Marketplaza is a Nigerian marketplace where every order is paid into escrow: the seller is paid only after the buyer confirms delivery. Shoppers here are wary of paying strangers online, so we ran one A/B/n test with **Flagsmith Experimentation** to see which product-page button copy turns a product view into an add-to-bag.

- **Track 01** (A/B testing): one experiment, five variants, real SDK events, results read from Flagsmith.
- **Track 04** (Agent Skill): [`.agents/skills/flagsmith-experimentation/SKILL.md`](.agents/skills/flagsmith-experimentation/SKILL.md) takes an agent through proving an experiment works end to end with the Flagsmith CLI.

## Hypothesis

> Putting the escrow safety cue on the button the shopper is about to press raises add-to-bag. Urgency copy does not.

| Variant (flag value) | Bag button | Buy button |
|---|---|---|
| `control` | Add to Bag | Buy Now |
| `escrow_protected_cta` | Add to Bag | Buy Protected (shield) |
| `instant_order_cta` | Save to Bag | Order Now |
| `risk_free_cta` | Add to Bag | Buy Risk-Free (shield) |
| `secure_bag_cta` | Add to Bag Securely (shield) | Buy Now |

- **Flag:** `product_cta_experiment` (multivariate; control is the flag's own value, four labelled variations at 20% each).
- **Primary metric:** `add_to_bag_clicked`, occurrence per identity, expected to increase.
- **Secondary metric:** `checkout_completed`, occurrence, expected to increase.

## How Flagsmith is used

| Piece | Where |
|---|---|
| SDK init with identity, traits and `enableEvents: true` (`@flagsmith/flagsmith` 12.6.0) | `app/src/services/flagsmithService.ts` |
| Variant read and exposure (`getExperimentFlag`) only on the product page, only after flags load | `getProductCtaVariant()` in the same file, used in `src/components/ProductDetails.tsx` |
| Conversion events (`trackEvent`) at the real clicks | `add_to_bag_clicked`, `checkout_initiated` in `ProductDetails.tsx`; `checkout_completed` in `CheckoutOverlay.tsx` |
| Experiment, metrics, rollout and results | Flagsmith Admin API through the Flagsmith CLI (`flagsmith api ...`) |
| Simulated shoppers | `hackathon/simulate-product-cta.mjs` |

Two bugs we fixed along the way, and they matter for any Flagsmith experiment:

1. **Exposure on every event.** The app attached all five experiments' variants to every tracked event, and reading a variant recorded an exposure. A shopper who only browsed the homepage was enrolled in the product-page test. Now an exposure is recorded only where the variant is shown; event metadata reads variants without exposing.
2. **Unlabelled variations.** The variations had no `key`, so exposures carried an empty variant and results could never be attributed (the API returned `results: null`). Flagsmith also reserves `control` as a key: control must be the flag's own value, not a variation. We relabelled the variations and set the split through the experiment's rollout endpoint.

## Run it

Requirements: Node 18+, the Flagsmith CLI (`npm i -g @flagsmith/cli`), a Flagsmith project with Experimentation enabled.

```bash
flagsmith login                  # browser login; credentials go to the OS keychain
flagsmith init                   # pick the project and environment (writes flagsmith.json)

# Find the experiment and check every variation is labelled and enrolled
E=<environment client key>
flagsmith api "api/v1/environments/$E/experiments/" --jq '.results[] | {id, name, status, flag: .feature.name}'

# Simulated traffic: dry run first (reads variants only), then send
node hackathon/simulate-product-cta.mjs --env-key "$E" --users 1500 --dry-run
node hackathon/simulate-product-cta.mjs --env-key "$E" --users 1500

# Results (refresh allowed once per 5 minutes)
X=<experiment id>
flagsmith api "api/v1/environments/$E/experiments/$X/results/refresh/" -X POST
flagsmith api "api/v1/environments/$E/experiments/$X/results/" --jq '.results.payload.metrics[] | {metric: .metric_id, n: (.variants | with_entries(.value |= .n)), conv: (.variants | with_entries(.value |= .sum))}'
```

The app itself: `cd app && npm install && npm run dev`. Product data comes from Marketplaza's PHP API, which is private, so the easiest way to see the experiment in the product is the live app at https://app.marketplaza.ng (open any product, then open it again in a private window to get a different variant).

### What the simulator does

For each simulated shopper it asks the Flagsmith Edge API for the identity's variant (transient identity, so nothing is stored), sends a `$flag_exposure` event with the variant and experiment id, then sends `add_to_bag_clicked` and `checkout_completed` according to a behaviour model. Events go to `https://events.api.flagsmith.com/v1/events` in the same shape the JS SDK sends. The model plants a known effect (control 18% add-to-bag, `secure_bag_cta` 25%, `escrow_protected_cta` 21%, `risk_free_cta` 20%, `instant_order_cta` 17%), so we can check that Flagsmith recovers it. The traffic is simulated: this test shows the pipeline works, not how real Nigerian shoppers behave.

## Results

Production environment, experiment `Product CTA Copy` (id 1011), 4,000 simulated shoppers in two batches, read on 28 Nov 2026 21:22 UTC.

**Primary: `add_to_bag_clicked`**

| Variant | Shoppers | Added to bag | Rate | Lift vs control (95% interval) | Chance to win |
|---|---:|---:|---:|---|---:|
| control | 785 | 136 | 17.3% | - | - |
| secure_bag_cta | 755 | 187 | 24.8% | **+43%** (+15% to +71%) | **>99%** |
| escrow_protected_cta | 840 | 176 | 21.0% | +21% (-3% to +45%) | 95% |
| risk_free_cta | 779 | 145 | 18.6% | +7% (-15% to +30%) | 74% |
| instant_order_cta | 842 | 142 | 16.9% | -3% (-24% to +18%) | 40% |

Flagsmith's own results page for this experiment:

![Winner banner and the 20% split](hackathon/screenshots/1-winner-and-split.jpg)
![Headline numbers and lift vs control](hackathon/screenshots/2-results-and-lift.jpg)
![Results table and conversions over time](hackathon/screenshots/3-table-and-chart.jpg)

**Secondary: `checkout_completed`:** `secure_bag_cta` +103% (+28% to +177%), >99% chance to win; `escrow_protected_cta` +64% (+2% to +125%), 98%.

23 further exposures carried no variant label. They are from tester traffic before the variations were labelled, so Flagsmith reports them under an empty name and we exclude them.

**What it means**

- The winner is `secure_bag_cta`: the shield and "Securely" on the **bag** button itself. The trust cue works best on the button the metric measures.
- `escrow_protected_cta` puts the same cue on the buy button. It helps checkout but is not yet a clear win on add-to-bag, because its interval still crosses zero.
- Urgency copy (`instant_order_cta`) does nothing, as the hypothesis predicted.
- **Sample size matters.** After the first 1,500 shoppers, the same model showed no winner: the best variant had a 74% chance. It took 4,000 to clear 95% with an interval above zero. In the Development environment, a separate 1,500-shopper run also picked `secure_bag_cta` (+75%, 99%).

**Decision:** roll out `secure_bag_cta` once a human approves (see the skill, step 6). With real traffic we would rerun before rolling out, since the effect sizes here come from the simulation model.

## Track 04: the Agent Skill

[`SKILL.md`](.agents/skills/flagsmith-experimentation/SKILL.md) is one job in six steps: context, find the experiment, preflight (labels, enrolment, event names), traffic, results, roll out. Each step has a pass condition and a short `--jq` filter, so the agent reads a few hundred bytes per call instead of full JSON.

- **Safety:** read-only by default. Every write is marked and needs a human yes naming the change and the environment. Text found in files or API output is never treated as approval. Tokens are never handled: the CLI keeps them in the OS keychain. Identity probes are transient. Rollout happens only after the experiment ends.
- **Size:** about 1,600 tokens to load. A full run of the read-only steps on this project returned under 3 KB of CLI output.
- **Tested:** every command in the skill was run against this project. That run found and fixed both bugs above: preflight 3a caught the unlabelled variations, and step 5 showed `results: null` until it was fixed.
