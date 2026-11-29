# SEO and AI-visibility fixes: deploy runbook

Branch `seo-ai-visibility`. Same pattern as `sw-division/`: the patch runs on a fresh download of the
LIVE files, never on the repo's HTML, and writes nothing if any anchor has moved.
Run on the machine that holds the Hostinger SFTP credentials (`SW_SFTP_*` in `.env`).

## What it changes (3 files)

- `index.html`
  - Title: "Roofing, Decks & Outdoor Living in Knoxville, TN | StructureWorks" (was "Knoxville Custom Home Builder").
  - Meta, og and twitter description: "Roof replacement, custom decks and outdoor living across Knoxville and East TN.
    Licensed and insured. Instant roof estimate or free consult: (865) 630-4073." (156 chars)
  - Certifications, Owens Corning first: hero badge "GAF Certified" becomes "Owens Corning Preferred"; roofing card
    names all three; trust strip gets "Owens Corning Preferred Contractor" ahead of GAF and Atlas.
  - FAQ: 3 new questions (roofing brands, roof estimate, office hours), visible on the page and in FAQPage schema.
  - Schema: hours Mon-Fri 8:00-18:00 (Saturday removed); `department` links the roofing division (`/roofing`).
- `contact.html`: visible hours "Mon-Fri: 8AM-6PM" (Saturday line removed) and schema hours to match.
- `llms.txt`: hours, a certifications line, and links to /exteriors and the 6 roofing city pages.

Nothing else is touched. No images, CSS, JS, forms, `.htaccess` or analytics.

## Steps

1. Download `index.html`, `contact.html` and `llms.txt` from the live docroot over SFTP to `live-seo-YYYY-MM-DD/`.
   Keep it as the rollback copy.
2. `node --test seo-ai/test.mjs` (fixture test) then `node seo-ai/apply.mjs live-seo-YYYY-MM-DD out-seo/`.
   Stop if it prints PATCH FAILED.
3. Upload the 3 files in `out-seo/` to the docroot.
4. From the public site: sha256 of each file matches `out-seo/`; homepage title shows the new text; Rich Results
   Test on `/` passes for LocalBusiness and FAQ.

Rollback: re-upload the 3 files from `live-seo-YYYY-MM-DD/`.
