import {
  AnalyzedDocumentResult,
  CampaignId,
  EvidenceItem,
  Jurisdiction,
  PracticeArea
} from '../types/legal';
import { evaluateCriminalCourtTier, evaluateVenueThreshold } from './deadlineCalculator';

/**
 * Lightweight client-side text extractor supporting TXT, CSV, JSON, MD, and raw ASCII/UTF-8 text streams in PDFs.
 */
export async function extractReadableTextFromFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const raw = new TextDecoder('latin1').decode(bytes);
    const literals: string[] = [];
    const regex = /\(([^()\\]{3,160})\)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      const cleaned = match[1].replace(/[^\x20-\x7E\n]/g, ' ').trim();
      if (cleaned.length >= 3 && /[a-zA-Z0-9]/.test(cleaned)) {
        literals.push(cleaned);
      }
    }
    if (literals.length > 0) {
      return literals.join(' ');
    }
    return raw.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s{2,}/g, ' ').slice(0, 8000);
  }

  return await file.text();
}

export function analyzeLegalDocumentText(
  fileName: string,
  text: string,
  campaignContext?: {
    campaignId: CampaignId;
    jurisdiction: Jurisdiction;
    practiceArea: PracticeArea;
  }
): AnalyzedDocumentResult {
  const lower = text.toLowerCase();

  // Detect Jurisdiction from text, but lock to active campaign jurisdiction when provided
  const caScore =
    (
      lower.match(
        /california|ccp|ab 2347|ab 2049|1950\.5|ud-105|sc-100|superior court|santa clara|south county|f2600922|1538\.5|859b|1382|1054\.1|11370\.1|33600|23920|25850|5652|morales|trombetta|youngblood/g
      ) || []
    ).length;
  const nvScore =
    (
      lower.match(
        /nevada|nrs|clark county|washoe|lyon county|canal township|fernley|silver springs|25cr430|25ly04046|justice court|district court|40\.253|118a\.242|73\.010|171\.196|178\.556|179\.085|175\.021|200\.485|200\.481|33\.018|50\.085|50\.135|50\.155|52\.015|50\.275|289\.830|andersen/g
      ) || []
    ).length;

  let textJurisdiction: Jurisdiction | 'UNKNOWN' = 'UNKNOWN';
  if (caScore > nvScore && caScore > 0) textJurisdiction = 'CA';
  else if (nvScore > caScore && nvScore > 0) textJurisdiction = 'NV';

  const targetJurisdiction: Jurisdiction =
    campaignContext?.jurisdiction ?? (textJurisdiction === 'NV' ? 'NV' : 'CA');
  const detectedJurisdiction: Jurisdiction | 'UNKNOWN' = campaignContext
    ? campaignContext.jurisdiction
    : textJurisdiction;

  const crimScore =
    (
      lower.match(
        /criminal|felony|misdemeanor|infraction|miranda|brady|warrantless|suppress|1538\.5|1382|859b|1054\.1|179\.085|178\.556|171\.196|174\.235|200\.485|11370\.1|33600|25850|289\.830|50\.085|52\.015|domestic battery|body-worn camera|bwc|zip gun|pat-search|book safe|trombetta|morales|crawford|jury trial|bench trial|arraignment|preliminary hearing|bind-over|people v\.|state of nevada v\./g
      ) || []
    ).length;
  const civilScore =
    (
      lower.match(
        /unlawful detainer|eviction|security deposit|small claims|ud-105|sc-100|40\.253|118a\.242|1950\.5|summary judgment|437c|escrow|pay or quit/g
      ) || []
    ).length;

  const detectedPracticeArea: PracticeArea =
    campaignContext?.practiceArea ?? (crimScore > civilScore ? 'criminal' : 'civil');

  // Extract dollar amounts
  const amountMatches = [...text.matchAll(/\$\s?([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g)];
  const detectedAmounts = amountMatches
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => !Number.isNaN(n) && n > 0);
  const primaryAmount = detectedAmounts.length > 0 ? Math.max(...detectedAmounts) : 0;

  let venueRecommendation = '';
  if (detectedPracticeArea === 'criminal') {
    const offense: 'infraction' | 'misdemeanor' | 'gross_misdemeanor' | 'felony' = /felony|information|indictment|859b|171\.196/i.test(lower)
      ? 'felony'
      : /gross misdemeanor/i.test(lower) && targetJurisdiction === 'NV'
      ? 'gross_misdemeanor'
      : /infraction/i.test(lower)
      ? 'infraction'
      : 'misdemeanor';
    const trialPref: 'bench' | 'jury' = /bench trial|waive jury/i.test(lower) ? 'bench' : 'jury';
    const crimTier = evaluateCriminalCourtTier(targetJurisdiction, offense, trialPref);
    venueRecommendation = `${crimTier.courtName} (${crimTier.trialModeSummary.split('(')[0].trim()})`;
  } else {
    venueRecommendation =
      primaryAmount > 0
        ? evaluateVenueThreshold(targetJurisdiction, primaryAmount, 'individual').recommendedCourt
        : targetJurisdiction === 'CA'
        ? 'Confirm amount against CA $12,500 Small Claims / $35,000 Limited Civil caps'
        : 'Confirm amount against NV $10,000 Small Claims / $15,000 Justice Court / District caps';
  }

  const detectedDeadlines: string[] = [];
  const riskFlags: string[] = [];

  if (campaignContext && textJurisdiction !== 'UNKNOWN' && textJurisdiction !== campaignContext.jurisdiction) {
    riskFlags.push(
      `JURISDICTION NOTICE: Uploaded file references ${textJurisdiction} authority while your active campaign is ${campaignContext.jurisdiction}. Only ${campaignContext.jurisdiction} rules apply to this docket.`
    );
  }

  if (detectedPracticeArea === 'criminal') {
    if (targetJurisdiction === 'CA') {
      if (/warrantless|no warrant|pried|1538\.5|consent|pat-search|handcuff|cooler/i.test(lower)) {
        riskFlags.push(
          'FOURTH AMENDMENT / COERCED CONSENT: Conflicting report claims ("conversational consent" vs. weapons pat-search & 4-deputy encirclement) — move to suppress under Cal. Penal Code § 1538.5.'
        );
        detectedDeadlines.push('Cal. Penal Code § 1538.5: Serve pretrial suppression notice 10 court days before hearing');
      }
      if (/brady|exculpatory|withheld|cctv|camera|bwc|body-worn|bodycam|1054\.1|landline/i.test(lower)) {
        riskFlags.push(
          'BRADY / DISCOVERY TRAP: Unproduced BWC, CAD audio, or off-book landline serial check — serve PC § 1054.1 / § 1054.5(b) informal demand immediately.'
        );
        detectedDeadlines.push('Cal. Penal Code § 1054.1: Mandatory prosecution disclosure >= 30 days before trial');
      }
      if (/book safe|trombetta|youngblood|unlogged|landline|chain of custody|shaver|yen/i.test(lower)) {
        riskFlags.push(
          'CHAIN OF CUSTODY / TROMBETTA RISK: Opened book safe returned unlogged with personal items impairs fingerprint/DNA preservation.'
        );
      }
      if (/morales|dried up|dry creek|found property|5652|11370\.1|25850/i.test(lower)) {
        riskFlags.push(
          'STATUTORY & KNOWLEDGE DEFENSE: Temporary found-property surrender lacks criminal intent (People v. Morales), and a summer-dried creek bars FG § 5652(a); audit Count 4 PC § 25850(a) pleading tier.'
        );
      }
      if (/miranda|counsel|lawyer|unrecorded|custodial|post-handcuff/i.test(lower)) {
        riskFlags.push(
          'MIRANDA / CONFRONTATION RISK: Custodial statements immediately after handcuffing without waiver violate Miranda.'
        );
      }
      if (/speedy|waive time|1382|859b|days elapsed|custody/i.test(lower)) {
        detectedDeadlines.push(
          'Cal. PC § 859b (10 court days felony prelim) & PC § 1382 (30/45d Misd., 60d Felony trial)'
        );
        if (/6[1-9]\s*days|22\s*days|no waiver|without waiver/i.test(lower)) {
          riskFlags.push('SPEEDY TRIAL / PRELIM VIOLATION: Statutory clock may have expired without waiver — move to dismiss!');
        }
      }
    } else {
      // Strictly Nevada Criminal rules only
      if (/warrantless|no warrant|179\.085|consent|interior|closet|doorway/i.test(lower)) {
        riskFlags.push(
          'FOURTH AMENDMENT ISSUE: Challenge warrantless residential entry or interior search under Nev. NRS 179.085 (15 days prior to trial).'
        );
        detectedDeadlines.push('Nev. NRS 179.085: File Justice / District Court pretrial motion to suppress');
      }
      if (/brady|exculpatory|withheld|bwc|body-worn|bodycam|too large|174\.235|289\.830|evidence: none/i.test(lower)) {
        riskFlags.push(
          'BRADY / BWC VIOLATION: Body-worn camera footage or expired Ring link withheld — move in limine pretrial under Nev. NRS 174.235, NRS 289.830 & Brady.'
        );
        detectedDeadlines.push('Nev. NRS 174.235 / NRS 289.830: Move to exclude unproduced BWC prior to first witness');
      }
      if (/miranda|counsel|lawyer|unrecorded|custodial|crawford|50\.155/i.test(lower)) {
        riskFlags.push(
          'CONFRONTATION / WITNESS EXCLUSION: Testimonial hearsay without cross-examination violates 6th Amendment Crawford; invoke NRS 50.155 witness exclusion at opening gavel.'
        );
      }
      if (/exif|52\.015|50\.275|50\.085|retaliat|tpo|protective order|reyez|misspell/i.test(lower)) {
        riskFlags.push(
          'FOUNDATION & IMPEACHMENT LEVER: Unauthenticated photos without EXIF timestamps fail NRS 52.015; written retaliation & TPO contact violations establish bias under NRS 50.085.'
        );
        detectedDeadlines.push(
          'Nev. NRS 50.085 & NRS 52.015: Mark impeachment exhibits & object to EXIF-less photos at trial'
        );
      }
      if (/speedy|waive time|178\.556|171\.196|days elapsed|custody/i.test(lower)) {
        detectedDeadlines.push(
          'Nev. NRS 171.196 (15-day Justice Ct Prelim) & NRS 178.556 (60-day District/Justice trial)'
        );
        if (/6[1-9]\s*days|22\s*days|no waiver|without waiver/i.test(lower)) {
          riskFlags.push('SPEEDY TRIAL / PRELIM VIOLATION: Statutory clock may have expired without waiver — move to dismiss!');
        }
      }
    }
  } else if (targetJurisdiction === 'CA') {
    if (/5\s*(court\s*)?days/i.test(text)) {
      riskFlags.push('TRAP DETECTED: Document recites "5 days" for CA eviction—violates AB 2347 (10 court days mandatory).');
      detectedDeadlines.push('10 court days (AB 2347 overrides obsolete 5-day summons)');
    }
    if (/ab\s*2347|ud-105|unlawful detainer/i.test(text)) {
      detectedDeadlines.push('Cal. CCP § 1167 (AB 2347): 10 court days to file UD-105 Answer');
    }
    if (/summary judgment|msj|437c|ab\s*2049/i.test(text)) {
      detectedDeadlines.push('Cal. CCP § 437c (AB 2049): 81 calendar days minimum notice before hearing');
      if (/60\s*days|62\s*days|75\s*days/i.test(text)) {
        riskFlags.push('SHORT-SERVED MSJ: Notice period under 81 days violates AB 2049 (CCP § 437c).');
      }
    }
    if (/deposit|1950\.5/i.test(text)) {
      detectedDeadlines.push('Cal. Civ. Code § 1950.5: 21 calendar days to return deposit with receipts');
    }
  } else {
    if (/7-day|pay or quit|40\.253/i.test(text)) {
      detectedDeadlines.push('Nev. NRS 40.253: 7 judicial days (exclude weekends & court holidays) to pay or file Tenant Affidavit');
      if (/weekend|saturday|sunday|calendar days/i.test(lower)) {
        riskFlags.push('NOTICE DEFECT: 7-Day NV notice appears to count non-judicial weekend/calendar days.');
      }
    }
    if (/deposit|escrow|118a\.242/i.test(text)) {
      detectedDeadlines.push('Nev. NRS 118A.242: 30 calendar days to return deposit or itemized accounting');
    }
    if (/summary judgment|msj|jcrcp|nrcp/i.test(text)) {
      detectedDeadlines.push('Nev. JCRCP 56 / NRCP 56: Dispositive motion notice timeline');
    }
  }

  if (/unsigned|uncertified|no badge|missing signature|forged|tampered/i.test(lower)) {
    riskFlags.push('AUTHENTICATION RISK: Missing certification, unsigned statement, or badge discrepancy detected.');
  }
  if (riskFlags.length === 0) {
    riskFlags.push(
      `Review service dates, constitutional advisements, and ${targetJurisdiction} statutory deadlines against Court Docket.`
    );
  }
  if (detectedDeadlines.length === 0) {
    if (detectedPracticeArea === 'criminal') {
      detectedDeadlines.push(
        targetJurisdiction === 'NV'
          ? 'Check NRS 171.196 (15d Prelim), NRS 179.085 (Suppress), & NRS 178.556 (60d Trial)'
          : 'Check PC § 859b (10d Prelim), PC § 1538.5 (Suppress), & PC § 1382 (30/45/60d Trial)'
      );
    } else {
      detectedDeadlines.push(
        targetJurisdiction === 'NV'
          ? 'Check NRS 40.253 (7 judicial days) and NRS 118A.242 (30-day deposit return)'
          : 'Check AB 2347 (10 court days) and Civ. Code § 1950.5 (21-day deposit return)'
      );
    }
  }

  const excerpt = text.replace(/\s+/g, ' ').trim().slice(0, 340);

  const generatedExhibit: EvidenceItem = {
    id: `uploaded-${Date.now()}`,
    title: `Uploaded Exhibit: ${fileName}`,
    level: 3,
    campaignId: campaignContext?.campaignId,
    jurisdiction: targetJurisdiction,
    practiceArea: detectedPracticeArea,
    category: 'Uploaded',
    summary: excerpt || 'Imported party filing uploaded via Document Analyzer.',
    uvSecret: `FORENSIC AUDIT: ${riskFlags.join(' | ')}`,
    uvRevealed: true,
    collected: true,
    statuteRef: detectedDeadlines[0] || `General ${targetJurisdiction} Pro Se Exhibit`,
    authenticity: riskFlags.some((r) =>
      /TRAP|DEFECT|SHORT-SERVED|FOURTH AMENDMENT|BRADY|MIRANDA|SPEEDY|FOUNDATION/.test(r)
    )
      ? 'Defective'
      : 'Needs Review'
  };

  return {
    fileName,
    detectedJurisdiction,
    detectedPracticeArea,
    detectedAmounts,
    venueRecommendation,
    detectedDeadlines,
    riskFlags,
    excerpt,
    generatedExhibit
  };
}

export const SAMPLE_DOCUMENTS: Record<
  'CA_PACKET' | 'NV_PACKET' | 'CA_CRIMINAL_PACKET' | 'NV_CRIMINAL_PACKET',
  { name: string; content: string }
> = {
  CA_PACKET: {
    name: 'Sample_CA_Eviction_And_Deposit_Notice.txt',
    content: `SUPERIOR COURT OF CALIFORNIA - UNLAWFUL DETAINER & DEPOSIT DEMAND
Case Reference: Unit 4B, Harbor View Apartments, California
Notice Served: Posted on door demanding UD-105 Answer within 5 days.
Security Deposit Held: $9,450.00 withheld 26 days after move-out.
Deduction Claimed: $4,950.00 emergency repainting (no third-party receipt attached).
Motion for Summary Judgment (CCP 437c): Served 62 days prior to hearing date.
Server Log: Missing registered process server badge number.`
  },
  NV_PACKET: {
    name: 'Sample_NV_Summary_Eviction_Escrow.txt',
    content: `LAS VEGAS JUSTICE COURT - NEVADA SUMMARY EVICTION & ESCROW AUDIT
Property: Mojave Crest Condo #214, Clark County, Nevada
Notice: 7-Day Notice to Pay Rent or Quit under NRS 40.253 posted Friday evening, counting Saturday and Sunday as calendar days.
Escrow / Security Deposit Withheld: $8,900.00 retained for 38 days without NRS 118A.242 itemized accounting.
Jurisdiction Check: Claimed under NRS 73.010 ($10,000 Small Claims cap).`
  },
  CA_CRIMINAL_PACKET: {
    name: 'Sample_CA_SantaClara_F2600922_Suppression_Audit.txt',
    content: `SUPERIOR COURT OF CALIFORNIA, COUNTY OF SANTA CLARA - SOUTH COUNTY COURTHOUSE
People v. Mateo Cruz (Case No. F2600922 · Incident 26-158-0081)
Counts: HS 11370.1(a), PC 33600 (Zip Gun), PC 23920, PC 25850(a) [mislabeled Felony p.3], FG 5652(a)
Search Contradiction (PC 1538.5): Deputy Holloway claims conversational consent ("sure"/"ok"), while Deputy Thorne admits active weapons pat-search, cooler order, 4 deputies surrounding Cruz, & post-handcuff questioning.
Chain & Discovery (Trombetta / PC 1054.1): Locked book safe opened and returned unlogged with shaver, Chinese yen, and old lottery ticket; transfer-station landline serial query lacks property receipt or BWC audio.
Waterway Defense (People v. Morales): Abandoned items recovered from dried-up summer creek bed intending morning surrender.`
  },
  NV_CRIMINAL_PACKET: {
    name: 'Sample_NV_CanalTownship_25CR430_Defense_Audit.txt',
    content: `JUSTICE COURT OF CANAL TOWNSHIP, LYON COUNTY (FERNLEY, NV)
State of Nevada v. Dante Reyes (Case No. 25-CR-430-3F · LCSO 25LY04046 · NRS 200.485)
Amended Complaint Defect: Misspells Defendant legal surname as "REYEZ".
Withheld BWC (NRS 174.235 / NRS 289.830 / Brady): Report LYDA00003 confirms BWC 25LY43787 available; discovery email states "files are too large to send via email"; Ring link says "EVIDENCE: None."
Foundation (NRS 52.015): 11 cropped discovery photos lack EXIF timestamps and certified medical records.
Impeachment (NRS 50.085 & TPO Violations): Dec 17 email admits retaliatory motive ("You cut me off like I was nothing") followed by March & May 2026 TPO contact violations.`
  }
};
