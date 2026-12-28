# Using and running Yaani

For what Yaani is and why, start with the [README](../README.md).

## Add the check to a site

```html
<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit">Agree</button>
</form>
```

After a pass, the form carries a one-time token in `yaani-response`. Your server must check it with `POST /api/v1/siteverify` before accepting anything. The locked button alone is not protection. `apps/yaani/app/demo/loan` and `apps/yaani/lib/demo.ts` are a working example.

Get a site key in the [portal](https://yaani.angarkar.tech/portal): add your terms as a PDF or text, pick the clauses that cost money, approve the questions and publish. Yaani suggests clauses, but code reads every figure from your terms and works out every answer. It handles five kinds of clause so far, listed in [the specification](SPEC.md#8-developer-portal).

## Add the summary to a site

```html
<script src="https://yaani.angarkar.tech/summary.js" async></script>
```

That is all: no sign-up and no key. Visitors get an "Explain this page" button, and selecting text offers to explain just that. Put `data-yaani-terms` on the element that holds your terms to read only that, and add `<div class="yaani-summary"></div>` to choose where the button goes.

## Use it on any other site

Download and unzip [the extension](https://yaani.angarkar.tech/yaani-extension.zip) (or use `apps/extension`), open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick the folder. Then press the Yaani button on any page, or select text and choose "Explain with Yaani". It reads a page only when asked. It cannot read Chrome's own pages. In a PDF, select text and right-click.

On a phone, open `/read` and paste the terms. Remove personal information first. Yaani sends them for analysis only when you press Explain.

When two points cover distinct topics, choose **Check I understood**. Pick the term that applies to a situation or type its number. Yaani shows the evidence and offers a different situation after a mistake. Neither the summary nor this practice can unlock an Agree button.

## Setup

Needs Node 24. Copy `.env.example` to `.env` and add a Sarvam API key. Without a key, typing still works and speaking does not.

Optionally set `SARVAM_API_KEY_SECONDARY` on the server. If Sarvam reports an empty balance (HTTP 402), Yaani resends the failed operation with this key and uses it for the rest of that web request. The next request starts with `SARVAM_API_KEY` again. Rate limits, seat budgets and invalid keys never trigger a switch.

When Sarvam says that it's busy (HTTP 429 or 503), Yaani waits and tries again, a little longer each time, for up to about 15 seconds in one visit. Somebody who has just answered waits about 3 seconds, and somebody who is practising waits less than 2, because code can carry on without Sarvam there. On the pay-as-you-go plan, Sarvam 105B takes [60 requests a minute](https://docs.sarvam.ai/api/getting-started/rate-limits). One comparison of the sample policy sends 11, so about five a minute fill it.

Yaani asks for every written reply in Sarvam's JSON mode (`response_format`). Without it, Sarvam 105B sometimes put one bracket too many in its reply, and the page had to say that it couldn't help. A reply that still can't be read is asked for once more. Yaani never guesses what a broken one meant.

Use a second organisation with its own credits and permission to process the same audio, text and documents. [Sarvam shares credits across an organisation](https://docs.sarvam.ai/api/getting-started/errors-troubleshooting). Document jobs stay with the account that accepted them. [Practice calls](PRACTICE-CALL.md) always use the agent's workspace key.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev -w @yaani/web   # http://localhost:3000, with the samples at /demo/loan and /demo/gym
```

## Deploy

Merge to `main`. When the tests, types and build pass, GitHub Actions deploys to https://yaani.angarkar.tech and then runs `node scripts/check-live.mjs`, which fails the run if the live site is broken. To deploy again without a change, press "Run workflow" on the CI action.

It uses one GitHub secret, `NETLIFY_AUTH_TOKEN`. The app's own secrets stay in Netlify. To go back, open the site's Deploys page in Netlify and publish an earlier one.

## Layout

| Path | Purpose |
|---|---|
| `apps/yaani` | Website, widget, `v1.js` and the API |
| `apps/extension` | Chrome extension. `page.js` is shared with `/summary.js` |
| `apps/yaani/app/demo` | Fictional sample companies. They use the public script and token check, like any other site |
| `apps/yaani/app/portal` | Developer portal. Its rules are in `apps/yaani/lib/portal.ts` |
| `packages/core` | Pure functions: reading amounts, grading, quotes, building questions from terms, and the words Yaani says |
| `docs` | [Requirements](BRD.md) and [specification](SPEC.md) |
| `dubbing` | What Sarvam Content Studio said in the homepage guide, and our changes |
| `cowork` | How a Cowork agent tries to trick our questions, and what Cowork drafted for the practice page |
| `scripts/readme-art` | Draws the pictures in `assets/readme` from the site's own font and character. To change one, edit its words there, then run `npm run build` and `node scripts/readme-art/draw.mjs` |
