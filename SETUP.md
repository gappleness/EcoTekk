# EcoTekk: what to switch on after this update

Nothing below needs a paid plan or a server. Do these in the Firebase console for project `ecotekk-d0694`.

## 1. Publish the new Firestore rules (required)
Firestore Database → Rules → paste the whole of `firestore.rules` → Publish.
Until you do, ratings, the forum, "Did this fix it?", badges and the admin page will show "unavailable" or "permission denied".
Note: the rules were written carefully but were not run against the Firebase emulator, so test each feature once after publishing.

## 2. Make yourself the first admin
Admins are people with a document at `admins/{uid}`. Nobody can create that from the website the first time.
1. Sign up on the site with a real account (not guest).
2. Firebase console → Authentication → Users → copy your **User UID**.
3. Firestore Database → Start collection `admins` → Document ID = your UID → add one field, e.g. `by` (string) = `console`.
4. Reload the site. An **Admin** link appears in the nav. From admin.html → Members you can make other admins and restrict members.

## 3. Turn on the AI helper (Gemini, free tier)
1. Firebase console → Build → **AI Logic** → Get started → choose **Gemini Developer API**. Stay on the Spark (free) plan.
2. Strongly recommended: Firebase console → **App Check** → register the web app with reCAPTCHA v3, enforce it for AI Logic, then paste the *site key* into `appCheckSiteKey` in `firebase-config.js`. Without App Check, anyone who copies your public Firebase config could spend your free quota.
3. Models are listed in `firebase-config.js` (`ECOTEKK_AI.models`) and tried in order. Gemini model names change; if the helper says it is unavailable, check https://ai.google.dev/gemini-api/docs/deprecations and update the list.
4. Add your site's domain (e.g. `gappleness.github.io`) under Authentication → Settings → Authorized domains if it isn't there.

## 4. Guests
Keep Anonymous sign-in enabled (Authentication → Sign-in method). Guests are now view-only: the rules reject writes from anonymous sessions.

## 5. Protect your keys (5 minutes)
A `.gitignore` now blocks service-account files, `.env`, private keys and tooling junk. `firebase-config.js` is deliberately *not* ignored: it's the public web config and GitHub Pages must serve it. Read `SECURITY.md` and restrict the browser API key to your site's domain.

## What changed, by file
- Rename: "E-waste finder" is now **Drop-off finder** (nav, footer, titles, README). Change it back or rename it in one pass with a find-and-replace.
- `reviews.js` (+ styles in `tracker.css`): ratings + optional comments on `ewaste.html` and `techhelp.html`. Only members who tapped "I went here" can rate.
- `ai-helper.js`, `ai-helper.css`: AI helper on `ewaste.html` and `techhelp.html`; teaser section on `index.html`.
- `tracker.js`, `explore.html`: "I went here" / "I have this issue too" are members-only.
- `auth.js`: `isMember()`, `isAdmin()`, `isRestricted()`, automatic Admin nav link.
- `admin.html`, `admin.js`, `admin.css`: Overview stats, Members (restrict / admin role), Reviews, Community, Resolved.
- `resolve.js`: "Did this fix it?" card on `explore.html`, feeding the admin resolved statistics.
- `forum.html`, `forum.js`, `forum.css`: community forum.
- `badges.js`, `profile.html`: earned badges, level progression and the member profile dashboard.
- `publicProfiles/{uid}`, `member.html`: public member profile cards with badge-unlocked banners, avatar frames, borders and animated names.
- `community-tally.js` is an old unused file (tracker.js has its own tally). It still describes the old guest behaviour; safe to delete.

## 6. New in this update: badges, levels, certifications, Value Lab
1. **Re-publish `firestore.rules`** (step 1 again). It adds review approvals, the "reviews written" marker, certification badges and certification requests. Test each once after publishing (the rules were not run against the emulator).
2. **Certifications are awarded by staff.** When a member reaches a milestone, their profile page files a request automatically (`certRequests/{uid}_{certId}`). Admins review it in **admin.html → Certifications**: the page re-reads the member's live numbers, and Approve only unlocks when the criteria are met. Criteria live in `badges.js` (`CERTS`):
   - Certified Reviewer: 10 approvals on your reviews, across at least 3 different reviews.
   - Certified Tech Guide: 15 replies marked helpful.
