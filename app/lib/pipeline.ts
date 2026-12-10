/**
 * The whole pipeline for one chart:
 *   1. pages were read at upload (PDF text layer, or OCR for scans); blank and repeated pages are marked
 *   2. Sully Text to JSON reads the pages in chunks: page headers and every fact with its page
 *      and quote (each chunk cached by a hash of its text)
 *   3. plain code checks every quote on its page, drops pages about another patient, merges the
 *      same fact across pages, builds the chronology's rows (one per visit, study, procedure,
 *      call or fill), and flags conflicts, gaps in care, missing records and undated pages
 *   4. Sully M1 writes each row's summary and the case overview from the facts only, and lists
 *      accounts that disagree (kept only if plain code can tie both to real facts)
 *   5. plain-code checks; if a fixable check fails, M1 gets one rewrite with the exact problems
 *   6. the reviewer reads each row next to its pages and marks the chronology reviewed
 *
 * Never runs twice at once for the same chart, and never retries a billable request.
 */
import { getRules } from "./rules";
import { requiredFacts, runChecks } from "./checks";
import { rewritableIssues } from "./issues";
import { isDemoMode, PARALLEL_CHUNKS } from "./config";
import { daysBetween } from "./dates";
import { toAppError } from "./errors";
import { buildFacts } from "./facts";
import { chartKey, chunkPages, extractChunk, FACTS_SCHEMA, type Chunk } from "./extract";
import { findFlags } from "./flags";
import { buildEvents, scoresOf } from "./events";
import { demoResults } from "./samples";
import { callWriter, codeRow, comparePrompt, compareMessage, type SummaryContext, disagreements, factsMessage, markConflicts, rewriteMessage, summaryRequest, systemPrompt, templateSummary, validateSections } from "./summary";
import { demoCall, SullyError, TEXT_TO_JSON_PATH, type ChatMessage } from "./sully";
import { getChart, updateChart } from "./store";
import type { ApiCall, Chart, ChartFacts, Flag, Purpose, Section, Summary } from "./types";

const STALE_MS = 10 * 60_000;

/** Marks the summary as running. Returns false if a run is already in progress. */
export async function claimRun(id: string, purpose?: Purpose, keyDate?: string): Promise<boolean> {
  let claimed = false;
  await updateChart(id, (c) => {
    const running = c.draft.status === "running" && c.draft.startedAt && Date.now() - new Date(c.draft.startedAt).getTime() < STALE_MS;
    if (running) return;
    if (purpose) c.purpose = purpose;
    if (keyDate !== undefined) c.eventDate = keyDate || undefined;
    const cached = c.facts?.key === chartKey(chunkPages(c.pages));
    c.draft = { ...c.draft, status: "running", startedAt: new Date().toISOString(), finishedAt: undefined, error: undefined, progress: cached ? "Writing the chronology" : "Reading the pages" };
    claimed = true;
  });
  return claimed;
}

export type RunHooks = {
  /** Called before each billable call. Return false to stop (for example a daily cap). */
  allowCall?: () => Promise<boolean>;
};

