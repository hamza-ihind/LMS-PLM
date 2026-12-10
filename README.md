# PLM Academy

A learning platform for Product Lifecycle Management (PLM) courses, built for Segula Technologies.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS + shadcn/ui · PostgreSQL + Prisma 7 · Better Auth · Resend

## Roles

| Role | How you get it | Can do |
| --- | --- | --- |
| Super admin | The first one is created by the seed script from `SUPER_ADMIN_*` env vars; a super admin can make any other account a super admin in **Admin → Users** | Everything. Can't be demoted or removed from the app. |
| Admin | Promoted by an admin in **Admin → Users** | Everything except changing super admins or creating new ones |
| User | Signs up at `/signup` and confirms their email | Takes courses |

## Run it locally

1. Install Node.js 20+ and have a Postgres database (local, or a free [Neon](https://neon.tech) database).
2. Copy the env file and fill it in:
   ```bash
   cp .env.example .env
   ```
3. Install, create the tables, and create the super admin:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```
4. Start the app and open http://localhost:3000:
   ```bash
   npm run dev
   ```

Without `BLOB_READ_WRITE_TOKEN`, uploaded documents are saved in `./.uploads`. Without `RESEND_API_KEY`, confirmation and password-reset emails are printed in the terminal (or the Vercel logs), so you can click the links from there. An admin can also click **Confirm email** next to an unconfirmed account in **Admin → Users**.

## Course content

Each section holds items of four kinds, added from the admin course page:

- **Documents**: PDF, Word or PowerPoint uploads. PDFs open in the browser; the others download.
- **Text pages**: written in Markdown (headings, lists, tables, links).
- **Videos**: paste a YouTube or Vimeo link to embed it, or a direct .mp4/.webm link. Any other link is shown as a button.
- **Quizzes**: questions with two or more answers; tick every correct one (several ticks make it a "choose all that apply" question). Learners pass at the pass mark (70% by default), which marks the quiz as done. Answers are graded on the server and never sent to the browser.

## Certificates

When a learner finishes every item in a course, the course page offers **Download certificate**. The first download issues a certificate with a unique ID (like `2H2A-ACPJ-2AMU`) and the PDF shows the learner's name, course, date and a link to `/verify/<ID>`, where anyone can check it is genuine.

- Set `CERTIFICATE_ISSUER` to change the name printed on certificates.
- Add a PNG logo at `public/certificate-logo.png` to print it at the top instead of the name.

## Deploy to Vercel

1. Import the repository in Vercel.
2. Add a Postgres database (for example Neon from the Vercel Marketplace) so `DATABASE_URL` is set.
3. Add a Blob store (Storage → Blob) so `BLOB_READ_WRITE_TOKEN` is set. Course documents are stored there as private files.
4. Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (your Vercel URL), `RESEND_API_KEY`, `EMAIL_FROM` and the `SUPER_ADMIN_*` variables.
5. Apply migrations and seed once against that database from your machine:
   ```bash
   DATABASE_URL="<production url>" npm run db:deploy
   DATABASE_URL="<production url>" SUPER_ADMIN_EMAIL=... SUPER_ADMIN_PASSWORD=... npm run db:seed
   ```

Note: Resend's test sender (`onboarding@resend.dev`) only delivers to the email that owns the Resend account. To email other people, verify a domain in Resend and change `EMAIL_FROM`.

## Project layout

```
prisma/schema.prisma      Data model: users, groups, courses → chapters → sections → elements, progress, certificates
prisma/seed.ts            Creates the first super admin
src/lib/auth.ts           Better Auth server config (email + password, verification, reset)
src/lib/session.ts        getCurrentUser / requireUser / requireAdmin (use these in pages and actions)
src/proxy.ts              Redirects signed-out visitors away from /dashboard and /admin
src/app/(auth)/           Login, sign-up, forgot and reset password
src/lib/storage.ts        Document storage (Vercel Blob, or ./.uploads locally)
src/lib/access.ts         Who can see which course (public, private by group, drafts for admins)
src/app/api/files/        Serves documents after an access check
src/app/admin/            Admin area: courses, groups, users
src/lib/learning.ts       Catalog and per-user progress queries
src/app/dashboard/        Learner dashboard: available courses with progress
src/lib/certificates.ts   Issues certificate codes and draws the certificate PDF
src/app/verify/           Public certificate verification
src/app/courses/          Course overview, item viewer (documents, text, video, quiz) with mark as done
```

## Roadmap

1. ✅ Foundation: auth, email verification, password reset, roles
2. ✅ Admin course builder: courses, chapters, sections, document uploads, groups
3. ✅ Learner experience: catalog, document viewer, mark as done, progress
4. ✅ Certificates and launch
5. ✅ Text pages, videos and quizzes
