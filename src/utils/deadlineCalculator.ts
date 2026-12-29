import { Jurisdiction } from '../types/legal';

// Fixed major court holidays for 2025-2027 (MM-DD)
const COURT_HOLIDAYS = new Set([
  '01-01', // New Year's Day
  '01-19', // MLK Jr. Day approx
  '01-20',
  '02-16', // Presidents' Day approx
  '02-17',
  '03-31', // Cesar Chavez Day (CA)
  '05-25', // Memorial Day approx
  '05-26',
  '06-19', // Juneteenth
  '07-04', // Independence Day
  '09-01', // Labor Day approx
  '09-07',
  '10-31', // Nevada Day (NV)
  '11-11', // Veterans Day
  '11-26', // Thanksgiving
  '11-27',
  '12-25'  // Christmas Day
]);

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isCourtHolidayOrWeekend(d: Date): boolean {
  const dow = d.getDay();
  if (dow === 0 || dow === 6) return true;
  const mmdd = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return COURT_HOLIDAYS.has(mmdd);
}

export function addCourtDays(startDateIso: string, courtDays: number): string {
  const d = new Date(`${startDateIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'Invalid Date';
  let added = 0;
  while (added < courtDays) {
    d.setDate(d.getDate() + 1);
    if (!isCourtHolidayOrWeekend(d)) {
      added += 1;
    }
  }
  return formatIso(d);
}

export function subtractCourtDays(targetDateIso: string, courtDays: number): string {
  const d = new Date(`${targetDateIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'Invalid Date';
  let sub = 0;
  while (sub < courtDays) {
    d.setDate(d.getDate() - 1);
    if (!isCourtHolidayOrWeekend(d)) {
      sub += 1;
    }
  }
  return formatIso(d);
}

export function addCalendarDays(startDateIso: string, days: number, rollWeekendForward = true): string {
  const d = new Date(`${startDateIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'Invalid Date';
  d.setDate(d.getDate() + days);
  if (rollWeekendForward) {
    while (isCourtHolidayOrWeekend(d)) {
      d.setDate(d.getDate() + 1);
    }
  }
  return formatIso(d);
}

export function subtractCalendarDays(hearingDateIso: string, days: number): string {
  const d = new Date(`${hearingDateIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'Invalid Date';
  d.setDate(d.getDate() - days);
  return formatIso(d);
}

export type ProceduralRuleType =
  | 'UD_ANSWER'
  | 'MSJ_NOTICE'
  | 'DEPOSIT_RETURN'
  | 'NV_PAY_OR_QUIT'
  | 'CRIM_PRELIM'
  | 'CRIM_SPEEDY_FELONY'
  | 'CRIM_SPEEDY_MISD'
  | 'CRIM_SUPPRESS_MOTION';

export interface DeadlineCalculationResult {
  ruleTitle: string;
  statute: string;
  dueDate: string;
  breakdown: string;
  warning: string;
}

export function calculateProceduralDeadline(
  jurisdiction: Jurisdiction,
  ruleType: ProceduralRuleType,
  anchorDateIso: string,
  electronicOrMailOffsetDays = 0
): DeadlineCalculationResult {
  if (jurisdiction === 'CA') {
    if (ruleType === 'CRIM_PRELIM') {
      const due = addCourtDays(anchorDateIso, 10);
      return {
        ruleTitle: 'CA Felony Preliminary Hearing (In-Custody)',
        statute: 'Cal. Penal Code § 859b (Superior Court)',
        dueDate: due,
        breakdown: '10 COURT DAYS from felony arraignment/plea if in custody (60 calendar days outer limit if out of custody).',
        warning: 'Unless time is waived or good cause shown, failure to hold the prelim by Day 10 mandates release or dismissal.'
      };
    }
    if (ruleType === 'CRIM_SPEEDY_FELONY') {
      const due = addCalendarDays(anchorDateIso, 60, true);
      return {
        ruleTitle: 'CA Felony Speedy Trial Cutoff (Superior Court)',
        statute: 'Cal. Penal Code § 1382(a)(2)',
        dueDate: due,
        breakdown: '60 calendar days from filing of the felony Information or Indictment.',
        warning: 'Preserve no-time-waiver status on the record; unexcused delay beyond Day 60 requires dismissal.'
      };
    }
    if (ruleType === 'CRIM_SPEEDY_MISD') {
      const due = addCalendarDays(anchorDateIso, 45, true);
      const custodyDue = addCalendarDays(anchorDateIso, 30, true);
      return {
        ruleTitle: 'CA Misdemeanor Speedy Trial Cutoff (Superior Court)',
        statute: 'Cal. Penal Code § 1382(a)(3)',
        dueDate: due,
        breakdown: `45 calendar days from arraignment if out of custody (or ${custodyDue} — 30 calendar days if in custody).`,
        warning: 'Applies equally to Superior Court misdemeanor bench and 12-person jury trials.'
      };
    }
    if (ruleType === 'CRIM_SUPPRESS_MOTION') {
      const due = subtractCourtDays(anchorDateIso, 10);
      return {
        ruleTitle: 'CA Pretrial Motion to Suppress Notice Cutoff',
        statute: 'Cal. Penal Code § 1538.5(i)',
        dueDate: due,
        breakdown: `Serve written § 1538.5 suppression motion at least 10 COURT DAYS before the ${anchorDateIso} Superior Court hearing.`,
        warning: 'Challenge warrantless stops, trunk searches, and unlawful detentions pretrial before empaneling a jury.'
      };
    }
    if (ruleType === 'UD_ANSWER') {
      const due = addCourtDays(anchorDateIso, 10);
      return {
        ruleTitle: 'California Unlawful Detainer Answer (UD-105)',
        statute: 'Cal. CCP § 1167 (AB 2347, eff. 2025)',
        dueDate: due,
        breakdown: 'Counted 10 COURT DAYS excluding weekends and judicial holidays (CCP § 12a).',
        warning: 'Landlord summons forms still reciting "5 days" are statutorily defective under AB 2347.'
      };
    }
    if (ruleType === 'MSJ_NOTICE') {
      const totalPrior = 81 + electronicOrMailOffsetDays;
      const lastServeDate = subtractCalendarDays(anchorDateIso, totalPrior);
      const oppDue = subtractCalendarDays(anchorDateIso, 20);
      const replyDue = subtractCalendarDays(anchorDateIso, 11);
      return {
        ruleTitle: 'California Summary Judgment Notice Cutoff (AB 2049)',
        statute: 'Cal. CCP § 437c (AB 2049, eff. 2025)',
        dueDate: lastServeDate,
        breakdown: `Must serve MSJ at least ${totalPrior} calendar days before hearing (${anchorDateIso}). Opposition due ${oppDue} (20 days prior); Reply due ${replyDue} (11 days prior).`,
        warning: 'Short-served MSJs under the obsolete 75-day standard must be objected to as procedurally barred.'
      };
    }
    const due = addCalendarDays(anchorDateIso, 21, false);
    return {
      ruleTitle: 'California Security Deposit 21-Day Return',
      statute: 'Cal. Civ. Code § 1950.5',
      dueDate: due,
      breakdown: '21 calendar days from surrender of possession to mail refund and itemized repair receipts.',
      warning: 'Bad-faith retention beyond 21 days exposes the landlord to up to 2x statutory damages.'
    };
  }

  // Nevada
  if (ruleType === 'CRIM_PRELIM') {
    const due = addCalendarDays(anchorDateIso, 15, true);
    return {
      ruleTitle: 'NV Justice Court Preliminary Examination',
      statute: 'Nev. NRS 171.196',
      dueDate: due,
      breakdown: '15 calendar days from initial Justice Court appearance for gross misdemeanor / felony probable cause hearing.',
      warning: 'If bound over, record moves to Nevada Judicial District Court for arraignment, pretrial motions, and bench/jury trial.'
    };
  }
  if (ruleType === 'CRIM_SPEEDY_FELONY' || ruleType === 'CRIM_SPEEDY_MISD') {
    const due = addCalendarDays(anchorDateIso, 60, true);
    return {
      ruleTitle: 'NV Statutory 60-Day Speedy Trial Cutoff',
      statute: 'Nev. NRS 178.556 (District & Justice Courts)',
      dueDate: due,
      breakdown: '60 calendar days after arraignment on the Information/Indictment (District Court) or misdemeanor complaint.',
      warning: 'Invoke the 60-day rule on the record at arraignment; defense-requested continuances pause the clock.'
    };
  }
  if (ruleType === 'CRIM_SUPPRESS_MOTION') {
    const due = subtractCalendarDays(anchorDateIso, 15);
    return {
      ruleTitle: 'NV Pretrial Motion to Suppress Filing Window',
      statute: 'Nev. NRS 179.085 & EDCR 3.20',
      dueDate: due,
      breakdown: `File written NRS 179.085 suppression motion at least 15 days prior to the ${anchorDateIso} District/Justice Court trial/hearing.`,
      warning: 'Use pretrial suppression to exclude warrantless searches and un-Mirandized custodial statements before jury selection.'
    };
  }
  if (ruleType === 'NV_PAY_OR_QUIT' || ruleType === 'UD_ANSWER') {
    const due = addCourtDays(anchorDateIso, 7);
    return {
      ruleTitle: 'Nevada 7-Day Pay-or-Quit / Tenant Affidavit Window',
      statute: 'Nev. NRS 40.253',
      dueDate: due,
      breakdown: 'Counted 7 JUDICIAL DAYS (business days excluding weekends & NV court holidays).',
      warning: 'Filing a Tenant Affidavit in Justice Court on or before this date stops automatic summary lockout.'
    };
  }
  if (ruleType === 'MSJ_NOTICE') {
    const lastServe = subtractCalendarDays(anchorDateIso, 21 + electronicOrMailOffsetDays);
    return {
      ruleTitle: 'Nevada Justice / District Dispositive Motion Notice',
      statute: 'JCRCP 56 / NRCP 56',
      dueDate: lastServe,
      breakdown: 'Standard Nevada summary judgment / dispositive motion filing window prior to hearing.',
      warning: 'Check local Clark/Washoe rules for 14-day opposition timelines.'
    };
  }
  const due = addCalendarDays(anchorDateIso, 30, false);
  return {
    ruleTitle: 'Nevada 30-Day Security Deposit Accounting',
    statute: 'Nev. NRS 118A.242',
    dueDate: due,
    breakdown: '30 calendar days from termination of tenancy & key return to deliver itemized deposit accounting.',
    warning: 'Landlord waives withholding rights if itemized accounting is withheld past Day 30.'
  };
}

export interface VenueAssessment {
  recommendedCourt: string;
  attorneyAllowed: string;
  filingWarning: string;
}

export function evaluateVenueThreshold(
  jurisdiction: Jurisdiction,
  amount: number,
  partyType: 'individual' | 'business'
): VenueAssessment {
  if (jurisdiction === 'CA') {
    const scCap = partyType === 'individual' ? 12500 : 6250;
    if (amount <= scCap) {
      return {
        recommendedCourt: `California Superior Court — Small Claims Division (Cap: $${scCap.toLocaleString()})`,
        attorneyAllowed: 'No attorneys permitted at Small Claims hearing (Cal. CCP § 116.530). Bench trial before judge/commissioner.',
        filingWarning: 'Verify you have not filed more than 2 claims exceeding $2,500 this calendar year (CCP § 116.231).'
      };
    }
    if (amount <= 35000) {
      return {
        recommendedCourt: 'California Superior Court — Limited Civil ($35,000 Cap · SB 71)',
        attorneyAllowed: 'Pro se (in pro per) or attorney representation permitted; bench or civil jury trial available.',
        filingWarning: 'Subject to Limited Civil discovery caps under CCP § 94.'
      };
    }
    return {
      recommendedCourt: 'California Superior Court — Unlimited Civil (Exceeds $35,000)',
      attorneyAllowed: 'Full civil discovery, pretrial motions, and bench or 12-person jury trial.',
      filingWarning: 'Consider whether waiving excess above $35,000 or $12,500 is strategically advantageous.'
    };
  }

  // Nevada
  if (amount <= 10000) {
    return {
      recommendedCourt: 'Nevada Justice Court — Small Claims (Cap: $10,000 · NRS 73.010)',
      attorneyAllowed: 'Streamlined pro se bench docket; 10-day written demand required prior to filing.',
      filingWarning: 'Keep certified-mail demand proof for Justice Court intake.'
    };
  }
  if (amount <= 15000) {
    return {
      recommendedCourt: 'Nevada Justice Court — General Civil (Cap: $15,000 · NRS 4.370)',
      attorneyAllowed: 'Pro se or counsel permitted under JCRCP; bench or civil jury upon timely demand.',
      filingWarning: 'Counterclaims over $15,000 trigger transfer to Nevada Judicial District Court.'
    };
  }
  return {
    recommendedCourt: 'Nevada Judicial District Court (Exceeds $15,000)',
    attorneyAllowed: 'NRCP formal pretrial discovery, bench motions, & District Court jury trial.',
    filingWarning: 'Claims above $15,000 cannot remain in Justice Court.'
  };
}

export interface CriminalCourtAssessment {
  courtName: string;
  pretrialPath: string;
  trialModeSummary: string;
  statuteAnchor: string;
}

export function evaluateCriminalCourtTier(
  jurisdiction: Jurisdiction,
  offenseLevel: 'infraction' | 'misdemeanor' | 'gross_misdemeanor' | 'felony',
  preferredTrial: 'bench' | 'jury'
): CriminalCourtAssessment {
  if (jurisdiction === 'CA') {
    if (offenseLevel === 'infraction') {
      return {
        courtName: 'California Superior Court — Traffic / Infraction Division',
        pretrialPath: 'Arraignment & informal discovery (PC § 1054.1); trial by written declaration or court appearance.',
        trialModeSummary: 'Bench Trial ONLY (Cal. Penal Code § 19.6) — no statutory right to a jury trial on infractions.',
        statuteAnchor: 'Cal. Penal Code §§ 19.6, 1042.5 · 45-Day Trial Rule'
      };
    }
    if (offenseLevel === 'misdemeanor') {
      return {
        courtName: 'California Superior Court — Misdemeanor Criminal Dept.',
        pretrialPath: 'Arraignment, PC § 1538.5 suppression motion (10 court days notice), and 30/45-day speedy trial clock (PC § 1382).',
        trialModeSummary:
          preferredTrial === 'jury'
            ? '12-Person Unanimous Jury Trial (Cal. Const. art. I, § 16) unless personally waived by defendant and People.'
            : 'Bench Trial before Superior Court Judge (requires explicit jury waiver on the record by defendant & prosecutor).',
        statuteAnchor: 'Cal. Penal Code §§ 1382(a)(3), 1538.5 · Cal. Const. art. I, § 16'
      };
    }
    return {
      courtName: 'California Superior Court — Felony Criminal Dept. (U.S. District Court if Federal)',
      pretrialPath: 'Arraignment -> PC § 859b Preliminary Hearing (10 court days in custody / 60 days out) -> Information -> PC § 1538.5 / § 995 Pretrial Motions.',
      trialModeSummary:
        preferredTrial === 'jury'
          ? '12-Person Unanimous Felony Jury Trial (60-day clock from Information under PC § 1382).'
          : 'Superior Court Bench Trial (only if defendant, counsel, and District Attorney all waive jury on the record).',
      statuteAnchor: 'Cal. Penal Code §§ 859b, 995, 1382(a)(2), 1538.5'
    };
  }

  // Nevada Criminal
  if (offenseLevel === 'infraction') {
    return {
      courtName: 'Nevada Justice Court / Municipal Court — Civil/Traffic Infraction',
      pretrialPath: 'Contested citation hearing; informal officer disclosure.',
      trialModeSummary: 'Bench Hearing ONLY before Justice of the Peace or Municipal Judge (no jury right).',
      statuteAnchor: 'Nev. NRS 4.370 & NRS 484A'
    };
  }
  if (offenseLevel === 'misdemeanor') {
    return {
      courtName: 'Nevada Justice Court — Criminal Misdemeanor Division (NRS 4.370(3))',
      pretrialPath: 'Arraignment, NRS 174.235 discovery, & NRS 179.085 pretrial suppression; 60-day speedy trial (NRS 178.556).',
      trialModeSummary:
        preferredTrial === 'jury'
          ? 'Justice Court Misdemeanors default to BENCH TRIAL — except Jury Trial applies where constitutional right attaches (e.g., domestic battery under Andersen v. Eighth Judicial Dist. Ct.).'
          : 'Justice Court Bench Trial before Justice of the Peace (standard forum under NRS 4.370(3)).',
      statuteAnchor: 'Nev. NRS 4.370(3) · NRS 175.011 · Andersen, 135 Nev. 321'
    };
  }
  return {
    courtName: 'Nevada Justice Court (Prelim) -> Nevada Judicial District Court (Trial)',
    pretrialPath: 'Justice Court Initial Appearance & NRS 171.196 Preliminary Hearing (15 days) -> Bind-Over to District Court -> NRS 179.085 Suppression & 60-Day Clock (NRS 178.556).',
    trialModeSummary:
      preferredTrial === 'jury'
        ? '12-Person District Court Jury Trial (NRS 175.021) with unanimous verdict required.'
        : 'District Court Bench Trial (requires written jury waiver approved by Court & State under NRS 175.011).',
    statuteAnchor: 'Nev. NRS 171.196 · NRS 175.011 / 175.021 · NRS 178.556 · NRS 179.085'
  };
}
