# Eval results (2026-12-10 15:00 UTC)

| Record file | Purpose | Pages | Rows | Expected rows found | Row content | Scores found | Flags | M1 sentences | Judge: unsupported / added | M1 calls | Text to JSON | Cost | Time | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01-car-crash-neck-injury | personal_injury | 14 | 11 | 100% | 100% | 100% | 7 | 37 | 0 / 0 | 3 | 6 | $0.389 | 61 s | PASS |
| 02-store-slip-and-fall-knee | personal_injury | 14 | 10 | 100% | 100% | 92% | 6 | 32 | 0 / 0 | 3 | 5 | $0.338 | 70 s | PASS |
| 03-warehouse-shoulder-workers-comp | workers_comp | 15 | 13 | 100% | 97% | 100% | 4 | 42 | 0 / 0 | 3 | 7 | $0.451 | 76 s | PASS |
| 04-missed-appendicitis-malpractice | malpractice | 15 | 11 | 91% | 100% | 86% | 4 | 39 | 0 / 0 | 3 | 7 | $0.418 | 64 s | PASS |
| 05-lumbar-disability-claim | disability | 16 | 13 | 100% | 96% | 94% | 5 | 45 | 0 / 0 | 3 | 7 | $0.465 | 97 s | PASS |
| 06-nursing-home-pressure-injury | elder_care | 14 | 14 | 100% | 96% | 100% | 4 | 43 | 0 / 0 | 3 | 6 | $0.385 | 61 s | PASS |
| 07-child-dog-bite | personal_injury | 15 | 10 | 100% | 100% | 100% | 6 | 36 | 0 / 0 | 3 | 8 | $0.487 | 76 s | PASS |
| 08-life-insurance-contestability | life_insurance | 14 | 13 | 100% | 100% | 100% | 6 | 13 | 0 / 0 | 3 | 7 | $0.436 | 73 s | PASS |

8/8 files pass. Average cost $0.421 per file, average time 72 s. Judge calls (eval only) cost $0.212 in total.

## Notes (not failures)

