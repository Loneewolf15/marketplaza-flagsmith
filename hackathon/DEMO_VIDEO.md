# Demo video: 2 minutes

Six short parts, about 20 seconds each. Read the words in quotes out loud. Do the clicks in **bold**.

## Before you press record

1. Open 3 browser tabs:
   - **Tab 1:** https://app.marketplaza.ng (any product page)
   - **Tab 2:** Flagsmith > Experiments > **Product CTA Copy** (the results page)
   - **Tab 3:** https://github.com/Loneewolf15/marketplaza-flagsmith
2. Open PowerShell in the repo folder. Type `$E = "AzMmbkKNRm49WnKnZkUGKy"` (the public Development key) and press Enter. Make the text big (Ctrl + mouse wheel). Type `cls` to clear it.
3. Open the Claude Code window where you already ran the skill (see "Agent run" below).
4. Turn on Focus assist so no pop-ups appear.

## The script

**0:00 - 0:20 · The problem** (Tab 1, home page)
> "This is Marketplaza, a Nigerian marketplace. When you pay, we hold your money safely until your order arrives. But many shoppers here are scared to pay strangers online. So we asked: if the button itself says it is safe, will more people add to bag?"

**0:20 - 0:40 · The five buttons** (Tab 1)
- **Click a product.** Point at the buttons.
- **Press Ctrl+Shift+N**, paste the same link, point at the buttons again.
> "Flagsmith gives each visitor one of five button styles. This one says Add to Bag Securely, with a shield. Another says Buy Now. Each style gets 20 percent of visitors."

**0:40 - 1:00 · How it is wired** (Tab 3, GitHub)
- **Open** `app/src/services/flagsmithService.ts` and scroll to `getProductCtaVariant`.
> "The app asks Flagsmith which button to show, only on the product page. When the shopper taps Add to Bag, we send Flagsmith an event. That is how Flagsmith counts who clicked."

**1:00 - 1:20 · Run it** (terminal)
- **Type:** `node hackathon/simulate-product-cta.mjs --env-key "$E" --users 300 --dry-run`
> "This script plays pretend shoppers through Flagsmith, the same way the real app does. The dry run shows how visitors are split and sends nothing."

**1:20 - 1:40 · The winner** (Tab 2, Flagsmith results)
- **Point at** secure_bag_cta.
> "With four thousand shoppers, Add to Bag Securely wins: 43 percent more people added to bag, and Flagsmith is over 99 percent sure it beats the plain button. The hurry-up button did nothing."

**1:40 - 2:00 · The agent skill** (Claude Code window)
- **Scroll** the report it wrote. **Show** the `/context` number.
> "We also built a Flagsmith skill for AI agents. It checks an experiment step by step, finds mistakes like missing labels, and never changes anything live unless a human says yes. This full run used [say the number] tokens."

Stop recording.

## Agent run (do this just before recording)

1. Open a **new** Claude Code session in the repo folder.
2. Paste: `Use the flagsmith-experimentation skill to check the Product CTA Copy experiment in Development. Read-only: run steps 1, 2, 3 and 5 and give me the report.`
3. When it finishes, type `/context`. Write down the total. That is your token count.
