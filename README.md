<img src="assets/icon.svg" width="64" height="64" alt="">

# Yaani

Yaani ("in other words") explains the terms that cost people money, aloud and in their own language, then checks that they understood before they agree.

Built for the Sarvam Year-End Hackathon, 25–30 December 2026.

## Try it

| What | Where |
|---|---|
| Sample loan, the main demo | https://udaan-sample-finance.netlify.app |
| Sample gym | https://dumroo-sample-fitness.netlify.app |
| Yaani website | https://yaani-app.netlify.app |
| Yaani website, own domain | https://yaani.angarkar.tech (connected on 23 December; HTTPS certificate still being issued) |

Udaan and Dumroo are made-up companies. No money moves.

On the loan page, pick Hindi or English and guess how much reaches your bank. Then try answering a question with "yes, I understood": Yaani asks again.

## Progress

As of 23 December 2026.

| Part | State |
|---|---|
| Loan check: guess, reveal, explanations, two questions, agree | Live |
| Gym check | Live. A full pass has not been tested on the live site |
| Hindi and English, speaking or typing | Live. The Hindi still needs a fluent speaker's review |
| One script tag for any site, with one-time passes checked by the site's server | Live |
| Receipt the person can keep or delete | Live |
| Marathi | Next |
| Summary of any page or pasted text | Planned |
| Chrome extension: quick summary, and check I understood | Planned |

**Tested on the live site:** typed passes in both languages, a spoken Hindi pass using recorded test voices, "yes, I understood" asked again, wrong answers sent to a person, and fake or reused passes refused.

**Not tested yet:** speaking on a real iPhone or Android phone, and real people's voices.

## Add it to a site

```html
<script src="https://yaani-app.netlify.app/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="demo_loan"></div>
  <button type="submit">Agree</button>
</form>
```

After a pass, the form carries a one-time token in `yaani-response`. Your server must check it with `POST /api/v1/siteverify` before accepting anything. The locked button alone is not protection. `apps/demo-loan` is a working example.

Only the two sample sites are registered so far, in `apps/yaani/lib/sites.ts`.

## Setup

Needs Node 24. Copy `.env.example` to `.env` and add a Sarvam API key. Without a key, typing still works and speaking does not.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev -w @yaani/web         # http://localhost:3000
npm run dev -w @yaani/demo-loan   # http://localhost:3001
npm run dev -w @yaani/demo-gym    # http://localhost:3002
```

## Layout

| Path | Purpose |
|---|---|
| `apps/yaani` | Website, widget, `v1.js` and the API |
| `apps/demo-loan`, `apps/demo-gym` | Fictional sample sites, on separate origins from Yaani |
| `packages/core` | Pure functions: reading amounts, grading, quotes, and the words Yaani says |
| `packages/demo-kit` | What the two sample sites share, including the token check |
| `docs` | [Requirements](docs/BRD.md) and [specification](docs/SPEC.md) |
