# Supabase setup

The account and quote forms use Supabase Auth, a private database, private file storage, and Edge Functions. Do not put a service-role or secret key in this website.

1. Create a Supabase project and enable email/password sign-in in **Authentication → Providers**.
2. Run the full contents of `supabase-schema.sql` in the Supabase SQL Editor. Measurement rows and quote submissions have row-level security enabled; only the trusted Edge Functions can access quote records and private attachment objects.
3. Keep the project's URL and publishable/anon key in `supabase-config.js`. A publishable key is intended for browser use. Never put a `service_role` or secret key in this website.
4. In **Authentication → URL Configuration**, set the Site URL to `https://piracyisvalid41.github.io/Oxide/` and add `https://piracyisvalid41.github.io/Oxide/account.html` to the allowed Redirect URLs.
5. Install and authenticate the Supabase CLI, then link the project and deploy both functions from the repository root:

   ```text
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy submit-quote
   supabase functions deploy delete-account
   ```

   Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. The service-role key must stay server-side.
6. Publish the static site over HTTP(S). Opening pages directly as `file://` will not load their JavaScript modules.

Quote requests allow up to five JPG, PNG, WebP, TXT, or Markdown files, 2 MB per file and 5 MB total. These limits keep multipart requests within the Edge Function request limit. The server validates file extensions, MIME types, image signatures, text encoding, and size, and limits each email to three submissions per ten minutes. Attachments are held in a private bucket. Submissions are available in the Supabase `quote_requests` table and `quote-attachments` storage bucket; this setup does not send an email notification.

Signed-in quote requests are linked to the account. Account deletion removes those quote records and files, plus the saved measurement profile. Quote requests submitted without signing in are not linked to an account and are not removed when an account is deleted.
