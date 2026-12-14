# Supabase calendar and event-submission setup

The calendar is already wired to Supabase. Visitors can read published events and submit new events for review. Only users listed in `calendar_admins` can approve, reject, edit, publish, unpublish, or delete events.

## 1. Create the project and database

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. In the project dashboard, open **SQL Editor** and choose **New query**.
3. Copy all of [`supabase/calendar.sql`](supabase/calendar.sql) into the editor and click **Run**.

The SQL creates the `events`, `event_submission_contacts`, and `calendar_admins` tables; the public single- and bulk-event submission functions; indexes; review and timestamp triggers; grants; and Row Level Security policies. Public submissions are always saved as unpublished pending events, and submitter contact information is visible only to calendar administrators. Do not disable RLS.

The file is safe to rerun when upgrading an existing calendar. Existing events are assigned `approved` status, so currently published events stay visible. Editing the local SQL file does not update Supabase by itself; run the complete current file in the SQL Editor after pulling this version.

For an existing installation, [`supabase/recurring_events_upgrade.sql`](supabase/recurring_events_upgrade.sql) is the smaller recurring-events-only migration. Recurring events keep the same public page between occurrences. Update the existing ten-day cleanup function as shown in that migration so it deletes only rows where `is_recurring = false`.

## 2. Create each calendar user

1. Open **Authentication > URL Configuration**.
2. Set **Site URL** to `https://discoverleeva.com/calendar`.
3. Add these **Redirect URLs**:

```text
https://discoverleeva.com/calendar
https://discoverleeva.com/calendar/
http://localhost:5173/calendar
http://127.0.0.1:5173/calendar
```

4. Open **Authentication > Users**.
5. Choose **Add user > Send invitation** and enter the person's email.
6. The person opens the email link, arrives on the Calendar page, and creates a password in the form that opens automatically.
7. The database trigger automatically adds the new Auth user to `calendar_admins`. No additional SQL is needed.

Under **Authentication > Email Templates > Invite user**, keep the invite button linked to `{{ .ConfirmationURL }}`. If you use a custom token-hash link instead, send both the token and its type to the Calendar page, for example:

```html
<a href="{{ .SiteURL }}?token_hash={{ .TokenHash }}&type=invite">Accept invitation</a>
```

The Calendar page supports both formats. Invitation links are one-time links and can expire; a user whose link no longer works can enter their email in the Calendar sign-in form and choose **Set or reset password**.

You can alternatively choose **Create new user** and assign a password yourself. Invited and manually created Auth users receive the same calendar permissions.

Before creating users, open **Authentication > Sign In / Providers > Email** and turn off **Allow new users to sign up**. This is required because every Auth user receives calendar access automatically. The site intentionally has no public sign-up form.

To remove someone's calendar access without deleting their login:

```sql
delete from public.calendar_admins
where user_id = (
  select id from auth.users
  where lower(email) = lower('you@example.com')
);
```

## 3. Connect the site locally

1. In Supabase, open the project's **Connect** dialog.
2. Copy the **Project URL** and **Publishable key**. A legacy anon key also works, but never use a secret key or `service_role` key in this website.
3. Copy `.env.example` to `.env.local` and enter the two values:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

4. Restart the Vite development server after changing environment variables:

```bash
npm run dev
```

Open `/calendar`, choose **Admin sign in**, and use the account created above. Invitation links open the password-creation form automatically. Supabase stores and refreshes the session in browser local storage, so the user remains signed in on that device until they sign out or the session is revoked.

## 4. Deploy the live calendar subscription feed

The **Subscribe to calendar** button uses a public iCalendar feed served by the
`calendar-feed` Supabase Edge Function. Calendar apps revisit this URL and pick
up newly published events, edits, unpublishing, and deletions automatically.
Only approved, published events are included; the query still passes through
the existing public Row Level Security policy.

Deploy the function once from the repository root:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy calendar-feed
```

The checked-in [`supabase/config.toml`](supabase/config.toml) makes this one
function public because calendar apps cannot send Supabase authentication
headers. No additional secrets are required: hosted Edge Functions receive the
project URL and public API keys automatically.

Verify the production feed in a private browser window:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/calendar-feed
```

It should return a file named `lee-county-events.ics` with a
`text/calendar` content type. The website derives this URL from
`VITE_SUPABASE_URL`. Set `VITE_CALENDAR_FEED_URL` only if the feed is later
moved behind a custom domain.

Subscribers can use the site button to open Apple Calendar or another installed
calendar app, add the live feed to Google Calendar, or copy the URL for
Outlook's **Add calendar > Subscribe from web** flow. Calendar apps choose their
own refresh schedules, so published changes can take several hours to appear.
Importing a downloaded `.ics` file is only a snapshot and will not keep syncing.

Redeploy `calendar-feed` whenever files under `supabase/functions` change:

```bash
npx supabase functions deploy calendar-feed
```

## 5. Add the production values to GitHub Pages

This repository's Pages workflow is prepared to inject the Supabase values during the build.

1. Open the GitHub repository and go to **Settings > Secrets and variables > Actions**.
2. On the **Secrets** tab, create `VITE_SUPABASE_PUBLISHABLE_KEY` with the Publishable key.
3. Push to `main`. The **Deploy to GitHub Pages** workflow runs automatically.

The public Supabase project URL is already configured in the deployment workflow, so a separate GitHub variable is not required.

Vite embeds both values in the browser bundle. That is expected for a Supabase publishable key; security comes from the SQL grants and RLS policies. A secret or `service_role` key must never be added here.

## 6. Recommended Auth settings

- Require passwords of at least 12 characters and a mix of character types.
- Keep public email signups disabled. Every Auth user is automatically granted calendar access.
- Create only approved calendar users through **Authentication > Users**.
- If access must be revoked immediately, remove the `calendar_admins` row and use **Authentication > Users** to sign the user out or delete/ban the account.

## 7. Review public event submissions

1. Open `/calendar` and choose **Admin sign in**.
2. Open **Manage calendar** after signing in.
3. Use the Pending, Approved, and Rejected tabs under **Review events**.
4. Choose **Approve & publish** to place a submission on the public calendar, or **Reject** to keep it private. Administrators can edit the details before or after making a decision.

Visitors use **Submit events** without creating an account. They can enter one event normally or choose **Upload CSV** to import up to 100 events from a spreadsheet with one shared name and email address. A downloadable template provides the required columns, and the site validates and previews every row before submission. CSV dates may use `YYYY-MM-DD` or `M/D/YYYY`; times may use 24-hour time or values such as `6:30 PM`. The batch is saved atomically, so none of its events are created if any one event fails validation. Submitted events remain invisible to public visitors until an administrator approves them. Deleting an event also deletes its private submitter contact record.

## 8. Event fields

The CSV template uses these columns: `title`, `category`, `start_date`, `start_time`, `end_date`, `end_time`, `all_day`, `venue`, `address`, `website`, and `description`. The public form and administrator editor support the same event details. Public uploads remain pending until review; when a signed-in administrator uses **Import events**, the imported events are approved and published immediately. The administrator editor also controls review, draft/published status, and whether an event is recurring. Marking an event recurring keeps its public event page available between occurrences; update its start and end dates when the next occurrence is scheduled. Times are saved and displayed in `America/New_York` (Eastern Time). Draft events are visible only to calendar admins.

## Production spam protection

The event form includes a honeypot and uses narrow database functions that prevent visitors from approving or publishing their own submissions. CSV submissions are capped at 100 events and 2 MB. Before promoting the form broadly, add a CAPTCHA-backed Supabase Edge Function or equivalent server-side rate limiting to reduce automated submission spam.