export async function runSummary(id: string, hooks: RunHooks = {}): Promise<Chart | undefined> {
  const start = await getChart(id);
  if (!start) return undefined;
  const demo = isDemoMode();
  const recorded = await demoResults(start.sample);
  const calls: ApiCall[] = [];
  let limited = false;
  const allow = async () => {
    if (demo) return false;
    if (!hooks.allowCall) return true;
    const ok = await hooks.allowCall();
    if (!ok) limited = true;
    return ok;
  };

  try {
    // 2. Read the pages, chunk by chunk. Cached chunks cost nothing.
    const chunks = chunkPages(start.pages);
    const cache: Record<string, unknown> = { ...(start.facts?.chunks ?? {}) };
    const todo = chunks.filter((c) => cache[c.key] === undefined);
    let doneCount = chunks.length - todo.length;
    const progress = async () => updateChart(id, (c) => void (c.draft.progress = `Reading the pages: ${doneCount} of ${chunks.length} part${chunks.length === 1 ? "" : "s"} done`));
    if (todo.length) await progress();

    const readOne = async (chunk: Chunk) => {
      const body = { text: chunk.text, schema: FACTS_SCHEMA };
      const rec = recorded?.chunks[chunk.key] ?? recorded?.chunks[chunk.pages.join(",")];
      if (await allow()) {
        try {
          const r = await extractChunk(chunk);
          cache[chunk.key] = r.raw;
          calls.push(r.call);
        } catch (err) {
          if (err instanceof SullyError) calls.push(err.call);
          throw err;
        }
      } else if (rec !== undefined) {
        cache[chunk.key] = rec;
        calls.push(recordedCall(chunk.label, body, rec, TEXT_TO_JSON_PATH, demo));
      } else if (limited) {
        throw limitError();
      } else {
        cache[chunk.key] = { pages: [], facts: [] };
        const call = demoCall(chunk.label, body, { data: {} }, TEXT_TO_JSON_PATH);
        call.note = "Demo mode: no recorded run for these pages, so no facts were pulled out. Add your Sully keys to read them.";
        calls.push(call);
      }
      doneCount++;
      await progress();
    };
    // A few chunks at a time. A failed chunk stops the run; the chunks already read stay cached.
    let failure: unknown;
    for (let i = 0; i < todo.length; i += PARALLEL_CHUNKS) {
      const results = await Promise.allSettled(todo.slice(i, i + PARALLEL_CHUNKS).map(readOne));
      failure = results.find((r) => r.status === "rejected")?.reason;
      if (failure) break;
    }
    if (todo.length) {
      await updateChart(id, (c) => {
        c.facts = { ...(c.facts ?? { facts: [], flags: [], key: "", at: "" }), chunks: { ...cache } };
        c.calls.push(...calls.splice(0));
      });
    }
    if (failure) throw failure;

    // 3. Plain code: pages, facts, merges, rows, flags, scores.
    const fresh = (await getChart(id))!;
    const built = buildFacts(fresh, chunks.map((c) => ({ pages: c.pages, raw: cache[c.key] })));
    const events = buildEvents(built.pages, built.facts, fresh.eventDate);
    const flags = findFlags(built.facts, built.pages, built.injectionPages, fresh.eventDate, events, getRules().purposes[fresh.purpose]?.keyDateIsIncident ?? true);
    const scores = scoresOf(built.facts, events);
    const facts: ChartFacts = { facts: built.facts, flags, events, scores, key: chartKey(chunks), chunks: pruneCache(cache, chunks), at: new Date().toISOString() };
    await updateChart(id, (c) => {
      c.pages = built.pages;
      c.facts = facts;
      c.draft.progress = "Writing the chronology";
    });

    // 4 and 5. Write, check, rewrite once.
    const chart = (await getChart(id))!;
    const purpose = chart.purpose;
    const byId = new Map(facts.facts.map((f) => [f.id, f]));
    const inRows = new Set(events.flatMap((e) => e.factIds));
    const required = requiredFacts(facts.facts, purpose, inRows);
    const live = facts.facts.length > 0 && events.length > 0 && (await allow());
    const replay = recorded?.summaries[purpose] as { disagreements?: unknown } | undefined;

    // 4a. One small M1 call compares the records' accounts (how, where and when it happened, the
    // same finding on the same day). Plain code keeps a pair only if both facts are real and on different pages.
    let compared: unknown = { disagreements: [] };
    const compare: ChatMessage[] = [
      { role: "system", content: comparePrompt() },
      { role: "user", content: compareMessage(facts.facts, flags) },
    ];
    if (live && compareMessage(facts.facts, flags) !== "") {
      try {
        const r = await callWriter(compare, "Compare the accounts");
        calls.push(r.call);
        compared = r.raw;
      } catch (err) {
        // The chronology does not depend on this step: note the call and go on without it.
        if (err instanceof SullyError) calls.push(err.call);
        else throw err;
      }
    } else if (!live && replay) {
      compared = { disagreements: replay.disagreements ?? [] };
      calls.push(recordedCall("Compare the accounts", summaryRequest(compare), compared, undefined, demo));
    }
    const allFlags: Flag[] = [...flags, ...disagreements(compared, facts.facts, flags).map((f, i) => ({ ...f, id: `C${flags.length + i + 1}` }))];

    // 4b. The writer sees every conflict, so it can point to each one.
    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt(purpose) },
      { role: "user", content: factsMessage(events, facts.facts, allFlags, required, context(chart)) },
    ];
    const check = (sections: Section[], dropped: Summary["dropped"]) => runChecks({ sections, dropped, purpose, ages: ages(chart), span: recordSpan(chart).filter((d): d is string => Boolean(d)), inRows }, facts.facts, allFlags);
    const evaluate = (raw: unknown, fill = false) => {
      const valid = validateSections(raw, events, facts.facts);
      const dropped = [...valid.dropped];
      let sections = valid.sections;
      if (fill) {
        // Last attempt: a sentence that still fails a plain-code check is removed (and listed), never shown.
        // Removing one sentence can leave a fact's other sentence failing, so repeat a few times.
        for (let round = 0; round < 4; round++) {
          const failing = new Map<string, string>();
          for (const i of check(markConflicts(sections, allFlags), dropped).issues) {
            if (i.sentenceId && !["coverage", "flags", "quotes", "cited"].includes(i.check) && !failing.has(i.sentenceId)) failing.set(i.sentenceId, i.text);
          }
          if (!failing.size) break;
          sections = sections.map((sec) => ({
            ...sec,
            sentences: sec.sentences.filter((x) => {
              if (!failing.has(x.id)) return true;
              dropped.push({ text: x.text, why: failing.get(x.id)! });
              return false;
            }),
          }));
        }
      }
      // On the last attempt, an overview left empty is written by plain code from the rows.
      if (fill) {
        const ov = sections.find((sec) => sec.key === "overview");
        const dated = events.filter((e) => e.date);
        if (ov && !ov.sentences.length && dated.length) {
          const first = dated[0];
          const last = dated[dated.length - 1];
          const key = chart.eventDate ? ` The key date is ${chart.eventDate}.` : "";
          const text = `The file holds ${events.length} records from ${first.date} (${first.title}) to ${last.date} (${last.title}).${key} Read the rows and the flags below.`;
          sections = sections.map((sec) => (sec === ov ? { ...sec, by: "code" as const, sentences: [{ id: "overviewc", text, facts: [first.factIds[0], last.factIds[0]].filter(Boolean) }] } : sec));
        }
      }
      // A row with no facts is named by plain code. On the last attempt, so is a row left empty.
      const filled = sections.map((sec) => {
        const e = events.find((x) => x.id === sec.key);
        return e && !sec.sentences.length && (!e.factIds.length || fill) ? codeRow(e, byId) : sec;
      });
      // On the last attempt, a required fact left out of its row is listed by plain code, so nothing required is lost.
      const cited = new Set(filled.flatMap((sec) => sec.sentences.flatMap((x) => x.facts)));
      const completed = fill
        ? filled.map((sec) => {
            const e = events.find((x) => x.id === sec.key);
            const left = e ? e.factIds.filter((fid) => required.has(fid) && !cited.has(fid)).map((fid) => byId.get(fid)!) : [];
            return left.length ? { ...sec, sentences: [...sec.sentences, { id: `${sec.key}r`, text: `Also recorded: ${left.map((f) => f.label.replace(/[.;]\s*$/, "")).join("; ")}.`, facts: left.map((f) => f.id), byCode: true }] } : sec;
          })
        : filled;
      const final = markConflicts(completed, allFlags);
      return { sections: final, dropped, codeRows: filled.filter((sec) => sec.by === "code").map((sec) => sec.key), ...check(final, dropped) };
    };

    let attempt: ReturnType<typeof evaluate>;
    let attempts = 1;
    let source: unknown;
    if (!facts.facts.length || !events.length) {
      attempt = evaluate({ rows: [] }, true);
    } else if (live) {
      const first = await writeOnce(messages, "Write the chronology", calls);
      attempt = evaluate(first.raw);
      let final = first.raw;
      const problems = rewritableIssues(attempt.issues);
      if (problems.length && (await allow())) {
        await updateChart(id, (c) => {
          c.draft.progress = `Fixing ${problems.length} problem${problems.length === 1 ? "" : "s"} the checks found`;
          c.calls.push(...calls.splice(0));
        });
        const retry = [...messages, { role: "assistant" as const, content: first.content }, { role: "user" as const, content: rewriteMessage(problems) }];
        const second = await writeOnce(retry, "Rewrite to fix the checks", calls);
        const next = evaluate(second.raw);
        attempts = 2;
        // Keep the rewrite only if it fixed more than it broke and did not drop most of the text.
        const size = (x: ReturnType<typeof evaluate>) => x.sections.filter((sec) => sec.by !== "code").reduce((n, sec) => n + sec.sentences.length, 0);
        if (rewritableIssues(next.issues).length <= problems.length && size(next) >= size(attempt) * 0.6) final = second.raw;
      }
      attempt = evaluate(final, true);
      source = { ...(final as object), disagreements: (compared as { disagreements?: unknown })?.disagreements ?? [] };
    } else if (replay) {
      attempt = evaluate(replay, true);
      source = replay;
      calls.push(recordedCall("Write the chronology", summaryRequest(messages), replay, undefined, demo));
    } else if (limited) {
      throw limitError();
    } else {
      attempt = evaluate(templateSummary(events, facts.facts), true);
      calls.push(demoCall("Write the chronology", summaryRequest(messages), { note: "Built from the facts by plain templates in demo mode." }));
    }

    const summary: Summary = { purpose, sections: attempt.sections, dropped: attempt.dropped, checks: attempt.checks, issues: attempt.issues, attempts, codeRows: attempt.codeRows, source };
    return await updateChart(id, (c) => {
      c.facts = { ...c.facts!, flags: allFlags };
      c.draft = { status: "done", startedAt: c.draft.startedAt, finishedAt: new Date().toISOString(), result: summary };
      c.approved = undefined;
      c.calls.push(...calls.splice(0));
    });
  } catch (err) {
    return await updateChart(id, (c) => {
      c.draft = { ...c.draft, status: "error", finishedAt: new Date().toISOString(), progress: undefined, error: toAppError(err) };
      c.calls.push(...calls.splice(0));
      if (err instanceof SullyError && !c.calls.some((x) => x.id === err.call.id)) c.calls.push(err.call);
    });
  }
}

