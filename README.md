# Critical Care Academy

A free, installable, mobile-friendly SICU/CVICU learning platform.

## Features
- Twelve nursing study modules with physiology, clinical pearls, and diagrams
- Adaptive question bank with answer rationales, weak-topic review and practice history
- Clinical reasoning cases
- Personal lesson and notes editor
- Supabase login and cloud-synced progress
- Installable PWA (iPhone Safari > Share > Add to Home Screen; Chrome > Install app)
- Export/import personal workspace as JSON

## Deployment
1. In this repository, visit **Settings > Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select **main** and **/(root)**, then **Save**.
4. URL: https://saifullasyed03.github.io/Critical-Care-Academy/
5. In Supabase **Authentication > URL Configuration**, set Site URL to the GitHub Pages URL above, and add that URL under Redirect URLs. Save.
6. In **Authentication > Providers > Email**, enable email login and set your desired confirmation option. Signup may need an email confirmation before first login.

## Architecture and safety
GitHub Pages hosts only static public files. Supabase Auth is the login provider, and `public.learning_workspaces` stores a JSONB workspace per authenticated user with row-level security. The public `config.js` contains only a **publishable key**, not a secret key. Never place credentials, identifiable patient data, or restricted hospital documents in this public repository.

No paid AI API is included. The lesson editor stores your own content; it does not automatically process PDF/PPTX uploads or generate AI lessons. The service worker caches public static files; sign-in and cloud synchronization require a network connection.

## Content updates
Expand the curriculum in `content.js` (public), or add private personal lessons through the Notebook in the app. For future curriculum imports, maintain the fixed content separately from user progress.

Educational content is introductory and does not replace hospital-specific protocols, supervising clinicians, or current critical-care guidelines.
