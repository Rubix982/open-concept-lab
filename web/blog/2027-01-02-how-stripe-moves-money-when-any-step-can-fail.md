---
slug: how-stripe-moves-money-when-any-step-can-fail
title: "How Stripe Moves Money When Any Step Can Fail"
authors: [saif]
tags: [security]
date: 2027-01-02
standfirst: >
  One payment followed from the checkout page to the shop's bank, with what protects it at each step,
  who says so, and what Stripe doesn't say.
audience: >
  Anyone who has paid for something online. You don't need to know how payments or servers work.
---

Today I fixed a small practice shop that runs on my laptop. It ships an order when a payment company sends it a message saying "this payment succeeded", and it had a bad flaw: one payment could ship the same order three times.

I spotted half of the problem. The shop never checked who the message came from, so anyone could fake one. What I missed was the copy. If someone records a real message and sends it again, it is still a real message, and checking the sender doesn't help.

That was one shop and one message. Stripe handles payments for businesses in 46 countries and regions, and I didn't know how a company that size deals with the same kind of problem. So I asked, and this is what I found by following one payment from the checkout page to the shop's bank.

The short answer seems to be that Stripe doesn't count on any single step working. Messages get repeated, banks go quiet, staff get tricked and new code turns out to be broken. At each of those points there is something later that checks. That is my reading of it, and Stripe doesn't put it in those words.

<!-- truncate -->

<Aside>
  Claude gathered the sources for this page and wrote its first draft, starting from questions I asked after the lab. Most of what follows is Stripe describing itself. Where someone outside Stripe has checked a claim, I say so. Stripe's help pages carry no dates, so "now" means 2 January 2027.
</Aside>

## How big it is

Stripe's numbers are easy to mix up, because they count different things.

