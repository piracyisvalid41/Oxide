# Account setup

The account page uses Supabase Auth and a private `measurement_profiles` table.
It is not active until a Supabase project is configured.

1. Create a Supabase project and enable email/password sign-in in **Authentication → Providers**.
2. Run the contents of `supabase-schema.sql` in the Supabase SQL Editor. Row-level security policies restrict profile access to the signed-in owner.
3. In `supabase-config.js`, replace `YOUR_PROJECT_ID` and `YOUR_SUPABASE_ANON_KEY` with the project URL and publishable/anon key from the Supabase project API settings. Never put a `service_role` or secret key in this website.
4. In **Authentication → URL Configuration**, set the Site URL to `https://piracyisvalid41.github.io/Oxide/` and add `https://piracyisvalid41.github.io/Oxide/account.html` to the allowed Redirect URLs. The sign-up flow redirects confirmation links to the account page.
5. Serve the site over HTTP(S), such as with a local development server or static host. Opening `account.html` directly as a `file://` URL will not load its JavaScript module.

Users can create an account, sign in, save or update optional measurements, change between inches and centimeters, and delete their saved measurements. The site does not store passwords; Supabase Auth handles them.
