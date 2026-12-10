import { after, NextResponse } from "next/server";
import { requireChartAccess } from "@/lib/auth";
import { errorResponse, readJsonBody } from "@/lib/http";
import { claimRun, runSummary } from "@/lib/pipeline";
import { PURPOSES } from "@/lib/rules";
import { getChart } from "@/lib/store";
import type { Purpose } from "@/lib/types";

export const maxDuration = 300;

/**
 * POST /api/charts/[id]/summarize: read the pages (Text to JSON, once per chunk of pages),
 * build the facts, rows and flags (plain code), and write the chronology's words (M1).
 *   {purpose?, eventDate?}   another purpose or key date ("" clears it); the pages are not read again, so only M1 is paid
 * Returns at once; the page polls GET /api/charts/[id]. Owner only. A second request while one is running gets 409.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/charts/[id]/summarize">) {
  const access = await requireChartAccess((await ctx.params).id, true);
  if (access instanceof NextResponse) return access;
  const body = (await readJsonBody(request)) ?? {};
  const purpose = PURPOSES.includes(body.purpose as Purpose) ? (body.purpose as Purpose) : undefined;
  const keyDate = typeof body.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate) ? body.eventDate : body.eventDate === "" ? "" : undefined;
  if (!(await claimRun(access.chart.id, purpose, keyDate))) return errorResponse({ title: "Already running", message: "This chart is already being read." }, 409);
  after(() => runSummary(access.chart.id));
  return NextResponse.json({ chart: await getChart(access.chart.id) });
}