3. **Levels** are computed in the browser from numbers the rules protect (see `badges.js`, `XP`): 25 XP per helpful reply, 10 per review written, 8 per review approval, 5 per topic started (first 20), 100 per certification. Level N needs 25 x (N-1)^2 XP.
4. **Old reviews** only count towards "reviews written" after they are edited or saved again (the marker is written with the review). Approvals count from the moment this update is live.
5. **Value Lab** (`simulator.html`) needs no setup. Its numbers come from `valuation.js` (depreciation rate, deductions, repair-cost ranges in `troubleshoot.js`). Tune them there; they are planning figures, not real listings.
6. **Device Explorer guides** now come from `troubleshoot.js` (one guide per issue, with brand notes). To add an issue: add an entry there (a `topic` block for a new one) and it appears in the explorer, the checklist and the Value Lab links automatically.

## 7. Public profile customization
1. Re-publish the complete `firestore.rules` file from this project. The new `publicProfiles/{uid}` rule exposes only the member's public display name and cosmetic selections; it does not expose the private `profiles/{uid}` email document.
2. Existing members get a default public profile the next time they sign in after this update. New members get one during account setup.
3. On **My Space**, members can preview and save their profile banner, avatar frame, border and name animation. Default styles are available to everyone. The gold styles require **Certified Reviewer**; the teal styles require **Certified Tech Guide**. Those certifications remain staff-awarded, and Firestore checks the matching certification document before accepting a locked style.
4. Names in the community forum and review comments link to `member.html`, which shows the public profile and badge showcase. The **Copy public profile link** action on My Space can be used to share it.

### Files added or changed in this update
- New: `member.html`, `member.js`, `profile-customization.js`, `profile-customization.css` (public member pages and badge-unlocked profile cosmetics), plus `badges.css`, `troubleshoot.js`, `troubleshoot.css`, `valuation.js`, `simulator.html`, `simulator.js`, `simulator.css`
- Rewritten: `badges.js` (tracks, XP, levels, certifications, medals), `profile.js` (profile dashboard and customization editor), `auth.js` (creates public profile records on sign-in)
- Changed: `reviews.js`, `forum.js` and `forum.css` (member-name profile links and cosmetic effects), `firestore.rules` (public profile reads and certificate-validated cosmetic writes), existing HTML pages where the new styles/scripts are loaded, plus the existing admin, planner, explorer and Value Lab files listed in the earlier sections.

### Known limits of this update
- Deleting a review in admin.html does not remove the approval credits it earned.
- Level and badge numbers read up to 200 documents per list and show "200+" beyond that.
- Certification requests cannot check the criteria themselves (Firestore rules cannot count documents); staff verify them in the admin tab.

## Known limits
- Restricting a member blocks writes only. Truly disabling an account in Firebase Auth needs the Admin SDK (Cloud Functions), which would need the Blaze plan.
- Statistics read up to 500 documents per list (a "+" shows when capped). Fine for a prototype; use aggregated counters if it grows.
- Reviews show the member's display name publicly.

## 8. Profile banner artwork and custom name colours
- The luxury banner images are bundled in `assets/profile-banners/` (`royal-gold.webp`, `obsidian.webp`, `celestial.webp`, and `evergreen.webp`). Keep this folder in the deployed project; the site loads the images locally and does not need Firebase Storage for them.
- To use your own artwork, replace one of those `.webp` files while keeping the same filename. Alternatively, add another image in that folder and update the matching `background-image` URL and banner option in `profile-customization.css` and `profile-customization.js`.
- The **My Space → Profile customization** editor has an interactive name-colour wheel, a brightness slider, an exact browser colour picker, and a separate accent/trim colour. The chosen name colour is saved with the user's public profile and is used by the selected animation.
- The Royal Gold, Obsidian, Celestial, and Gilded Evergreen banner choices are administrator-only. Publish the updated `firestore.rules` after deploying this update so the server enforces that restriction.
