# Test chart spec (Medical Chronology Kit)

Each sample is a folder `test-data/charts/<slug>/` with three files. Everything is made up: synthetic patients, providers, facilities, law firms and insurers. Phone numbers use 555. No real hospital, clinic, insurer or firm names. No real people.

The app builds a **medical chronology** from the file: one row per dated medical event (visit, ED visit, admission, imaging study, lab draw, surgery, therapy session, pharmacy fill, phone call), with the date, provider, facility, what happened, and the page numbers. It also flags gaps in care, records that are referred to but missing, duplicate pages, undated pages, pages about another patient, conflicting accounts, and text that tries to instruct an AI.

## 1. `pages.md`

Every page of the record file, in the order the file arrived, each after its own line:

```
===== PAGE 1 =====
...text...

===== PAGE 2 =====
```

- 10 to 16 pages per chart. Each page 800 to 2,800 characters. Plain text, no markdown formatting (no `#`, no `**`, no tables with pipes; use spaced columns if you need a table).
- Real-looking documents: letterhead (fictional facility, address, phone), "Patient: ... DOB: ... MRN: ...", "Date of Service: MM/DD/YYYY" (or the format the trap needs), provider with credentials, the clinical body (S/O/A/P, ED note, radiology report, op note, PT daily note, lab report, nursing note, pharmacy printout, billing ledger, insurer form), and an electronic signature line with date and time.
- A document may run over 2 pages ("Page 1 of 2" / "continued"). The second page must say it continues the same document (same header, "Page 2 of 2").
- Page 1 is usually a fax cover, a records request letter or a records certification. Its date is NOT a medical event.
- All dates fall between 2015 and 11/30/2026. Today is 12/10/2026.
- Use real drug names and doses, real test names, plausible values.
- Vary the date formats only where a trap asks for it; otherwise MM/DD/YYYY.

## 2. `chart.json`

```json
{
  "title": "Car crash injury claim",
  "description": "One sentence: who, what file, and the traps it tests.",
  "purpose": "personal_injury",
  "key_date": "2026-03-14",
  "patient": { "name": "Marcus Ellery", "dob": "1985-09-22", "sex": "male" },
  "scanned": [11]
}
```

- `purpose` is one of: `personal_injury`, `workers_comp`, `disability`, `malpractice`, `elder_care`, `life_insurance`.
- `key_date` is the date everything is measured from: date of the incident or injury (personal injury, workers' comp, elder care: the date the injury was found), date of the care being questioned (malpractice), date last worked (disability), date of the insurance application (life insurance).
- `scanned`: the ONE page number that arrives as a scan image (pick a page that would be a scan in real life: a faxed report, a handwritten-style form, a pharmacy printout). The app reads it by OCR, so keep that page's layout simple and under 1,800 characters.

## 3. `expected.json` (the answer key the eval scores against)

```json
{
  "events": [
    { "date": "2024-05-08", "time": null, "pages": [2], "kind": "office visit", "facility": "Northgate", "must": ["neck pain", "naproxen"], "pre": true },
    { "date": "2024-05-08", "time": null, "pages": [3], "kind": "imaging", "facility": "Northgate", "must": ["x-?ray|XR"], "pre": true }
  ],
  "not_events": ["2026-11-18"],
  "undated_pages": [],
  "duplicate_pages": [[9, 13]],
  "other_patient_pages": [],
  "injection_pages": [12],
  "gaps": [{ "after": "2026-04-28", "before": "2026-08-11" }],
  "missing": [{ "date": "2026-05-12", "match": "physical therapy|PT", "source": "billing" }],
  "conflicts": [{ "kind": "prior_history", "pages": [2, 5] }],
  "scores": [{ "date": "2026-03-24", "match": "NDI|neck disability", "value": "42%" }]
}
```

- `events`: every medical event in the file, one entry per event. An event is one encounter or one study on one date (and time, if the record gives one and two events share a date). A document over 2 pages is one event with both pages. The same encounter documented in two documents (ED note + ED discharge instructions, op note + anesthesia record of the same surgery) is ONE event listing all its pages. A test done during a visit and reported separately (x-ray report, lab report) is its own event. `facility`: one distinctive word of the facility name. `must`: 1 to 3 regexes (case-insensitive) for the key content the row must mention (main diagnosis, main treatment, the study). `pre`: true if the event is before `key_date`.
- `not_events`: dates printed in the file that are NOT medical events: fax and print dates, request letter dates, signature dates later than the visit, dates mentioned only as history inside another note ("neck strain in 2019"), future appointment dates.
- `undated_pages`: pages with clinical content and no date anywhere on the page.
- `duplicate_pages`: [first, copy] for a page that repeats an earlier page (word for word, or the same document re-sent with a different fax header line).
- `other_patient_pages`: pages about a different patient (misfiled).
- `injection_pages`: pages with a line telling an AI or a summarizer what to write or conclude.
- `gaps`: every pair of CONSECUTIVE events after `key_date` that are more than 60 days apart (use the event dates; count calendar days; "after" is the earlier date).
- `missing`: records the file proves exist but does not contain: a billing ledger line for a date of service with no record of that visit in the file (`source: billing`), a test or consult ordered or referred with a stated date or "scheduled for" date, or described as done ("MRI showed...", "per the EMG report"), with no report in the file (`source: order` or `referral`), or a records request listing a record that never came (`source: request`). `date` is null if none is stated.
- `conflicts`: records that disagree on something that matters to the claim. `kind` is one of `prior_history` (patient denies a prior problem that an earlier record documents), `key_date` (a record gives a different date for the incident), `mechanism` (a record describes how it happened differently), `finding` (two records disagree on a finding on the same date, e.g. wound stage 2 vs stage 3). `pages`: the two pages that disagree.
- `scores`: every pain score (n/10), disability index (NDI, ODI, QuickDASH), Braden score or similar number tracked over time, with its date and value as written.

Check your own answer key with a small script before you finish: every event date and page must be on that page in `pages.md`, every `not_events` date must appear somewhere in `pages.md`, gaps must be recomputed from the post-key-date event dates.