| What is counted | How many | When |
| --- | --- | --- |
| Money that passed through | [\$1.9 trillion](https://stripe.com/newsroom/news/stripe-2025-update) | all of 2025 |
| Payments, in the busiest minute | [152,000](https://stripe.com/newsroom/news/bfcm2025), or about 2,500 a second | Black Friday weekend, 2025 |
| Requests from shops' software, in the busiest second | [27,395](https://stripe.com/newsroom/news/bfcm2023) | Black Friday weekend, 2023 |
| Questions put to its databases | [over 5 million a second](https://stripe.dev/blog/how-stripes-document-databases-supported-99.999-uptime-with-zero-downtime-data-migrations) | June 2024 |
| Entries in its bookkeeping | [5 billion a day](https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement) | February 2024 |

So "millions" is true of the databases and not of the payments. One payment causes many requests, and each request causes many more inside Stripe.

Now take one of those payments. Someone is buying a \$40 lamp.

<Plan
  inOrder
  title="One payment, and what protects each step"
  caption="What protects each step is written under it. The rest of this page takes them in this order."
  legend={{ ours: "On the shop's side", them: "Stripe", outside: "The banks" }}
  parts={[
    { id: "page", name: "Checkout page", icon: "page", owner: "ours", at: [1, 1], note: "The shop never holds the card number" },
    { id: "risk", name: "Risk score", icon: "scale", owner: "them", at: [2, 1], note: "The riskiest payments are stopped here" },
    { id: "bank", name: "Bank's answer", icon: "bank", owner: "outside", at: [3, 1], note: "A late yes is undone. A retry doesn't charge twice" },
    { id: "letter", name: "Message to shop", icon: "letter", owner: "them", at: [4, 1], note: "Signed, dated and numbered" },
    { id: "books", name: "The books", icon: "book", owner: "them", at: [5, 1], note: "Money left over raises the alarm" },
  ]}
/>

## Who is in the room

It looks like two people are involved, the customer and the shop. There are at least six: those two, and four companies between them.

- **The customer's bank** gave them the card, and decides whether to pay.
- **The card network**, such as Visa or Mastercard, carries messages between banks and sets the rules.
- **The shop's side has a bank too**, one that is a member of the network and can collect the money. The trade calls it the acquirer.
- **Stripe** stands between the shop and all of them.

<Plan
  title="Six parties to one sale"
  caption="The request goes once around the room before the customer's bank is asked. In most of Europe a Stripe company is also the shop's bank here, so step 3 stays inside Stripe."
  legend={{ person: "The customer", ours: "The shop", them: "Stripe", outside: "Banks and the card network" }}
  parts={[
    { id: "customer", name: "Customer", icon: "person", owner: "person", at: [1, 1] },
    { id: "shop", name: "Lamp shop", icon: "shop", owner: "ours", at: [2, 1] },
    { id: "stripe", name: "Stripe", icon: "servers", owner: "them", at: [3, 1] },
    { id: "acquirer", name: "Shop's bank (the acquirer)", icon: "bank", owner: "outside", at: [4, 1] },
    { id: "network", name: "Card network", icon: "network", owner: "outside", at: [4, 2] },
    { id: "issuer", name: "Customer's bank", icon: "bank", owner: "outside", at: [1, 2] },
  ]}
  arrows={[
    { from: "customer", to: "shop", says: "buys a lamp" },
    { from: "shop", to: "stripe", says: "asks for $40" },
    { from: "stripe", to: "acquirer", says: "passes it on" },
    { from: "acquirer", to: "network", says: "sends it to the network" },
    { from: "network", to: "issuer", says: "asks: will you pay $40 for this card?" },
    { from: "issuer", to: "customer", says: "holds $40 of their money" },
  ]}
/>

What Stripe is, legally, depends on where you are. In most of Europe, a Stripe company is the acquirer. In the US, [Stripe's own legal page](https://stripe.com/legal/acquirer-disclosure) says it works under six of them. Five are outside banks. The sixth is a special-purpose bank in Georgia with Stripe's name on it, which can [collect card payments but can't take deposits or issue cards](https://www.icba.org/newsroom/news-and-articles/2025/07/08/georgia-approves-stripe-application-to-form-malpb).

This matters for trust. Visa's rules make the acquirer answer for everything a company like Stripe does under it, and everything that company's shops do. So a bank has its own reason to watch what Stripe and its shops are doing.

## The shop never holds the card number

<Figure
  src="/img/stripe/vault.webp"
  alt="Arches inside arches in blue, red and gold, with a single card at the innermost door."
  caption="The card number sits behind several walls, and most of Stripe is outside them. Drawn as a Persian miniature."
/>

The customer types a card number into the lamp shop's page. The box they type into isn't really the shop's. It is a small window onto Stripe's own site, placed inside the page, so the number [goes to Stripe without touching the shop's servers](https://stripe.com/guides/pci-compliance). The shop gets a token, a stand-in for the number. In one setup Stripe describes, the customer's browser receives it and [passes it to the shop's server](https://docs.stripe.com/payments/build-a-two-step-confirmation). A thief who steals the shop's database finds no card numbers in it.

Inside Stripe, most of the company can't read the number either. Stripe says card numbers sit in a separate vault, with its own team and [no passwords or keys shared with the rest of its systems](https://docs.stripe.com/security). The numbers are encrypted, which means scrambled so that only a key can turn them back, and the keys are on different machines. Stripe's other servers can't ask to see a number. They can only ask the vault to send it to a company on a fixed list.

<Plan
  title="Where the card number goes"
  caption="The vault has its own team and shares no keys with the rest of Stripe. Stripe's other servers can ask it to send the number on, but not to show it to them."
  legend={{ ours: "The shop", them: "Stripe", outside: "Other companies" }}
  walls={[
    { name: "Stripe", around: [2, 1, 2, 2], owner: "them" },
    { name: "Vault", around: [2, 1, 2, 1], owner: "them" },
  ]}
  parts={[
    { id: "box", name: "Stripe's box on the shop's page", icon: "page", owner: "them", at: [1, 1] },
    { id: "vault", name: "Card vault", icon: "vault", owner: "them", at: [2, 1] },
    { id: "list", name: "A company on the fixed list", icon: "bank", owner: "outside", at: [3, 1] },
    { id: "shop", name: "The shop's servers", icon: "shop", owner: "ours", at: [1, 2] },
    { id: "servers", name: "Stripe's other servers", icon: "servers", owner: "them", at: [2, 2] },
  ]}
  arrows={[
    { from: "box", to: "vault", says: "the card number" },
    { from: "box", to: "shop", says: "a token that stands in for it" },
    { from: "shop", to: "servers", says: "charge $40 to this token" },
    { from: "servers", to: "vault", says: "send the number on" },
    { from: "vault", to: "list", says: "the card number" },
  ]}
/>

This isn't a new idea. [Stripe's security page from January 2013](https://web.archive.org/web/20130119182719/https://stripe.com/help/security) describes nearly the same arrangement.

Scrambling the numbers isn't enough to satisfy the card industry. Its rulebook, called PCI DSS, says [encryption alone doesn't take card data out of the rules](https://www.pcisecuritystandards.org/faqs/1086/), because whoever has the key can undo it. And the three-digit code on the back [can't be kept at all once the payment is approved](https://www.pcisecuritystandards.org/faqs/1280/), even if the customer agrees. That's why a shop that remembers your card may still ask for the code.

There is a second stand-in further along. Card networks can issue their own substitute for a card number, and [each one works for one card at one shop](https://stripe.com/guides/understanding-benefits-of-network-tokens). If it is stolen from one shop, it is little use at another. In December 2026 Stripe said it held [more than 12 billion of these](https://stripe.com/blog/introducing-stripe-vault). That counts stand-ins and not cards, since one card has a different one at every shop. It still keeps the real numbers as well, to try again when a substitute fails, so the vault is still needed.

There is a weak point, and it's on the shop's side. A malicious script on the shop's page can't read what is typed into Stripe's box, but it can take the box away and put a fake one there. [Report URI](https://report-uri.com/threat-intel/payment-element-lookalikes), a company that sells protection against this, says it has seen that done to Stripe's own form. The card industry's rules now make many shops [confirm that their site resists such scripts](https://blog.pcisecuritystandards.org/important-updates-announced-for-merchants-validating-to-self-assessment-questionnaire-a).

Using Stripe also doesn't excuse the shop from the rules. It has to [confirm every year that it follows them](https://docs.stripe.com/security/guide). How much work that is depends on one choice: a shop that lets Stripe collect the number fills in the short form, and a shop that handles the number itself fills in the longest one.

## Some payments are stopped before the bank hears of them

Next, Stripe gives the payment [a risk score from 0 to 99](https://docs.stripe.com/radar/risk-evaluation). By default, 75 or above is high risk and gets blocked before the card network sees it.

The score draws on the card, the device and how the person behaves. Stripe looks at [how the mouse moves and how long someone spends on each page](https://docs.stripe.com/risk/fraud/advanced-fraud-detection), and it notes that card numbers are often pasted in by people who didn't get them from a card. It also has an advantage no single shop has. It says there is a [92% chance it has already seen a given card](https://stripe.com/radar) somewhere else.

In 2023 Stripe said this took [under a tenth of a second, and wrongly blocked 0.1% of good payments](https://stripe.dev/blog/how-we-built-it-stripe-radar). That sounds tiny. The same article says fraud is about 1 payment in 1,000, which is also 0.1%. If both numbers describe the same payments, Stripe was blocking roughly as many honest customers as there were thieves. That sum is mine, from two rounded figures, and I found nothing newer.

What makes fraud hard is that the truth comes late. The bank finds out weeks afterwards, when someone reads their statement. In October 2026 Stripe described [training a new model on 11 billion payments](https://stripe.dev/blog/scaling-radar-fighting-fraud-with-agent-assisted-machine-learning). It looked better at first. As more fraud reports came in, it turned out worse than the old one, and they took it back out.

There is a second problem with checking the checker. Once a payment is blocked, [nobody finds out whether it was really fraud](https://stripe.com/guides/primer-on-machine-learning-for-fraud-protection). So any figure for honest customers turned away is an estimate.

### Trying stolen cards in bulk

Some attacks aren't about buying anything. Someone with a long list of stolen or guessed card numbers needs to know which still work, so they run tiny payments through an ordinary shop, thousands at a time. This is called card testing. At its peak in 2022, Stripe said it was [blocking more than 20 million attempts a day](https://stripe.com/newsroom/news/card-testing-surge).

It is awkward to fight because no one reports it. A stolen lamp leads to a complaint. A test payment often doesn't, so Stripe [has to work out for itself which payments were tests](https://stripe.com/blog/the-ml-flywheel-how-we-continually-improve-our-models-to-reduce-card-testing). In December 2024 it said successful attacks had fallen by 80% in two years. The starting point was just after the 2022 wave, which makes the fall look larger.

The attackers adjusted too. In January 2025 Stripe described them [moving from guessed numbers to better stolen lists](https://stripe.com/blog/how-stripe-radar-responded-to-a-new-wave-of-card-testing). Banks started approving more of the test payments, and a warning sign Stripe had relied on got weaker.

One number from this area gets repeated a lot. Stripe said a new model raised detection [from 59% to 97%](https://stripe.com/blog/using-ai-optimize-payments-performance-payments-intelligence-suite). That is for card-testing attacks on its large customers. It isn't for fraud in general, and Stripe didn't say how many good payments were blocked along the way.

### Who pays

If a bad payment does get through, [the shop is usually the one who pays](https://docs.stripe.com/radar/risk-evaluation), even when Stripe's score said it was fine.

There is one common way to move that cost. The customer's bank can ask them to prove who they are, with a code or a fingerprint. If they pass, [the bank usually pays for the fraud instead of the shop](https://docs.stripe.com/payments/3d-secure/authentication-flow), though Stripe says this isn't guaranteed. So a payment that looks a little risky can be questioned instead of refused.

## The bank says yes, or says nothing

The lamp payment looks fine, so it goes through a card network such as Visa to the customer's bank. The bank says yes.

It could have said no, and the shop might never learn why. One of the standard reasons Stripe passes on is ["the card was declined for an unknown reason"](https://docs.stripe.com/declines/codes). Other reasons are known and deliberately kept from the customer. If a card was reported lost, the shop is told not to say so, since the person holding it may be the thief.

That yes moves no money. It puts a hold on \$40, and for an online payment the shop usually has [7 days to claim it](https://docs.stripe.com/payments/place-a-hold-on-a-payment-method) before the hold is released. The banks settle up with each other later, in daily totals. In the US the money is usually [available to the shop two business days after the payment](https://docs.stripe.com/payments/balances).

The bank might also say nothing. [Visa's rules](https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf) plan for that. If a bank doesn't answer in time, Visa can answer in its place, and the bank has to stand by the answer. If a yes arrives after the shop's side has given up waiting, the payment has to be reversed. Otherwise the customer's money could stay held for a sale that never happened. Those rules give a bank 10 seconds to answer, or 5 in Europe, but they list that limit for payments in a physical shop. I couldn't confirm the one for online payments.

Here is the whole life of the \$40, with what can go wrong at each stage:

| When | What happens | What can still go wrong |
| --- | --- | --- |
| Seconds | The bank approves and holds \$40 | The answer is late or lost |
| Up to 7 days | The shop claims the money | The hold runs out and the sale is cancelled |
| 2 business days in the US | The money shows as available in the shop's Stripe account | A new shop usually waits [7 to 14 days](https://docs.stripe.com/payouts) for its first transfer |
| After that | Stripe sends it to the shop's bank | A transfer marked "paid" can [turn to "failed" within 5 business days](https://docs.stripe.com/payouts) |
| Usually up to 120 days | The customer can dispute the payment | The money is taken back while it is argued about |

## Asking twice without charging twice

There is a second gap, between the shop and Stripe. Suppose the shop asks Stripe to charge \$40 and the connection drops. Did the charge happen? The shop can't tell. If it asks again, the customer may pay twice. If it doesn't, the shop may never be paid.

This is my lab's problem from the other side. There, someone repeated a message on purpose. Here, an honest shop has to repeat one.

Stripe's answer is a label. The shop makes up a unique one for the purchase and sends it with the request. If the same label comes again, Stripe [doesn't charge again and sends back the answer it saved the first time](https://docs.stripe.com/api/idempotent_requests). The technical name is an idempotency key.

<Exchange
  title="The answer is lost, and the shop asks again"
  caption="The second request has the same label as the first, so the customer's bank is asked only once."
  legend={{ ours: "The shop", them: "Stripe", outside: "The customer's bank" }}
  lanes={[
    { id: "shop", name: "Lamp shop", icon: "shop", owner: "ours" },
    { id: "stripe", name: "Stripe", icon: "servers", owner: "them" },
    { id: "bank", name: "Customer's bank", icon: "bank", owner: "outside" },
  ]}
  moments={[
    { from: "shop", to: "stripe", says: "charge $40, label lamp-001" },
    { from: "stripe", to: "bank", says: "will you pay $40?" },
    { from: "bank", to: "stripe", says: "yes" },
    { at: "stripe", does: "saves the answer next to the label" },
    { from: "stripe", to: "shop", says: "it worked", lost: true },
    { then: "The shop has heard nothing, so it asks again" },
    { from: "shop", to: "stripe", says: "charge $40, label lamp-001" },
    { at: "stripe", does: "knows this label, so it doesn't ask the bank" },
    { from: "stripe", to: "shop", says: "it worked (the saved answer)" },
  ]}
/>

Two details are easy to miss:

- **Errors are saved too.** If the first answer was "something went wrong on our side", the retry gets the same error, even though the charge may have gone through. Stripe tells shops to [treat that as "unknown"](https://docs.stripe.com/error-low-level) and find out what happened before trying with a new label.
- **The protection runs out.** Stripe keeps a label for at least 24 hours. After it's deleted, the same request counts as a new purchase.

Put together, [Stripe's advice to shops](https://docs.stripe.com/error-low-level) looks like this:

| What the shop hears back | What it means | What to do |
| --- | --- | --- |
| Nothing | Unknown | Ask again with the same label |
| "Another request with this label is still running" | Two copies arrived together | Wait, then ask again with the same label |
| "You're asking too often" | It wasn't tried | Slow down, then ask again |
| "Something went wrong on our side" | Unknown, and saved | Find out what happened first. Don't use a new label |

If a full day passes and the shop still doesn't know, Stripe's instruction is to stop. Don't retry with the old label or a new one. Look into it.

Shops are also told to wait a little longer after each failed try, and to add some randomness to the wait. Otherwise thousands of shops that failed at the same moment would all come back at the same moment, and [knock over a system that was just recovering](https://stripe.com/blog/idempotency).

A newer version of Stripe's system works differently. It [tries failed work again](https://docs.stripe.com/api-v2-overview#idempotency), and recognises a label for 30 days. Most of Stripe still uses the older behaviour.

How does the label check work inside? Brandur Leach, who used to work at Stripe, [wrote in 2021](https://brandur.org/fragments/idempotency-key-draft) that the database simply refused to store the same label twice. A more elaborate design gets passed around as Stripe's, but it comes from [a demonstration Leach wrote](https://brandur.org/idempotency-keys) for an imaginary taxi app.

Why save an error instead of cleaning it up and trying again? Databases can often undo a half-finished job as if it never happened. Leach's explanation is that [this doesn't help once a request has gone to a bank](https://news.ycombinator.com/item?id=27732019). Stripe can undo what is in its own records. It can't undo what it has already asked someone else to do.

### Stripe had a bug like mine

A security researcher found that Stripe itself had [a discount that could be used more than once](https://www.hackerone.com/blog/how-business-logic-vulnerability-led-unlimited-discount-redemption). It was a one-time offer of \$20,000 in payments without fees. The researcher sent the request to accept it 30 times at once, and it was applied 30 times.

Stripe added a check. The researcher showed that it still failed when requests arrived close enough together, because two copies could both look, both see "not used yet", and both go ahead. The second fix held, and the researcher was paid \$5,000.

My shop needed the same protection. Looking in the list and writing to it have to happen as one step that nothing else can get between, or two copies arriving together both count as new.

## Telling the shop it was paid

<Figure
  src="/img/stripe/three-parcels.webp"
  alt="A hand holding a printing block beside three identical red parcels, framed like a painted truck."
  caption="One payment, stamped out three times: what my practice shop did. Painted as Pakistani truck art."
/>

Now Stripe sends the lamp shop a message: this payment succeeded. This is the exact step I fixed in my lab, and [Stripe's instructions to shops](https://docs.stripe.com/webhooks) ask for the same three checks I ended up with.

1. **A signature.** Stripe and the shop share a secret. Stripe combines it with the message to produce a code, and the shop does the same and compares. Change one letter of the message and the codes no longer match.
2. **A time.** The time is part of what gets signed. By default, Stripe's own code for shops refuses anything more than 5 minutes old.
3. **A number.** Each event has its own ID. The shop writes down the ones it has handled and skips repeats. Stripe warns that repeats happen even when nobody is attacking, because it keeps trying for up to three days if a shop doesn't answer.

<Exchange
  title="What each of the three checks catches"
  caption="A forged message fails on the signature. An exact copy passes that check, so it takes the number or the time to stop it."
  legend={{ them: "Stripe", ours: "The shop", danger: "An attacker" }}
  lanes={[
    { id: "stripe", name: "Stripe", icon: "servers", owner: "them" },
    { id: "shop", name: "Lamp shop", icon: "shop", owner: "ours" },
    { id: "thief", name: "Attacker", icon: "person", owner: "danger" },
  ]}
  moments={[
    { from: "stripe", to: "shop", says: "paid: signed, 12:00, event 41" },
    { at: "shop", does: "All three checks pass. It writes down 41 and ships the lamp" },
    { from: "thief", to: "shop", says: "a forged “paid” message", bad: true },
    { at: "shop", does: "The signature is wrong. Refused" },
    { then: "Two minutes later, at 12:02" },
    { from: "thief", to: "shop", says: "an exact copy of event 41", bad: true },
    { at: "shop", does: "The signature is right, but 41 is already written down. Skipped" },
    { then: "An hour later, at 13:00" },
    { from: "thief", to: "shop", says: "the same copy again", bad: true },
    { at: "shop", does: "More than 5 minutes old. Refused" },
  ]}
/>

There is more in those instructions that my lab didn't cover. Messages can arrive in the wrong order, so a shop can't assume "refunded" comes after "paid". And when the shared secret is changed, the old and new ones can both work for up to 7 days, so that nothing breaks during the switch.

One of my own ideas was to accept messages only from the payment company's network. Stripe does publish [the addresses it sends from](https://docs.stripe.com/ips), but it says to check the signature as well, and [a talk by its staff in 2026](https://stripe.com/en-cz/sessions/2026/building-security-first-stripe) explains why. An attacker can open their own Stripe account, make a real payment there, and tell Stripe to send the message to *your* shop. It comes from Stripe's real address, and it isn't about your money.

### Is there something better than a shared secret?

I asked this too. The trouble with a secret is that whoever steals it can use it. In August 2026 someone published [working Stripe keys belonging to about 659 shops](https://securityaffairs.com/197504/cyber-crime/50000-stripe-secrets-leaked-in-public-code.html), along with data taken from their accounts. The researchers who reported it said Stripe itself had not been broken into. The keys were enough.

Stripe does look for leaked keys. It [searches the internet for them](https://docs.stripe.com/security), and GitHub, where programmers share code, alerts it when one turns up there. Sometimes it switches a key off itself. It also says plainly that it [doesn't guarantee to find them all](https://docs.stripe.com/keys-best-practices), and that [losses from a leaked key are the shop's to bear](https://stripe.com/legal/api-key-security).

A smaller fix is available today. A shop can make a key that does only one job. Whoever steals it can do only that job, and there is a second benefit that Stripe's staff described in the same 2026 talk. A thief with a full key succeeds at everything, silently. A thief with a limited one keeps being refused, and the refusals show up.

Stripe is testing a replacement with a small number of customers. Instead of keeping a key for years, the shop's server proves which machine it is and gets [a pass that expires after an hour](https://docs.stripe.com/workload-identity-federation).

Then there are quantum computers. A large enough one could break the method most websites use to agree on a secret code at the start of a connection. Someone could record traffic now and read it years later. Stripe [planned to protect its connections against that by the end of 2026](https://stripe.com/blog/pqc), and in a test from my laptop on 2 January 2027, the new method was in use. That was one connection from one place, so it doesn't show the work is finished. The message signature from my lab isn't the worry. [Stripe says](https://stripe.com/pqc) known quantum attacks don't weaken that kind in any way that matters.

Signatures and certificates of the public kind do need replacing, and Stripe's plan puts those in 2031. The order makes sense once you ask what an attacker can do with a recording. Recorded traffic can be opened later. A forged signature is only useful at the moment it is used, so that part can wait.

## The money can still go back

<Figure
  src="/img/stripe/coins-back.webp"
  alt="A lamp on a bridge between a shop and a house, with a row of coins on the water below it."
  caption="The lamp goes over the bridge to the customer. Weeks later, the money can go the same way. Painted in gouache."
/>

The shop has been told it was paid, and it ships the lamp. Two months later the customer tells their bank they never bought it.

[The money is taken first](https://docs.stripe.com/disputes/how-disputes-work). The card network takes the \$40 from Stripe, and Stripe takes it from the shop along with a fee. Only then does anyone argue. The shop can send evidence, such as a delivery record, and the customer's bank decides. Stripe passes the papers along and has no vote.

<Exchange
  title="In a dispute, the money moves before the argument"
  caption="The shop has lost the $40 before it can say anything. Stripe passes the evidence on and has no vote."
  legend={{ person: "The customer", outside: "Banks and the card network", them: "Stripe", ours: "The shop" }}
  lanes={[
    { id: "customer", name: "Customer", icon: "person", owner: "person" },
    { id: "bank", name: "Customer's bank and network", icon: "bank", owner: "outside" },
    { id: "stripe", name: "Stripe", icon: "servers", owner: "them" },
    { id: "shop", name: "Lamp shop", icon: "shop", owner: "ours" },
  ]}
  moments={[
    { from: "customer", to: "bank", says: "I never bought this" },
    { from: "bank", to: "stripe", says: "takes back $40" },
    { from: "stripe", to: "shop", says: "takes back $40, plus a fee" },
    { then: "Only now does anyone argue" },
    { from: "shop", to: "stripe", says: "here is the delivery record" },
    { from: "stripe", to: "bank", says: "passes it on" },
    { at: "bank", does: "the customer's bank decides" },
  ]}
/>

It can take months. Customers usually have 120 days to complain, shops get one to three weeks to answer, and the bank may take another 60 to 75 days. Outside Mexico, the fee is generally not returned even if the shop wins.

Through all of this, Stripe's record of the original payment [still says "succeeded"](https://docs.stripe.com/payments/payment-intents/verifying-status). The dispute is recorded separately. So "succeeded" means the payment went through. It doesn't mean the shop gets to keep the money.

It also leaves Stripe exposed. If the shop has closed and its account is empty, the network has already taken the money from Stripe. That is my inference, and it would explain why a new shop waits longer for its first transfer.

## Checking that the money is right

<Figure
  src="/img/stripe/one-pot-left-full.webp"
  alt="Five pots in an embroidery hoop. Four are empty and one is overflowing with coins."
  caption="Every pot should end up empty. The full one is the one to look at. Stitched in a hoop."
/>

The lamp has shipped. How does Stripe know that \$40 really ended up where it should?

It keeps a record it calls Ledger, and [described it in February 2024](https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement). Every movement is written down twice, once where the money leaves and once where it arrives. Nothing is ever edited. If an entry is wrong, it is reversed and done again, so the mistake and the correction both stay on record.

This is also how it spots trouble. The \$40 passes through holding accounts on its way to the shop, and when everything is finished those accounts should be empty. So Stripe looks for the ones that aren't. Money left over means something is missing, late or wrong.

Stripe's own picture for this is plumbing: when everything has settled the tanks are full and the pipes are empty, and "if there is water stuck in the pipes, then you have a problem".

Take the lamp. When the payment is made, \$40 goes into an account for money not yet passed on. When it is released, \$40 comes out and goes to the shop's balance. If the second entry never arrives, or arrives with the wrong label on it, the first account is stuck at \$40. Nobody has to know what went wrong to see that something did.

<Plan
  title="A holding account that should end up empty"
  caption="Both rows start with the same $40. In the second, the last entry never arrives, and the account that should be empty shows it."
  legend={{ person: "The customer", them: "Stripe's holding account", ours: "The shop's balance", danger: "Something is wrong here" }}
  parts={[
    { id: "pay1", name: "Payment", icon: "person", owner: "person", at: [1, 1] },
    { id: "hold1", name: "Holding account", icon: "pot", owner: "them", at: [2, 1], note: "$40 in, $40 out. Empty" },
    { id: "shop1", name: "Shop's balance", icon: "shop", owner: "ours", at: [3, 1] },
    { id: "pay2", name: "Payment", icon: "person", owner: "person", at: [1, 2] },
    { id: "hold2", name: "Holding account", icon: "pot", owner: "danger", at: [2, 2], note: "$40 in, nothing out. Stuck at $40" },
    { id: "shop2", name: "Shop's balance", icon: "shop", owner: "ours", at: [3, 2] },
  ]}
  arrows={[
    { from: "pay1", to: "hold1", says: "$40" },
    { from: "hold1", to: "shop1", says: "$40" },
    { from: "pay2", to: "hold2", says: "$40" },
    { from: "hold2", to: "shop2", says: "$40", lost: true },
  ]}
/>

Empty accounts can still hide a problem. If a payment never reached Ledger at all, nothing would be left over. So Stripe also checks that every record in the systems feeding Ledger has a matching entry, and notices when records it expects don't turn up.

This is a real limit of bookkeeping and not only of Stripe's. An accounting textbook puts it directly: [you can have errors and still be in balance](https://openstax.org/books/principles-financial-accounting/pages/3-6-prepare-a-trial-balance).

Most of what these checks find isn't a slip in the books. Stripe says the alarms mostly point to real faults somewhere else, and that banks and card networks regularly send it broken reports.

There is one more separation. The balance a shop sees and the cash moving between banks are [tracked as two different things](https://stripe.dev/blog/transcending-borders-stripes-global-money-management-platform), and Stripe lets them differ for a while. If a bank is a day late, the shop can still be paid on time, out of a reserve Stripe keeps for that. In a crisis, it says it can pause activity to stop the two drifting too far apart.

In the February 2024 article, Stripe said 99.99% of the money was fully recorded and checked within four days. I found no outside check of the figure, and no newer one. I also couldn't find out how Stripe compares its own records with the banks' for ordinary payments.

What happens when a company gets this wrong? Synapse, a different company that has nothing to do with Stripe, went bankrupt. In January 2025 the court-appointed trustee estimated that [between \$65 million and \$95 million was missing](https://cravath.com/a/web/nPS3L91uPQPUZ8onarxmyt/9NsX2A/9890-474-01_08_2025-pacer474-main-document-012731-00001-central-district-of-california.pdf), and said the exact amount and the cause had not been clearly established, partly because the records didn't match and partly because there wasn't enough money to pay for the work.

## Keeping Stripe's own people and computers in check

<Figure
  src="/img/stripe/hook.webp"
  alt="A red and orange fish facing a large hook whose top is shaped like a key."
  caption="The hook is also a key. Fake emails are after passwords. Drawn in the Madhubani style."
/>

Everything so far assumes that the attacker is outside.

In a [2017 paper](https://www.blackhat.com/docs/us-17/wednesday/us-17-Burnett-Ichthyology-Phishing-As-A-Science-wp.pdf), Karla Burnett, a security engineer at Stripe, described sending fake emails to the company's own staff. One copied an Amazon sign-in page. Of the people who opened it, more than a quarter typed in both their password and their one-time code. They had been trained on that very page three months before.

The paper has other results that are still useful. A nicer-looking fake worked better than an accurate one. Real GitHub emails were plain text, and when Stripe's test copied that, 10% of readers clicked. A well-designed version that looked nothing like the real thing got 50%. And technical staff were caught as often as everyone else.

Burnett didn't conclude that people needed more training. Stripe changed the sign-in so that a stolen password is useless. Today, [it says](https://docs.stripe.com/security), signing in also takes a physical security key and a certificate stored on a Stripe laptop. A certificate is a file that proves who you are, and a fake website can't copy it.

Burnett was careful about what this covers. It protects passwords. It does nothing about an email that appears to come from the boss and asks for a payment.

Signing in isn't the end of it. Stripe says access nobody uses is removed automatically, the most sensitive actions need a second person, and every change to its code is reviewed and written to a log that shows tampering.

Stripe says its servers use certificates with each other too, so both ends of a connection prove who they are. This is called mutual TLS. I had suggested a certificate for my lab as well. I didn't find Stripe offering it to shops, though one competitor, [Checkout.com, does](https://www.checkout.com/docs/developer-resources/api/private-connections).

### Watching what goes out

Most people think of security as stopping things getting in. Stripe also controls what leaves. Most of its outgoing traffic goes through one program, [Smokescreen](https://github.com/stripe/smokescreen), which it has published for anyone to use.

The reason goes back to the message in my lab. A shop tells Stripe where to send its messages, and can type any address it likes. A malicious one could type an address *inside* Stripe, and have Stripe's own servers knock on Stripe's own internal doors. Smokescreen looks up where each request is really going and refuses if the answer is inside.

<Plan
  title="A guard on the way out"
  caption="Smokescreen looks up where the address really leads. One outside Stripe goes through, and one inside is refused."
  legend={{ danger: "A malicious shop", them: "Stripe", outside: "The internet" }}
  walls={[{ name: "Stripe", around: [2, 1, 3, 2], owner: "them" }]}
  parts={[
    { id: "shop", name: "A malicious shop", icon: "person", owner: "danger", at: [1, 1] },
    { id: "sender", name: "Servers that send messages", icon: "letter", owner: "them", at: [2, 1] },
    { id: "guard", name: "Smokescreen", icon: "scale", owner: "them", at: [2, 2] },
    { id: "web", name: "An address outside", icon: "network", owner: "outside", at: [1, 2] },
    { id: "inside", name: "Stripe's internal systems", icon: "servers", owner: "them", at: [3, 2] },
  ]}
  arrows={[
    { from: "shop", to: "sender", says: "send my messages here", bad: true },
    { from: "sender", to: "guard", says: "every request on its way out" },
    { from: "guard", to: "web", says: "outside: let through" },
    { from: "guard", to: "inside", says: "inside: refused", lost: true },
  ]}
/>

It has had a hole of its own. In 2022 someone found that [putting square brackets around an address](https://github.com/advisories/GHSA-qwrf-gfpj-qvj6) got past its list of blocked sites. That was fixed, and I found nothing saying it was ever used against Stripe.

### The same fence for AI

Stripe now has AI programs that write code without a person guiding each step. They work in a separate area with [no real customer data, no access to the live system and no free access to the internet](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2). It's the same idea as the vault, which limits what the rest of Stripe can reach.

### Who checks Stripe

An outside auditor, Coalfire, found Stripe's controls [effective for the year to September 2026](https://docs.stripecdn.com/5a880cb3df777a3f1dca65ad5b507f65c0d9c5d25ac0c7149a4ee8a697af6883.pdf). The public version of that report doesn't mention the card vault, the security keys or mutual TLS, so for those I only have Stripe's word.

## Changing the system while it runs

Stripe changes its own software all day, and a mistake there could stop payments everywhere.

Its [annual letter from March 2024](https://stripe.com/annual-updates/2023) describes the routine. A change is tried with fake traffic first. Then it goes to one machine and then to 0.5% of real traffic, and the share grows in steps from there. Software watches 55,000 measurements, and if something looks wrong it takes the new code out without waiting for a person. In [2022](https://stripe.com/annual-updates/2022), 1,100 of the 5,978 updates to its main payment system were pulled back this way. That's about 18%, and it counts the safety system working, not outages.

<Plan
  inOrder
  title="How a change reaches everyone"
  caption="At any point, software can take the new code out again without waiting for a person."
  legend={{ outside: "No real payments yet", them: "Real payments" }}
  parts={[
    { id: "fake", name: "Fake traffic", icon: "box", owner: "outside", at: [1, 1] },
    { id: "one", name: "One machine", icon: "servers", owner: "them", at: [2, 1] },
    { id: "half", name: "0.5% of traffic", icon: "scale", owner: "them", at: [3, 1] },
    { id: "more", name: "A growing share", icon: "clock", owner: "them", at: [4, 1] },
    { id: "all", name: "All of it", icon: "network", owner: "them", at: [5, 1] },
  ]}
/>

It doesn't catch everything. The same 2024 letter describes a bad change that reached 1% of the most important traffic for six minutes that February. The shop hit hardest had 39 payments fail.

Testing has the same problem of size. Stripe has more than a million small tests for its main programming language, and running them one after another [would take four months](https://stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo). So it records which files each test touches, and when a file changes it runs only the tests that touched it. A typical change runs about half a percent of them.

More of that code is now written by AI. In February 2026 Stripe said [more than 1,300 changes a week](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) contained no code written by a person, and that a person reviewed each one. By September it wrote that [reviewing had started to become the bottleneck](https://stripe.dev/blog/stripes-payment-method-factory-orchestrating-agents-for-repeated-custom-integrations). I found no figure for how often AI-written changes fail.

### Moving the data while it is being used

Stripe's data is split into more than 2,000 pieces, each on its own group of machines. Pieces sometimes have to move, and payments can't stop while they do.

So it copies the piece, then replays everything that changed during the copying, then compares the two. Only then does it switch over, and [the switch takes less than two seconds](https://stripe.dev/blog/how-stripes-document-databases-supported-99.999-uptime-with-zero-downtime-data-migrations). Stripe calls this "zero downtime". More exactly, requests in that moment are refused and succeed when they are tried again. The retry from earlier in this story is what makes the move invisible.

<Exchange
  title="Moving a piece of data while payments use it"
  caption="Requests keep going to the old machines until the copy matches. The ones refused during the switch succeed when they are tried again."
  legend={{ ours: "Requests from shops", outside: "Where the data was", them: "Where it is going" }}
  lanes={[
    { id: "requests", name: "Requests", icon: "letter", owner: "ours" },
    { id: "old", name: "Old machines", icon: "pot", owner: "outside" },
    { id: "new", name: "New machines", icon: "pot", owner: "them" },
  ]}
  moments={[
    { from: "requests", to: "old", says: "reads and changes, as usual" },
    { from: "old", to: "new", says: "a copy of the piece" },
    { from: "old", to: "new", says: "everything that changed during the copying" },
    { at: "new", does: "compared with the old copy" },
    { then: "The switch, in less than two seconds" },
    { from: "requests", to: "old", says: "refused", lost: true },
    { from: "requests", to: "new", says: "the same request, tried again" },
  ]}
/>

In December 2026 it described going further and [testing database changes on a copy that receives real requests](https://stripe.dev/blog/database-mirroring-how-stripe-tests-database-changes-with-production-traffic), while the answers still come from the original.

### When too many people arrive

A system can also fail because everyone turns up at once. In [2017](https://stripe.com/blog/rate-limiters) it described keeping part of its capacity for the most important requests. Under strain, a shop could still take a payment while another shop's request to list old payments was turned away. I couldn't confirm that it still works that way.

The same article explains one more choice. If the part that limits traffic breaks, it lets everything through. A broken limiter that blocked every payment would be worse than having none.

Today each shop can make [100 requests a second](https://docs.stripe.com/rate-limits) by default. To prepare for its busiest days, Stripe said in [a 2024 talk](https://stripe.com/sessions/2024/building-a-culture-of-system-reliability) that it tests with fake traffic at 20 times the worst case it expects, and breaks several things at once in the live system on purpose.

### When it fails anyway

<Figure
  src="/img/stripe/watchmen.webp"
  alt="Two watchmen sitting with their eyes down on either side of a green door, their lamps still lit."
  caption="Asleep, with the lamps still lit. In 2019 two of Stripe's machines were stuck for four days and still reported that they were healthy. Inlaid in stone, as in parchin kari."
/>

On 10 July 2019, [most requests to Stripe failed](https://stripe.com/rcas/2019-07-10) for 27 minutes, and later that day for another 93. The first failure came from a database that couldn't choose which of its copies was in charge. Two of its machines had been stuck for four days while still reporting that they were healthy. The second, longer failure was caused by the fix for the first.

| Time (UTC) | What happened |
| --- | --- |
| Three months earlier | A database update brings in a hidden fault |
| Four days earlier | Two machines get stuck, and still answer "healthy" when asked |
| 16:35 | The machine in charge fails. No replacement can be chosen |
| 16:36 | The team is alerted |
| 17:02 | Everything is restarted, and payments work again |
| 20:42 | To be safe, they go back to the older version |
| 21:14 | The older version clashes with a newer setting, and payments fail again |
| 22:47 | Fixed |

The update had worked for three months. Going back to the version they trusted is what broke it the second time. And when it broke, the team first assumed it was the same fault again.

One broken piece out of many took down most of Stripe because so many requests were stuck waiting for it. They used up the computers that everything else needed.

<Plan
  title="How one broken piece stops the healthy ones"
  caption="Most requests never reached the healthy pieces, because the computers they all share were busy waiting for the broken one."
  legend={{ ours: "Requests from shops", them: "Working", danger: "Broken" }}
  parts={[
    { id: "requests", name: "Requests", icon: "letter", owner: "ours", at: [1, 1] },
    { id: "shared", name: "Shared computers", icon: "servers", owner: "them", at: [2, 1] },
    { id: "healthy", name: "Healthy pieces of data", icon: "pot", owner: "them", at: [3, 1] },
    { id: "broken", name: "The broken piece", icon: "pot", owner: "danger", at: [2, 2] },
  ]}
  arrows={[
    { from: "requests", to: "shared", says: "requests of every kind" },
    { from: "shared", to: "broken", says: "asks, and waits", bad: true },
    { from: "shared", to: "healthy", says: "most never get this far", lost: true },
  ]}
/>

It had happened in a simpler way before. In October 2015 someone asked for an old database index to be replaced with a new one. [The tool split that into two jobs, "add" and "remove", and the remove ran first](https://web.archive.org/web/20160426180240/https://support.stripe.com/questions/outage-postmortem-2015-10-08-utc). About two thirds of requests failed for around 90 minutes.

Stripe published what went wrong and what it planned to change. I found no later report saying the changes were finished, and no explanation that detailed for any outage since. Its public status page lists more recent problems, [including two and a half hours of errors in March 2025](https://www.stripestatus.com/incidents/xfftgfjqq36g), but rarely says why.

Some of those weren't Stripe's fault. In July 2026 a check on Mastercard payments failed because [a certificate at Mastercard had expired](https://www.stripestatus.com/incidents/s6hpm263c04x).

How often does it work, overall? Stripe gives three figures. It says its record is 99.999% of the time. Its [target is 99.9995%](https://stripe.dev/blog/building-a-data-plane-from-scratch-stripes-own-high-performance-distributed-proxy), which allows about 13 seconds of failure a month. For the four days around Black Friday 2025 it claimed [more than 99.9999%](https://stripe.com/newsroom/news/bfcm2025), and a later guide of its own says more than 99.999% for the same days. I found no explanation of how any of them is measured.

## What changes at the border

I also wanted to know how this works internationally. The signature on a message works the same everywhere. What changes is who is allowed to do what.

- **Who may connect to the card networks.** In most of Europe a Stripe company connects to them itself. In Japan and India [it works through a local company](https://stripe.com/legal/acquirer-disclosure). In the US it uses several banks, including a special-purpose one of its own.
- **Where the data may be kept.** India requires payment data to be [stored only in India](https://taxguru.in/rbi/reserve-bank-india-payment-systems-operational-governance-directions-2026-2.html). The rule was reissued on 24 December 2026, so explanations written before then cite the version it replaced. The central bank's own site refused automated access, so this link is to a republished copy.
- **Whether a card number may be kept at all.** In India, shops and payment companies [can't store them](https://docs.stripe.com/india-network-tokenization). Stripe uses a stand-in issued by the card network.
- **Whether the customer must prove who they are.** Europe and the UK require a second check for many online payments. European regulators found card fraud [17 times higher](https://www.eba.europa.eu/publications-and-media/press-releases/joint-eba-ecb-report-payment-fraud-strong-authentication-remains-effective-fraudsters-are-adapting) when the money went outside the region, where the check isn't required. That's a comparison, and it doesn't prove the check is the only reason.
- **Whether data may leave.** Moving personal data from Europe to the US depends on an agreement between the two. The EU's top court [struck down the last two](https://curia.europa.eu/jcms/upload/docs/application/pdf/2025-09/cp250106en.pdf), and the current one is being appealed. Stripe's [privacy page](https://stripe.com/legal/privacy-center) says it has other legal arrangements ready if this one falls too.
- **Who may be served.** Stripe [refuses business](https://stripe.com/legal/restricted-businesses) connected to Cuba, Iran, North Korea, Syria and three occupied regions of Ukraine, and says its reasons are legal, contractual and commercial.

Rules can also decide how much of Stripe a country gets. In India, Stripe is [open to new businesses by invitation only](https://docs.stripe.com/india-accept-international-payments).

And the rules move. On 15 December 2026 the European Parliament approved a replacement for Europe's payment law. Lawyers who follow it [expect it to apply from late 2028 or early 2029](https://www.stibbe.com/publications-and-insights/what-changes-now-that-the-european-parliament-has-adopted-psd3-and-the), so this section will go out of date first.

## What I couldn't find

- How Stripe avoids repeating *its own* requests to banks and card networks. This is the question I started with, one level up, and I found no public answer.
- How often it changes its internal keys, or how the vault's keys are arranged.
- Any independent test of its fraud scores.
- Any confirmed break-in to Stripe's main systems. I searched the web and not court or regulator records, so this means "not found" and nothing stronger. In 2019 a flaw at one of its suppliers [may have exposed the details of about 2,670 people](https://oag.ca.gov/system/files/Sample%20Notice.pdf) who had used Stripe to set up a company. Stripe said it had no evidence that anyone had looked.

Some of what I did find is old, and I've put the year beside it. A company can change a lot after 2017.

My practice shop still forgets which messages it has handled every time it restarts. A real one would keep them in a database.