async function writeOnce(messages: ChatMessage[], label: string, calls: ApiCall[]) {
  try {
    const r = await callWriter(messages, label);
    calls.push(r.call);
    return r;
  } catch (err) {
    if (err instanceof SullyError) calls.push(err.call);
    throw err;
  }
}

/** Keeps only the chunks this chart still has, so the stored file does not grow with every edit. */
function pruneCache(cache: Record<string, unknown>, chunks: Chunk[]): Record<string, unknown> {
  return Object.fromEntries(chunks.filter((c) => cache[c.key] !== undefined).map((c) => [c.key, cache[c.key]]));
}

/** The first and last dates of the usable pages. */
/** First and last page dates. With clinical, a fax cover or records request does not count as a record. */
function recordSpan(chart: Chart, clinical = false): [string | null, string | null] {
  // The rows' dates when there are rows: a fax cover or request letter is not a record of care.
  const rows = (chart.facts?.events ?? []).map((e) => e.date).filter((d): d is string => Boolean(d)).sort();
  if (rows.length) return [rows[0], rows[rows.length - 1]];
  const dated = chart.pages
    .filter((p) => p.status === "ok" && p.header?.date && !(clinical && COVER.test(p.header?.docType ?? "")))
    .map((p) => p.header!.date!)
    .sort();
  return [dated[0] ?? null, dated[dated.length - 1] ?? null];
}

