import { NextResponse } from "next/server";
import { requireChartAccess } from "@/lib/auth";
import { KIND_LABEL } from "@/lib/events";
import { FLAG_LABELS } from "@/lib/flags";
import { errorResponse } from "@/lib/http";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Quote every cell; a cell that starts like a formula gets a leading apostrophe so a spreadsheet shows it as text.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/**
 * GET /api/charts/[id]/csv: the reviewed chronology as a CSV, one row per visit, study, procedure,
 * call or fill (date, time, day from the key date, setting, facility, provider, the words, pages),
 * then the flags. Only after the reviewer marks it reviewed.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/charts/[id]/csv">) {
  const access = await requireChartAccess((await ctx.params).id);
  if (access instanceof NextResponse) return access;
  const chart = access.chart;
  const d = chart.draft.result;
  if (!d || !chart.approved) return errorResponse({ title: "Not reviewed yet", message: "Mark the chronology reviewed before you export it." }, 409);
  const sec = new Map(d.sections.map((s) => [s.key, s]));
  const rows: string[][] = [["Row", "Date", "Time", "Day from key date", "Setting", "Record", "Facility", "Provider", "What the records say", "Pages"]];
  for (const e of chart.facts?.events ?? []) {
    rows.push([e.id, e.date ?? "", e.time ?? "", e.day === null ? "" : String(e.day), KIND_LABEL[e.kind], e.title, e.facility ?? "", e.provider ?? "", sec.get(e.id)?.sentences.map((x) => x.text).join(" ") || e.title, e.pages.join(", ")]);
  }
  const flags = chart.facts?.flags ?? [];
  if (flags.length) {
    rows.push([], ["Flag", "Kind", "", "", "", "", "", "", "Text", "Pages"]);
    for (const f of flags) rows.push([f.id, FLAG_LABELS[f.kind], "", "", "", "", "", "", f.text, f.pages.join(", ")]);
  }
  const body = rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const name = `chronology-${chart.patient.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  return new NextResponse(`﻿${body}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
}
