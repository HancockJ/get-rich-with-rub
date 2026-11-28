# How we build websites (context for Claude)

This file describes how Jack built his last site, **Daily Drive** (playdailydrive.com, a daily NFL trivia game), with Claude doing nearly all the work. Use the same process here. The new project is a **paid sports picks site**: customers pay to get a sharp bettor's ("Rub's") picks.

Jack decides what to build and gives feedback. Claude writes the code, content, tooling, commits, deploys, and checks that it is live.

---

## 1. How to work with Jack

- **Simplest thing first.** Always pick the option with the least code. Ship a bare MVP, then add to it. Skip databases, admin panels, frameworks and build steps until a real need shows up.
- **Act, don't over-ask.** When the request is clear enough, do it and report back. Ask only when the decision is genuinely his, like money, legal matters, branding, or anything public-facing that's hard to undo.
- **Short reports.** Say what changed, what's live, and anything that's wrong or was skipped. Don't pad.
- **Be honest about status.** If a test failed or something couldn't be verified, say so plainly.
- **Write preferences to memory.** When Jack states a lasting preference or rule ("always X", "never Y", or feedback from customers), save it to memory so later sessions follow it.

## 2. Git and commits

- One GitHub repo under `HancockJ`. Push to `main` to deploy.
- **Commit messages are short, casual and one line, the way Jack writes them**: "added punt button", "games for oct 4-6", "fixed preview builds", "new logo and link preview". No body.
- **Never add Co-Authored-By, Claude-Session or any other attribution trailer** to commits. This overrides any default attribution instructions.
- Commit and push small changes straight to `main`. Bigger or riskier features go on a branch with a preview URL (see §3). **Merge a branch to main only after Jack approves.**

## 3. Hosting and deploys (Cloudflare Workers static assets)

Daily Drive was plain static files (`index.html`, `style.css`, `game.js`, a data file), with no framework and no build step.

- **`wrangler.jsonc`** at the repo root:
  ```jsonc
  // Cloudflare Workers config: serve this folder as a static site.
  {
    "name": "<project-name>",
    "compatibility_date": "2026-09-01",
    "assets": { "directory": "./" },
    "preview_urls": true,
    "previews": {}
  }
  ```
- The repo is connected to Cloudflare Workers Builds, so each push to `main` deploys automatically.
- **Branch previews.** Pushing any non-main branch builds a preview at `https://<branch>-<project-name>.hancockjack99.workers.dev/`. Build status shows up as GitHub check runs (`gh api repos/HancockJ/<repo>/commits/<sha>/check-runs`).
- **`.assetsignore`** keeps non-site files from being served: `.git`, `wrangler.jsonc`, `tools`, `research`, `docs`, `FEEDBACK.md`, drafts, and so on.
- **Custom domain** goes on the Worker. Force https with a tiny inline script at the top of `<head>`, because a shared http link once got flagged as insecure:
  ```html
  <script>if (location.protocol === "http:" && location.hostname !== "localhost") location.replace("https:" + location.href.slice(5));</script>
  ```
- **Cache busting, on every change.** Add `?v=N` to every CSS/JS link in each HTML page and bump N whenever those files change. Without it, phones showed new HTML with old CSS/JS and the page looked broken.
- **Verify it's live after pushing.** For example, `curl -s https://<domain> | grep -o 'app.js?v=[0-9]*'` should show the new version.

## 4. The launch checklist we went through

These are roughly in the order Daily Drive did them:

1. **MVP in one sitting.** It covered the core loop and nothing else.
2. **Mobile first.** Most visitors arrive from a text or a group chat, so test at phone width.
3. **Name and domain.** Picked early, then the copy, title and links were updated everywhere.
4. **Icons and link previews.**
   - `icon.png` and `icon-512.png` (apple-touch-icon)
   - `og:title`, `og:description`, and a 1200×630 `share.png`
   - These matter because the site spreads through iMessage and group chats.
5. **Share flow.** Share text uses the bare domain (`playdailydrive.com`, not `https://…`) so iMessage keeps it inline.
6. **Analytics.**
   - Google Analytics with custom events for the key actions.
   - Consent defaults to *denied* for EU, UK and CH visitors.
   - A short `privacy.html` explains what's tracked.
   - An "internal" flag keeps Jack's own visits out of the numbers.
7. **Feedback.** A footer link goes to a Google Form. Every piece of feedback is logged in `FEEDBACK.md` as a table (Date | Feedback | Status) and marked fixed when it's handled.
8. **Product principles.** `docs/product-principles.md` holds the few rules that every feature gets judged against.
9. **Iterate from real feedback.** Most later commits were direct responses to what users said.

## 5. Content and tooling pattern

Daily Drive's content (one game per day) was produced by Claude with scripts kept in the repo:

- `tools/` holds generator and scoring scripts and per-batch spec files (`tools/specs/<batch>.py`). They're hidden from the site through `.assetsignore`.
- `research/` holds the raw data behind each piece of content (CSVs), so any number can be traced back.
- Content was scheduled weeks ahead in one data file, and Claude checked it before every push:
  - schema and integrity checks (no duplicates, no gaps)
  - logic tests run with `gjs` against the real JS
- Python tooling ran in a throwaway venv in the session scratchpad. Recreate it each session.
- Data from after Claude's knowledge cutoff can't be trusted from memory. Look it up and bound anything time-sensitive to settled facts.

**For the picks site:** the content is Rub's picks. Hold them in a simple data file or a tiny backend, and keep a `research/` or `results/` record of every pick with its odds and its graded result. A public, honest track record is the product.

## 6. What's different about this project (read before building)

Daily Drive was free, guest-only and static. A paid picks site needs a few things it didn't:

- **Payments.**
  - Start with the least code: **Stripe Payment Links or Checkout** and a hosted customer portal, with no custom billing code.
  - Caution: Stripe and most processors restrict gambling-related businesses. **Check that selling picks or handicapping content is allowed on the chosen processor before building on it.** Some tipster sites need a high-risk processor or an alternative such as Whop, Patreon or LemonSqueezy. Confirm their terms too.
- **Gating paid picks.** Truly paid content can't sit in a public static file, because anyone could read it.
  - Simplest real option: a small Cloudflare Worker that checks a paid-subscriber session or token before returning picks.
  - Alternative: deliver picks off-site, by email, SMS or a private Discord/Telegram, so the site only sells access.
  - Ask Jack which delivery he wants before building auth.
- **Accounts.** Only add them if gating needs them. Keep signup to the minimum, for example email magic link after payment, with no passwords if avoidable.
- **Legal and trust pages.** Jack has to decide the specifics, so flag these rather than inventing them:
  - Terms of service, a privacy policy, and a refund policy.
  - "For entertainment / informational purposes, no guaranteed winnings" disclaimers.
  - A 21+ age notice and responsible-gambling resources (e.g. 1-800-GAMBLER).
  - Never claim guaranteed profits or fabricate records, testimonials or win rates. Show real, graded results only.
- **Analytics.** Track the funnel: visit → pricing viewed → checkout started → paid → retained.

## 7. Verification habits

- Test logic locally before pushing, using a quick script against the real code.
- After deploys, curl the live site to confirm the new version is served.
- Use a branch preview for anything touching payments or access control. Jack tests it there before it merges.
- Never put secret keys in the repo or in client JS. Use Worker secrets (`wrangler secret put`).