const COVER = /\b(fax|cover|transmittal|records? request|release of information|authorization)\b/i;

function context(chart: Chart): SummaryContext {
  // The records' span is the dates of the pages, not of the facts: a fact can name an earlier
  // event ("neck strain 05/2024") or a later effective date ("full duty from 11/02/2026").
  const [first, last] = recordSpan(chart, true);
  const age = (d: string | undefined | null) => (chart.patient.dob && d ? Math.floor(daysBetween(chart.patient.dob, d) / 365.25) : null);
  return {
    purpose: chart.purpose,
    keyDate: chart.eventDate,
    ageAtKey: age(chart.eventDate ?? last),
    sex: chart.patient.sex,
    first,
    last,
    pages: chart.pages.length,
    excluded: chart.pages.filter((p) => p.status === "other_patient").length,
  };
}

/** Numbers the summary may state that are not in a fact: ages at the records' dates, and the page count. */
function ages(chart: Chart): number[] {
  // The page count and the length of each gap in care ("105 days") come from the app, not a fact.
  const extra = [chart.pages.length, ...(chart.facts?.flags ?? []).filter((x) => x.kind === "gap").map((x) => Number(x.text.match(/^(\d+) days/)?.[1])).filter(Boolean)];
  if (!chart.patient.dob) return extra;
  const dated = (chart.facts?.facts ?? []).map((f) => f.date).filter((d): d is string => Boolean(d)).sort();
  const at = (d: string) => Math.floor(daysBetween(chart.patient.dob!, d) / 365.25);
  return [...new Set([dated[0], dated[dated.length - 1], chart.eventDate, new Date().toISOString().slice(0, 10)].filter((d): d is string => Boolean(d)).map(at)), ...extra];
}

function recordedCall(label: string, body: unknown, response: unknown, path: string | undefined, demo: boolean): ApiCall {
  const call = demoCall(`${label}${demo ? "" : " (recorded)"}`, body, response, path);
  call.note = demo ? "Demo mode: this request was not sent. The response is a recorded live run." : "Today's live limit is used up, so this is a recorded live run. The request was not sent.";
  return call;
}

function limitError() {
  return new Error("Today's live limit for this demo is used up. Try a sample chart, which replays a recorded run, or come back tomorrow.");
}

/** Re-checks after the reviewer edits the summary (plain code, free). */
export function recheck(chart: Chart, sections: Section[]): Summary {
  const prev = chart.draft.result!;
  const facts = chart.facts?.facts ?? [];
  const flags: Flag[] = chart.facts?.flags ?? [];
  const inRows = new Set((chart.facts?.events ?? []).flatMap((e) => e.factIds));
  return { ...prev, sections, ...runChecks({ sections, dropped: prev.dropped, purpose: prev.purpose, ages: ages(chart), span: recordSpan(chart).filter((d): d is string => Boolean(d)), inRows }, facts, flags) };
}

