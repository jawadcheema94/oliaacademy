# GradeUp International (Next.js)

Next.js 16 (App Router) version of www.gradeupinternational.com.

```bash
npm install
npm run dev                    # http://localhost:3000
npm run build && npm start     # production
```

## Layout

- `app/(site)/…` – the public pages (one `page.tsx` per URL), with the shared header/footer in `app/(site)/layout.tsx`.
- `app/(portal)/…` – sign-in and tutor-application screens (full-screen layout, no header/footer).
- `components/` – Header (mega menus, mobile menu), LeadForm (free-trial form), ContactForm, PhoneField, bottom CTA bar.
- `app/api/leads/route.ts` – receives free-trial and contact form submissions.
- `app/site.css` – the site's compiled stylesheet (Tailwind output). Use only class names that already exist in it, or add CSS there.
- `lib/nav.json` – menu links; `lib/form-options.json` – subjects per curriculum in the lead form.
- `public/` – images, fonts, icons, favicon, manifest, RSS feed.

## Leads

Form submissions are validated and logged by `/api/leads`. To deliver them somewhere (Zapier, Make, Slack, a CRM),
set `LEADS_WEBHOOK_URL` in the environment; each lead is POSTed there as JSON.

## Regenerating pages

`scripts/convert.mjs` built the pages from a saved copy of the old site (`npm run convert`, expects it at
`../original/www.gradeupinternational.com`). Running it again overwrites every generated `page.tsx`.
Once you start editing pages by hand, stop using it.
