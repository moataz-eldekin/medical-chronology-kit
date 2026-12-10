/** Loads config/chronology-rules.json: gap days, stable findings, the purposes and the rules M1 writes by. */
import { readFileSync } from "node:fs";
import { RULES_FILE } from "./config";
import type { Purpose } from "./types";

export type RequiredKind = "diagnosis" | "allergy" | "procedure" | "imaging" | "medication" | "medication_change" | "abnormal_lab" | "hospital_encounter" | "encounter" | "function";
/** keyDate is the label of the date the chronology is measured from ("Date of incident"). */
export type PurposeRules = {
  /** The key date is the date of the incident, so a record giving another incident date is a conflict. */
  keyDateIsIncident?: boolean; label: string; keyDate: string; reader: string; focus: string; required: RequiredKind[] };
export type Rules = {
  gapDays: number;
  doseWindowDays: number;
  stableFindings: Array<{ name: string; match: string; inValue?: boolean }>;
  rowRule: string;
  maxRowSentences: number;
  overviewRule: string;
  maxOverviewSentences: number;
  purposes: Record<Purpose, PurposeRules>;
};

let cached: { at: number; rules: Rules } | undefined;

export function getRules(): Rules {
  // Re-read at most every 5 seconds, so edits to the file apply without a restart.
  if (cached && Date.now() - cached.at < 5000) return cached.rules;
  const raw = JSON.parse(readFileSync(RULES_FILE, "utf8"));
  const rules: Rules = {
    gapDays: raw.gapDays ?? 60,
    doseWindowDays: raw.doseWindowDays ?? 120,
    stableFindings: raw.stableFindings ?? [],
    rowRule: raw.rowRule,
    maxRowSentences: raw.maxRowSentences ?? 3,
    overviewRule: raw.overviewRule,
    maxOverviewSentences: raw.maxOverviewSentences ?? 6,
    purposes: raw.purposes,
  };
  cached = { at: Date.now(), rules };
  return rules;
}

export const PURPOSES: Purpose[] = ["personal_injury", "workers_comp", "disability", "malpractice", "elder_care", "life_insurance"];

export function purposeLabel(p: Purpose): string {
  return getRules().purposes[p]?.label ?? p;
}

export function keyDateLabel(p: Purpose): string {
  return getRules().purposes[p]?.keyDate ?? "Key date";
}
