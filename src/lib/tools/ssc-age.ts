import type { TargetExam } from "@/lib/schemas/content";

export type ReservationCategory =
  | "UR_EWS"
  | "OBC"
  | "SC_ST"
  | "PWBD_UR"
  | "PWBD_OBC"
  | "PWBD_SC_ST";

export interface ExamAgeBand {
  id: string;
  exam: TargetExam;
  label: string;
  minAge: number;
  maxAge: number;
}

/**
 * Standard SSC age bands; users can also adjust custom min/max or cut-off date
 * to match any specific post/cycle notification.
 */
export const SSC_AGE_BANDS: ExamAgeBand[] = [
  { id: "CGL_18_27", exam: "CGL", label: "SSC CGL (18–27 yrs posts)", minAge: 18, maxAge: 27 },
  { id: "CGL_18_30", exam: "CGL", label: "SSC CGL (18–30 yrs posts)", minAge: 18, maxAge: 30 },
  { id: "CGL_20_30", exam: "CGL", label: "SSC CGL (20–30 yrs posts)", minAge: 20, maxAge: 30 },
  { id: "CGL_18_32", exam: "CGL", label: "SSC CGL (JSO — up to 32 yrs)", minAge: 18, maxAge: 32 },
  { id: "CHSL_18_27", exam: "CHSL", label: "SSC CHSL (18–27 yrs)", minAge: 18, maxAge: 27 },
  { id: "CPO_20_25", exam: "CPO", label: "SSC CPO (20–25 yrs)", minAge: 20, maxAge: 25 },
  { id: "MTS_18_25", exam: "MTS", label: "SSC MTS (18–25 yrs posts)", minAge: 18, maxAge: 25 },
  { id: "MTS_18_27", exam: "MTS", label: "SSC MTS / Havaldar (18–27 yrs)", minAge: 18, maxAge: 27 },
  { id: "GD_18_23", exam: "GD", label: "SSC GD Constable (18–23 yrs)", minAge: 18, maxAge: 23 },
];

export const CATEGORY_RELAXATION_YEARS: Record<ReservationCategory, { label: string; years: number }> = {
  UR_EWS: { label: "General / UR / EWS", years: 0 },
  OBC: { label: "OBC (Non-Creamy Layer)", years: 3 },
  SC_ST: { label: "SC / ST", years: 5 },
  PWBD_UR: { label: "PwBD (Unreserved)", years: 10 },
  PWBD_OBC: { label: "PwBD (OBC)", years: 13 },
  PWBD_SC_ST: { label: "PwBD (SC / ST)", years: 15 },
};

export interface AgeEligibilityResult {
  validInput: boolean;
  error?: string;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  baseMinAge: number;
  baseMaxAge: number;
  relaxationYears: number;
  effectiveMaxAge: number;
  eligible: boolean;
  reason: string;
}

function parseIsoDateUtc(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

/** Calculates exact age in years/months/days as of cutoffDate and checks SSC eligibility. */
export function calculateSscAgeEligibility(params: {
  dobIso: string;
  cutoffIso: string;
  bandId: string;
  category: ReservationCategory;
}): AgeEligibilityResult {
  const band = SSC_AGE_BANDS.find((b) => b.id === params.bandId) ?? SSC_AGE_BANDS[0];
  const relaxation = CATEGORY_RELAXATION_YEARS[params.category] ?? CATEGORY_RELAXATION_YEARS.UR_EWS;

  const dob = parseIsoDateUtc(params.dobIso);
  const cutoff = parseIsoDateUtc(params.cutoffIso);

  if (!dob || !cutoff) {
    return {
      validInput: false,
      error: "Please enter valid Date of Birth and Cut-off dates.",
      ageYears: 0,
      ageMonths: 0,
      ageDays: 0,
      baseMinAge: band.minAge,
      baseMaxAge: band.maxAge,
      relaxationYears: relaxation.years,
      effectiveMaxAge: band.maxAge + relaxation.years,
      eligible: false,
      reason: "Invalid date input.",
    };
  }

  if (dob.getTime() > cutoff.getTime()) {
    return {
      validInput: false,
      error: "Date of Birth cannot be after the Cut-off date.",
      ageYears: 0,
      ageMonths: 0,
      ageDays: 0,
      baseMinAge: band.minAge,
      baseMaxAge: band.maxAge,
      relaxationYears: relaxation.years,
      effectiveMaxAge: band.maxAge + relaxation.years,
      eligible: false,
      reason: "Date of Birth is after the Cut-off date.",
    };
  }

  let years = cutoff.getUTCFullYear() - dob.getUTCFullYear();
  let months = cutoff.getUTCMonth() - dob.getUTCMonth();
  let days = cutoff.getUTCDate() - dob.getUTCDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(
      Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth(), 0)
    ).getUTCDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const effectiveMax = band.maxAge + relaxation.years;
  const meetsMin = years >= band.minAge;
  const meetsMax =
    years < effectiveMax || (years === effectiveMax && months === 0 && days === 0);

  const eligible = meetsMin && meetsMax;
  let reason = `You meet the ${band.minAge}–${effectiveMax} years age window (including +${relaxation.years} yrs category relaxation).`;
  if (!meetsMin) {
    reason = `Below minimum age of ${band.minAge} years as of ${params.cutoffIso}.`;
  } else if (!meetsMax) {
    reason = `Exceeds maximum age of ${effectiveMax} years (base ${band.maxAge} + ${relaxation.years} yrs relaxation) as of ${params.cutoffIso}.`;
  }

  return {
    validInput: true,
    ageYears: years,
    ageMonths: months,
    ageDays: days,
    baseMinAge: band.minAge,
    baseMaxAge: band.maxAge,
    relaxationYears: relaxation.years,
    effectiveMaxAge: effectiveMax,
    eligible,
    reason,
  };
}
