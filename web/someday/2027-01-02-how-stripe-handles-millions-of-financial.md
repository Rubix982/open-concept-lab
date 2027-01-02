---
title: "How Stripe handles millions of financial requests securely"
kind: learn
status: tried
link: /writing/how-stripe-moves-money-when-any-step-can-fail
why: "I am unsure how a multi-million dollar company like Stripe handles such security issues on an international level."
references:
  - title: "Stripe docs: Receive events in your webhook endpoint"
    url: "https://docs.stripe.com/webhooks"
    note: "Signatures, a secret per endpoint, duplicates, retries for up to three days."
  - title: "Stripe docs: Security at Stripe"
    url: "https://docs.stripe.com/security"
    note: "Mutual TLS between internal servers, separate infrastructure for card numbers, PCI Level 1."
  - title: "Stripe docs: Domains and IP addresses"
    url: "https://docs.stripe.com/ips"
    note: "The published webhook addresses, with seven days' notice of changes."
  - title: "opz lab 06: replay attack via insecure webhooks"
    url: "https://github.com/Rubix982/opz/tree/main/labs/06-webhook-replay"
    note: "The small version: one shop, one payment message."
---

Written on 2 January 2027 and linked from this page. It came out of opz lab 06, where one payment shipped an order three times.

**Questions I started with.**

- What happens to one payment, step by step, from the shop's request to the bank and back?
- How does a retried request avoid charging a card twice?
- Where do card numbers go, and who inside the company can reach them?
- How are secrets and keys stored, rotated and limited, so that one leak stays small?
- How does it stay up, and stay correct, under millions of requests?
- What changes between countries: card networks, data rules, extra customer checks?
- What has gone wrong in public, and what did they change afterwards?

**The plan for researching it.** Stripe's docs and engineering blog first, then talks, incident reports and the card industry's own standard (PCI DSS). Every claim gets a source. Keep what Stripe states apart from what outsiders infer, since most of the internal design isn't public.