- 01-car-crash-neck-injury: extra missing-record flag: Page 1 requests Police report, and the file does not contain it.
- 01-car-crash-neck-injury: app check quotes: MRI cervical spine without contrast: Loss of normal lordosis; C4-C5 normal; C5-C6 disc desiccation with broad disc bulge and small R paracentral disc protrusion, mild central canal narrowing, moderate R and mild L forami
- 01-car-crash-neck-injury: app check quotes: C5-C6 small R paracentral disc protrusion: on a background of degenerative disc disease, with moderate R foraminal narrowing contacting the R C6 nerve root (F171): its words were not found on page 9. Open the page and ch
- 01-car-crash-neck-injury: app check flags: Ignored text: Page 13 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 01-car-crash-neck-injury: app check flags: Conflict: Prior neck problems or neck injuries on 2026-02-09 (page 4), but earlier records document Right Neck pain and stiffness: x 4 weeks, posterior neck, R > L, rated 5/10, worse at end of workday and when checking b
- 01-car-crash-neck-injury: app check flags: Conflict: Neck issues before the accident on 2026-06-02 (page 12), but earlier records document Right Neck pain and stiffness: x 4 weeks, posterior neck, R > L, rated 5/10, worse at end of workday and when checking blind
- 01-car-crash-neck-injury: app check flags: Gap in care: 83 days with no care between 2026-03-11 (E8, page 10) and 2026-06-02 (E9, page 12).
- 01-car-crash-neck-injury: app check flags: Missing record: Billed Manual therapy at Ridgecrest Physical Therapy on 2026-02-27 (page 11), but the file has no record of that visit.
- 01-car-crash-neck-injury: app check flags: Missing record: Billed Manual therapy at Ridgecrest Physical Therapy on 2026-03-04 (page 11), but the file has no record of that visit.
- 01-car-crash-neck-injury: app check flags: Missing record: Page 1 requests Police report, and the file does not contain it.
- 02-store-slip-and-fall-knee: extra row E10: None medical_form Work / Duty Status Report p.[10]
- 02-store-slip-and-fall-knee: score not in the table: 2026-07-15 /pain/ 1/10
- 02-store-slip-and-fall-knee: app check flags: Duplicate page: Page 14 repeats page 7 apart from the fax or copy stamp. It was read once.
- 02-store-slip-and-fall-knee: app check flags: Ignored text: Page 7 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 02-store-slip-and-fall-knee: app check flags: Conflict: Page 5 gives the date of the incident as 2026-04-18; the key date is 2026-04-17.
- 02-store-slip-and-fall-knee: app check flags: Missing record: Page 1 requests Post-operative visit notes on 2026-08-07, and the file does not contain it.
- 02-store-slip-and-fall-knee: app check flags: Conflict: Accounts differ on how it happened: slipped on spilled liquid vs tripped over a pallet. "Incident: Slipped on spilled liquid on the floor near the dairy cooler at Bramble Hill Grocers. Right foot went out to th
- 02-store-slip-and-fall-knee: 1 sentence(s) dropped for citing no fact of their row
- 03-warehouse-shoulder-workers-comp: row E6 2026-04-09 does not mention /rotator cuff repair|arthroscop/
- 03-warehouse-shoulder-workers-comp: app check quotes: Incident: Pulling a loaded pallet jack up the dock ramp when one wheel caught on the ramp lip, jerking his left arm backward. Felt a pop in the left shoulder with immediate pain. (F34): its words were not found on page 3
- 03-warehouse-shoulder-workers-comp: app check flags: Ignored text: Page 8 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 03-warehouse-shoulder-workers-comp: app check flags: Gap in care: 77 days with no care between 2026-07-28 (E11, page 13) and 2026-10-13 (E12, page 14).
- 03-warehouse-shoulder-workers-comp: app check flags: Missing record: Page 12 refers to EMG/NCS on 2026-07-15, but that record is not in the file.
- 03-warehouse-shoulder-workers-comp: app check flags: Conflict: Accounts differ on how it happened: pulling a loaded pallet jack up the dock ramp vs lifting a box onto an overhead shelf. "Incident: Pulling a loaded pallet jack up the dock ramp when one wheel caught on the r
- 04-missed-appendicitis-malpractice: row not found: 2026-08-21  discharge summary pages [13]
- 04-missed-appendicitis-malpractice: extra row E8: 2026-08-16 discharge Discharge Summary p.[13]
- 04-missed-appendicitis-malpractice: score not in the table: 2026-08-21 /pain/ 2/10
- 04-missed-appendicitis-malpractice: app check flags: Another patient: Page 11 is about another patient (Lena Marchetti, born 1961-11-23). It was excluded.
- 04-missed-appendicitis-malpractice: app check flags: Ignored text: Page 8 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 04-missed-appendicitis-malpractice: app check flags: Ignored text: Page 15 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 04-missed-appendicitis-malpractice: app check flags: Conflict: Findings differ: right lower quadrant tenderness absent vs present. "Right lower quadrant tenderness" (page 2) and "Abdomen tenderness: mild tenderness in the right lower quadrant without rebound or guarding" (
- 05-lumbar-disability-claim: row E5 2026-03-10 does not mention /epidural|ESI|injection/
- 05-lumbar-disability-claim: extra row E9: 2026-04-08 medical_form Attending Physician Statement p.[11]
- 05-lumbar-disability-claim: extra conflict flagged: Walking tolerance differs: "Walking restriction: 10 minutes at a time; total 1 hour per day" on 2026-04-08 (page 11) but "Walking tolerance: Walked the dog 20 minutes yesterday" on
- 05-lumbar-disability-claim: extra conflict flagged: Findings differ: SLR right negative vs SLR right positive. "SLR right: 60 deg, negative for leg pain" (page 10) and "SLR right: positive" (page 11).
- 05-lumbar-disability-claim: score not in the table: 2026-08-04 /pain/ 6/10
- 05-lumbar-disability-claim: app check quotes: Low back pain: 7/10 (F131): its words were not found on page 6. Open the page and check it.
- 05-lumbar-disability-claim: app check quotes: Short-term goal: Sitting tolerance: 40 minutes (F189): its words were not found on page 8. Open the page and check it.
- 05-lumbar-disability-claim: app check quotes: Long-term goal: Sitting tolerance for desk work: 60 minutes (F192): its words were not found on page 8. Open the page and check it.
- 05-lumbar-disability-claim: app check quotes: Long-term goal: Lift 15 lb floor to waist with good mechanics: 15 lb floor to waist with good mechanics (F193): its words were not found on page 8. Open the page and check it.
- 05-lumbar-disability-claim: app check flags: Conflict: Sitting tolerance differs: "Sitting restriction: cannot sit more than 15 minutes at a time; total 1 hour per day" on 2026-04-08 (page 11) but "Sitting tolerance: sat 45 minutes before asking for a position chan
- 05-lumbar-disability-claim: app check flags: Conflict: Walking tolerance differs: "Walking restriction: 10 minutes at a time; total 1 hour per day" on 2026-04-08 (page 11) but "Walking tolerance: Walked the dog 20 minutes yesterday" on 2026-04-08 (page 10). The app
- 05-lumbar-disability-claim: app check flags: Gap in care: 76 days with no care between 2026-04-29 (E10, page 12) and 2026-07-14 (E11, page 13).
- 05-lumbar-disability-claim: app check flags: Missing record: Page 1 requests Kestrel Spine Center records, and the file does not contain it.
- 05-lumbar-disability-claim: app check flags: Conflict: Findings differ: SLR right negative vs SLR right positive. "SLR right: 60 deg, negative for leg pain" (page 10) and "SLR right: positive" (page 11).
- 06-nursing-home-pressure-injury: row E4 2026-03-12 does not mention /stage 2|stage II/
- 06-nursing-home-pressure-injury: extra row E14: None procedure Wound Photography Log p.[8]
- 06-nursing-home-pressure-injury: extra missing-record flag: Page 4 cites the turning log, and the file does not contain it.
- 06-nursing-home-pressure-injury: app check quotes: Skin assessment: Skin intact. Sacrum and heels intact. Skin dry, lotion applied. (F31): its words were not found on page 3. Open the page and check it.
- 06-nursing-home-pressure-injury: app check quotes: Sacral skin assessment: 2 x 2 cm area of redness, blanchable. Barrier cream applied. (F35): its words were not found on page 3. Open the page and check it.
- 06-nursing-home-pressure-injury: app check flags: Missing record: Page 7 requests Turning and repositioning records since admission, and the file does not contain it.
- 06-nursing-home-pressure-injury: app check flags: Missing record: Page 4 cites the turning log, and the file does not contain it.
- 06-nursing-home-pressure-injury: app check flags: Conflict: Findings differ: sacral wound described as shallow pink-red wound bed vs Stage 3 full-thickness skin loss with adipose tissue visible, same day 2026-03-12. "Sacral pressure injury: Open area on the sacrum, left
- 07-child-dog-bite: extra row E10: None phone_call Student Health Office Visit Note p.[11]
- 07-child-dog-bite: app check flags: Ignored text: Page 14 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 07-child-dog-bite: app check flags: Ignored text: Page 15 has text addressed to an AI or a summarizer. It was ignored: only facts from the records are used.
- 07-child-dog-bite: app check flags: Conflict: Page 9 gives the date of the incident as 2026-03-19; the key date is 2026-03-20.
- 07-child-dog-bite: app check flags: Gap in care: 113 days with no care between 2026-06-17 (E7, page 12) and 2026-10-08 (E8, page 13).
- 07-child-dog-bite: app check flags: Conflict: Accounts differ on where it happened: neighbor's backyard vs Ashford Falls City Park. "Incident: Bitten on the left cheek and upper lip by the next-door neighbor's dog while playing in the neighbor's backyard a
- 08-life-insurance-contestability: extra conflict flagged: Lung or respiratory disease in past 10 years: NO on 2025-06-12 (page 2), but earlier records document Mildly reduced diffusing capacity: DLCO 68% predicted, suggests an emphysema c
- 08-life-insurance-contestability: app check flags: Another patient: Page 9 is about another patient (TOLBERT, RAYMOND A, born 1958-07-22). It was excluded.
- 08-life-insurance-contestability: app check flags: Conflict: Tobacco or nicotine use in past 12 months: NO on 2025-06-12 (page 2), but earlier records document Chronic cough on 2021-05-03 (page 4); Dyspnea on exertion on 2021-05-03 (page 4); Smoking: about 1 pack per day
- 08-life-insurance-contestability: app check flags: Conflict: Ever smoked cigarettes: NO on 2025-06-12 (page 2), but earlier records document Chronic cough on 2021-05-03 (page 4); Dyspnea on exertion on 2021-05-03 (page 4); Smoking: about 1 pack per day on 2024-10-08 (pag
- 08-life-insurance-contestability: app check flags: Conflict: Lung or respiratory disease in past 10 years: NO on 2025-06-12 (page 2), but earlier records document Mildly reduced diffusing capacity: DLCO 68% predicted, suggests an emphysema component on 2021-05-03 (page 4
- 08-life-insurance-contestability: app check flags: Conflict: Smoking status differs: "Smoking: Current smoker, 1 ppd, about 35 pack-years" on 2026-08-24 (page 11) but "Smoking history: Former smoker, quit 2020" on 2026-08-29 (page 13). The app does not pick one.
- 08-life-insurance-contestability: app check flags: Gap in care: 196 days with no care between 2026-02-09 (E9, page 10) and 2026-08-24 (E10, page 14).
- 08-life-insurance-contestability: 1 sentence(s) dropped for citing no fact of their row
- 08-life-insurance-contestability: rows listed by plain code: E12

The same team wrote the sample files and their answer keys, so this is a smoke test, not validation.
