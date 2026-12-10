import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PrintBar } from "@/components/chart/PrintBar";
import { canView, requirePageUser } from "@/lib/auth";
import { getClinic } from "@/lib/clinic";
import { FLAG_LABELS } from "@/lib/flags";
import { formatDay, longDay } from "@/lib/format";
import { KIND_LABEL } from "@/lib/events";
import { keyDateLabel, purposeLabel } from "@/lib/rules";
import { getChart } from "@/lib/store";
import type { Chart, ChronoEvent, Section } from "@/lib/types";
import { LocalDay } from "@/components/LocalDay";

/**
 * The chronology, print-ready (Print, or Save as PDF in the print dialog): the case overview,
 * one row per visit, study, procedure, call or fill with its pages, the flags plain code found
 * (gaps, missing records, conflicts), and the scores. Not yet reviewed: a draft banner.
 */
export default async function ChronologyPage({ params }: PageProps<"/summary/[id]">) {
  await connection();
  const user = await requirePageUser();
  const { id } = await params;
  const chart = await getChart(id);
  if (!chart || !canView(user, chart) || !chart.draft.result) notFound();
  const d = chart.draft.result;
  const clinic = getClinic();
  const facts = chart.facts?.facts ?? [];
  const flags = chart.facts?.flags ?? [];
  const byId = new Map(facts.map((f) => [f.id, f]));
  const events = chart.facts?.events ?? [];
  const scores = chart.facts?.scores ?? [];
  const sec = new Map(d.sections.map((s) => [s.key, s]));
  const keyLabel = keyDateLabel(d.purpose);
  const cite = (ids: string[]) => {
    const pages = [...new Set(ids.flatMap((i) => byId.get(i)?.cites.map((c) => c.page) ?? []))].sort((a, b) => a - b);
    return `(${pages.length === 1 ? "p." : "pp."} ${pages.join(", ")})`;
  };
  const dated = events.map((e) => e.date).filter((x): x is string => Boolean(x)).sort();
  const plain = plainText(chart, events, keyLabel);

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-6 px-6 py-10 font-serif print:max-w-none print:px-0 print:py-0">
      <PrintBar text={plain} approved={Boolean(chart.approved)} backHref={`/charts/${chart.id}`} />
      {!chart.approved ? <p className="rounded-[16px] border border-ink p-4 font-sans text-[15px] font-medium">Draft: not reviewed yet. Do not use this chronology.</p> : null}

      <section className="flex flex-col gap-3 font-sans">
        <div className="flex flex-col text-[13px] text-graphite">
          <span className="font-medium text-ink">{clinic.name}</span>
          {[clinic.address, clinic.phone ? `Phone ${clinic.phone}` : null].filter(Boolean).join(" · ")}
        </div>
        <h1 className="text-[28px] font-medium tracking-[-0.02em]">Medical chronology</h1>
        <dl className="grid grid-cols-[160px_1fr] gap-y-1 text-[14px]">
          <dt className="text-graphite">Patient</dt>
          <dd>
            {chart.patient.name}
            {chart.patient.dob ? `, born ${longDay(chart.patient.dob)}` : ""}
            {chart.patient.sex ? `, ${chart.patient.sex}` : ""}
          </dd>
          <dt className="text-graphite">Records</dt>
          <dd>
            {chart.title}: {chart.pages.length} pages{dated.length ? `, ${longDay(dated[0])} to ${longDay(dated[dated.length - 1])}` : ""}
            {chart.pages.some((p) => p.status === "other_patient") ? `; ${chart.pages.filter((p) => p.status === "other_patient").length} page(s) about another patient excluded` : ""}
          </dd>
          {chart.eventDate ? (
            <>
              <dt className="text-graphite">{keyLabel}</dt>
              <dd>{longDay(chart.eventDate)}</dd>
            </>
          ) : null}
          <dt className="text-graphite">Prepared for</dt>
          <dd>{purposeLabel(d.purpose)}</dd>
          <dt className="text-graphite">Reviewed by</dt>
          <dd>{chart.approved ? (
            <>
              {chart.approved.by}, <LocalDay iso={chart.approved.at} />
            </>
          ) : (
            "Not reviewed yet"
          )}</dd>
        </dl>
      </section>

      {sec.get("overview")?.sentences.length ? (
        <section className="flex flex-col gap-2 border-t border-ink pt-6 text-[16px] leading-relaxed">
          <h2 className="font-sans text-[13px] font-semibold tracking-[0.04em] uppercase">Case overview</h2>
          <p>
            {sec.get("overview")!.sentences.map((x) => (
              <span key={x.id}>
                {x.text} <span className="font-sans text-[12px] text-graphite">{cite(x.facts)}</span>{" "}
              </span>
            ))}
          </p>
        </section>
      ) : null}

      <section className="flex flex-col gap-3 border-t border-ink pt-6">
        <h2 className="font-sans text-[20px] font-medium tracking-[-0.02em]">Chronology: {events.length} rows</h2>
        <table className="w-full border-collapse text-[13px]">
          <thead className="font-sans">
            <tr className="border-b border-ink text-left">
              <th className="w-[96px] py-1.5 pr-3 font-semibold">Date</th>
              <th className="w-[150px] py-1.5 pr-3 font-semibold">Setting</th>
              <th className="py-1.5 pr-3 font-semibold">What the records say</th>
              <th className="w-[56px] py-1.5 font-semibold">Pages</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e, i) => (
              <Row key={e.id} e={e} s={sec.get(e.id)} keyLine={Boolean(chart.eventDate) && e.pre === false && (i === 0 || events[i - 1].pre !== false) ? `${keyLabel}: ${longDay(chart.eventDate!)}` : null} />
            ))}
          </tbody>
        </table>
      </section>

      {flags.length ? (
        <section className="flex flex-col gap-3 border-t border-ink pt-6 font-sans">
          <h2 className="text-[20px] font-medium tracking-[-0.02em]">Found in the records</h2>
          <p className="text-[13px] text-graphite">Flagged by plain code. Where the records disagree, both are shown; the app does not pick one.</p>
          <ul className="flex flex-col gap-1.5 text-[14px]">
            {flags.map((f) => (
              <li key={f.id}>
                <span className="font-semibold">{f.id} {FLAG_LABELS[f.kind]}:</span> {f.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {scores.length ? (
        <section className="flex flex-col gap-3 border-t border-ink pt-6 font-sans break-inside-avoid">
          <h2 className="text-[20px] font-medium tracking-[-0.02em]">Scores over time</h2>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1.5 pr-3 font-semibold">Measure</th>
                <th className="py-1.5 pr-3 font-semibold">Date</th>
                <th className="py-1.5 pr-3 font-semibold">Score</th>
                <th className="py-1.5 font-semibold">Page</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => (
                <tr key={`${s.factId}-${s.value}`} className="border-b border-fog">
                  <td className="py-1 pr-3">{s.measure}</td>
                  <td className="py-1 pr-3 whitespace-nowrap">{s.date ? formatDay(s.date) : "No date"}</td>
                  <td className="py-1 pr-3">{s.value}</td>
                  <td className="py-1">p. {s.page}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <footer className="border-t border-fog pt-3 font-sans text-[12px] text-graphite">
        Drafted with Sully from the facts on the pages; every row and sentence cites its pages. {chart.approved ? `Reviewed by ${chart.approved.by}.` : ""} Not medical or legal advice.
      </footer>
    </div>
  );
}

function Row({ e, s, keyLine }: { e: ChronoEvent; s?: Section; keyLine: string | null }) {
  return (
    <>
      {keyLine ? (
        <tr>
          <td colSpan={4} className="border-y-2 border-ink py-1 text-center font-sans text-[12px] font-semibold">
            {keyLine}
          </td>
        </tr>
      ) : null}
      <tr className="border-b border-fog align-top break-inside-avoid">
        <td className="py-1.5 pr-3 font-sans whitespace-nowrap">
          {e.date ? formatDay(e.date) : "No date"}
          {e.time ? <div className="text-graphite">{e.time}</div> : null}
          {e.day !== null && e.day > 0 ? <div className="text-[11px] text-graphite">day {e.day}</div> : null}
        </td>
        <td className="py-1.5 pr-3 font-sans">
          <div className="font-medium">{KIND_LABEL[e.kind]}</div>
          <div className="text-graphite">{[e.facility, e.provider].filter(Boolean).join(", ")}</div>
        </td>
        <td className="py-1.5 pr-3 leading-snug">{s?.sentences.map((x) => x.text).join(" ") || e.title}</td>
        <td className="py-1.5 font-sans whitespace-nowrap">{e.pages.length > 3 ? `${e.pages[0]}-${e.pages[e.pages.length - 1]}` : e.pages.join(", ")}</td>
      </tr>
    </>
  );
}

function plainText(chart: Chart, events: ChronoEvent[], keyLabel: string): string {
  const d = chart.draft.result!;
  const sec = new Map(d.sections.map((s) => [s.key, s]));
  const out = [`Medical chronology: ${chart.patient.name}`, chart.eventDate ? `${keyLabel}: ${chart.eventDate}` : "", ""];
  const ov = sec.get("overview")?.sentences.map((x) => x.text).join(" ");
  if (ov) out.push("CASE OVERVIEW", ov, "");
  for (const e of events) {
    out.push(`${e.date ?? "No date"}${e.time ? ` ${e.time}` : ""} | ${KIND_LABEL[e.kind]}${e.facility ? `, ${e.facility}` : ""} | ${sec.get(e.id)?.sentences.map((x) => x.text).join(" ") || e.title} | p. ${e.pages.join(", ")}`);
  }
  out.push("");
  for (const f of chart.facts?.flags ?? []) out.push(`${f.id} ${FLAG_LABELS[f.kind]}: ${f.text}`);
  return out.join("\n").trim();
}
