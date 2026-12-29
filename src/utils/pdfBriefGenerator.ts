import { jsPDF } from 'jspdf';
import { CourtTier, EvidenceItem, Jurisdiction, PracticeArea, StatuteCard } from '../types/legal';

export interface LegalBriefInput {
  jurisdiction: Jurisdiction;
  practiceArea: PracticeArea;
  courtTier: CourtTier;
  caseNumber: string;
  courtName: string;
  caseTitle: string;
  filerName: string;
  filerAddress: string;
  plaintiffName: string;
  defendantName: string;
  disputedAmount: number;
  disputedLabel: string;
  reliefRequested: string;
  caseNotes: string;
  exhibits: EvidenceItem[];
  selectedStatutes: StatuteCard[];
}

/**
 * Draws California CRC Rule 2.111-style 28-line pleading paper margin numbers & vertical rules,
 * or Nevada court pleading margin borders, plus page footer.
 */
function drawCourtPageChrome(
  doc: jsPDF,
  jurisdiction: Jurisdiction,
  practiceArea: PracticeArea,
  caseNumber: string,
  pageNum: number
) {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();

  if (jurisdiction === 'CA') {
    doc.setDrawColor(140, 148, 160);
    doc.setLineWidth(0.4);
    doc.line(54, 48, 54, pageHeight - 52);
    doc.line(58, 48, 58, pageHeight - 52);
    doc.line(pageWidth - 46, 48, pageWidth - 46, pageHeight - 52);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(125, 132, 145);
    const startY = 66;
    const stepY = (pageHeight - 126) / 27;
    for (let i = 1; i <= 28; i++) {
      doc.text(String(i), 38, startY + (i - 1) * stepY, { align: 'right' });
    }
  } else {
    doc.setDrawColor(150, 155, 165);
    doc.setLineWidth(0.5);
    doc.line(54, 48, 54, pageHeight - 52);
    doc.line(pageWidth - 46, 48, pageWidth - 46, pageHeight - 52);
  }

  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 95, 105);
  const footerLabel =
    practiceArea === 'criminal'
      ? `Case No. ${caseNumber} · Criminal Pretrial / Bench / Jury Defense Memorandum`
      : jurisdiction === 'CA'
      ? `Case No. ${caseNumber} · Pro Per Trial Brief & Points of Authorities`
      : `Case No. ${caseNumber} · In Proper Person Trial Brief & Memorandum`;
  doc.text(footerLabel, 72, pageHeight - 30);
  doc.text(`Page ${pageNum}`, pageWidth - 52, pageHeight - 30, { align: 'right' });
}

export function generateCourtBriefPdf(input: LegalBriefInput): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const leftMargin = 72;
  const maxWidth = pageWidth - leftMargin - 60;
  let y = 64;
  let pageNum = 1;
  const isCrim = input.practiceArea === 'criminal';

  drawCourtPageChrome(doc, input.jurisdiction, input.practiceArea, input.caseNumber, pageNum);

  const ensureSpace = (neededPt: number) => {
    if (y + neededPt > pageHeight - 68) {
      doc.addPage();
      pageNum += 1;
      drawCourtPageChrome(doc, input.jurisdiction, input.practiceArea, input.caseNumber, pageNum);
      y = 66;
    }
  };

  const writeWrapped = (
    text: string,
    opts?: { fontSize?: number; style?: 'normal' | 'bold' | 'italic'; lineHeight?: number; indent?: number }
  ) => {
    const fontSize = opts?.fontSize ?? 11;
    const style = opts?.style ?? 'normal';
    const lineHeight = opts?.lineHeight ?? fontSize * 1.45;
    const indent = opts?.indent ?? 0;

    doc.setFont('times', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(22, 26, 34);

    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, leftMargin + indent, y);
      y += lineHeight;
    }
  };

  const writeSectionHeader = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(18, 22, 30);
    doc.text(title, pageWidth / 2, y, { align: 'center' });
    y += 18;
  };

  // 1. Filer Block (Top Left)
  writeWrapped(input.filerName || 'Self-Represented Litigant', { style: 'bold', fontSize: 11, lineHeight: 15 });
  writeWrapped(input.filerAddress || 'Address on File with Clerk', { fontSize: 10.5, lineHeight: 14 });
  writeWrapped(
    isCrim
      ? input.jurisdiction === 'CA'
        ? 'Defendant Appearing In Pro Per (Faretta)'
        : 'Defendant Appearing In Proper Person (Faretta)'
      : input.jurisdiction === 'CA'
      ? 'Defendant / Claimant In Pro Per'
      : 'Plaintiff / Respondent In Proper Person',
    { style: 'italic', fontSize: 10.5, lineHeight: 14 }
  );
  y += 14;

  // 2. Court Title (Centered)
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 18, 25);
  const courtHeader = isCrim
    ? input.jurisdiction === 'CA'
      ? 'SUPERIOR COURT OF CALIFORNIA, COUNTY OF SANTA CLARA\nSOUTH COUNTY COURTHOUSE · CRIMINAL DEPT. 402'
      : 'IN THE JUSTICE COURT OF CANAL TOWNSHIP, COUNTY OF LYON\nSTATE OF NEVADA · FERNLEY BENCH / ANDERSEN JURY RECORD'
    : input.jurisdiction === 'CA'
    ? 'SUPERIOR COURT OF THE STATE OF CALIFORNIA\nDEPARTMENT 402 — CIVIL / UNLAWFUL DETAINER'
    : 'JUSTICE COURT OF THE STATE OF NEVADA\nCLARK COUNTY · DEPARTMENT 402';

  for (const line of courtHeader.split('\n')) {
    doc.text(line, pageWidth / 2, y, { align: 'center' });
    y += 16;
  }
  y += 8;

  // 3. Two-Column Caption Box
  const captionStartY = y;
  const captionLeftWidth = 240;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  const pLines = doc.splitTextToSize(`${input.plaintiffName},`, captionLeftWidth) as string[];
  let cy = captionStartY + 12;
  for (const l of pLines) {
    doc.text(l, leftMargin, cy);
    cy += 13;
  }
  doc.setFont('times', 'normal');
  doc.text(isCrim ? 'Plaintiff / The State,' : 'Plaintiff / Moving Party,', leftMargin + 24, cy);
  cy += 16;
  doc.text('vs.', leftMargin + 10, cy);
  cy += 16;
  doc.setFont('times', 'bold');
  const dLines = doc.splitTextToSize(`${input.defendantName},`, captionLeftWidth) as string[];
  for (const l of dLines) {
    doc.text(l, leftMargin, cy);
    cy += 13;
  }
  doc.setFont('times', 'normal');
  doc.text(isCrim ? 'Defendant (In Pro Per).' : 'Defendant / Respondent.', leftMargin + 24, cy);
  cy += 12;

  const rightColX = leftMargin + captionLeftWidth + 18;
  doc.setDrawColor(40, 45, 55);
  doc.setLineWidth(0.7);
  doc.line(leftMargin, cy, leftMargin + captionLeftWidth + 6, cy);
  doc.line(leftMargin + captionLeftWidth + 6, captionStartY, leftMargin + captionLeftWidth + 6, cy);

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Case No.: ${input.caseNumber}`, rightColX, captionStartY + 18);
  doc.setFont('times', 'normal');
  doc.text(`Forum: ${input.courtTier} · Dept. 402`, rightColX, captionStartY + 34);
  doc.text(
    isCrim ? 'PRETRIAL SUPPRESSION, BENCH' : input.jurisdiction === 'CA' ? 'TRIAL BRIEF & MEMORANDUM' : 'MEMORANDUM OF POINTS &',
    rightColX,
    captionStartY + 54
  );
  doc.text(
    isCrim ? '& JURY DEFENSE BRIEF' : input.jurisdiction === 'CA' ? 'OF POINTS AND AUTHORITIES' : 'AUTHORITIES (NRS / JCRCP)',
    rightColX,
    captionStartY + 68
  );
  doc.text(
    isCrim ? input.disputedLabel : `Amount in Controversy: $${input.disputedAmount.toLocaleString()}`,
    rightColX,
    captionStartY + 86
  );

  y = Math.max(cy + 20, captionStartY + 106);

  // 4. Section I: Preliminary Statement & Jurisdiction
  writeSectionHeader('I. PRELIMINARY STATEMENT & PROCEDURAL POSTURE');
  writeWrapped(
    isCrim
      ? input.jurisdiction === 'CA'
        ? `COMES NOW Defendant ${input.filerName || 'In Pro Per'} and respectfully submits this Omnibus Pretrial Suppression (Cal. Penal Code § 1538.5), Trombetta/Youngblood Chain Preservation, PC § 1054.1 Discovery, and Jury Trial Memorandum in ${input.caseTitle} (Case No. ${input.caseNumber}). Jurisdiction properly lies in the Superior Court of California, County of Santa Clara, under PC §§ 859b & 1382, People v. Morales (25 Cal.4th 34), and Cal. Const. art. I, § 16.`
        : `COMES NOW Defendant ${input.filerName || 'In Proper Person'} and respectfully submits this Omnibus Motion in Limine (Unproduced BWC · NRS 174.235 / NRS 289.830), Crawford Witness & Foundation Challenge (NRS 50.155 / NRS 52.015), and Impeachment Memorandum (NRS 50.085) in ${input.caseTitle} (Case No. ${input.caseNumber}) before the Justice Court of Canal Township, preserving Andersen Jury and Lyon County District Court appellate rights.`
      : input.jurisdiction === 'CA'
      ? `COMES NOW ${input.filerName || 'the Self-Represented Party'}, appearing In Pro Per, and respectfully submits this Trial Brief and Evidentiary Summary in ${input.caseTitle} (Case No. ${input.caseNumber}). The amount in controversy ($${input.disputedAmount.toLocaleString()}) falls within California Small Claims / Limited Civil jurisdiction (Cal. CCP §§ 116.220, 85), and the opposing party's procedural defects bar default or summary relief.`
      : `COMES NOW ${input.filerName || 'the Self-Represented Party'}, appearing In Proper Person, and respectfully submits this Memorandum of Points and Authorities in ${input.caseTitle} (Case No. ${input.caseNumber}). The disputed sum ($${input.disputedAmount.toLocaleString()}) falls squarely within Nevada Justice Court jurisdiction under NRS 73.010 ($10,000 Small Claims) and NRS 4.370 ($15,000 Civil).`
  );

  // 5. Section II: Selected Statutory Authorities (strictly filtered to active campaign)
  const campaignStatutes = input.selectedStatutes.filter(
    (st) => st.jurisdiction === input.jurisdiction && st.practiceArea === input.practiceArea
  );
  writeSectionHeader('II. STATEMENT OF CONTROLLING STATUTORY AUTHORITIES');
  if (campaignStatutes.length === 0) {
    writeWrapped('No specific statutes selected; general rules of procedure, constitutional protections, and evidence apply.');
  } else {
    campaignStatutes.forEach((st, idx) => {
      writeWrapped(`${idx + 1}. ${st.code} (${st.courtTier}) — ${st.title}`, { style: 'bold', fontSize: 11 });
      writeWrapped(st.summary, { indent: 14, fontSize: 10.5 });
      writeWrapped(`Procedural Rule / Trap Warning: ${st.trapWarning}`, {
        indent: 14,
        style: 'italic',
        fontSize: 10
      });
      y += 4;
    });
  }

  // 6. Section III: Schedule of Collected 3D Inventory Exhibits & UV Forensics
  writeSectionHeader('III. SCHEDULE OF COLLECTED EXHIBITS & FORENSIC INSPECTION');
  const collected = input.exhibits.filter(
    (e) =>
      e.collected &&
      (e.jurisdiction === 'ALL' || e.jurisdiction === input.jurisdiction) &&
      (!e.practiceArea || e.practiceArea === 'ALL' || e.practiceArea === input.practiceArea)
  );
  if (collected.length === 0) {
    writeWrapped(
      'No exhibits have been logged from the 3D investigation yet. Collect exhibits in the Midnight Alley and Courthouse Records Vault to populate this evidentiary schedule.'
    );
  } else {
    collected.forEach((ex, idx) => {
      writeWrapped(
        `Exhibit ${idx + 1}: ${ex.title} [${ex.category} · Status: ${ex.authenticity}]`,
        { style: 'bold', fontSize: 11 }
      );
      writeWrapped(`Statutory Anchor: ${ex.statuteRef}`, { indent: 14, fontSize: 10 });
      writeWrapped(`Summary: ${ex.summary}`, { indent: 14, fontSize: 10.5 });
      if (ex.uvRevealed) {
        writeWrapped(`UV Forensic Finding: ${ex.uvSecret}`, {
          indent: 14,
          style: 'bold',
          fontSize: 10
        });
      } else {
        writeWrapped('UV Forensic Scan: Pending ultraviolet inspection.', {
          indent: 14,
          style: 'italic',
          fontSize: 10
        });
      }
      y += 5;
    });
  }

  // 7. Section IV: Litigant Case Notes & Factual Proffer
  writeSectionHeader('IV. LITIGANT CASE NOTES & FACTUAL PROFFER');
  const notesBody = input.caseNotes.trim()
    ? input.caseNotes.trim()
    : 'No supplemental case notes entered by litigant prior to brief compilation.';
  writeWrapped(notesBody, { fontSize: 10.5 });

  // 8. Section V: Prayer for Relief & Verification / Certificate
  writeSectionHeader('V. PRAYER FOR RELIEF & VERIFICATION');
  writeWrapped(
    input.reliefRequested.trim() ||
      (isCrim
        ? input.jurisdiction === 'CA'
          ? `WHEREFORE, Defendant respectfully requests that the Superior Court: (1) GRANT pretrial suppression under Cal. Penal Code § 1538.5 due to contradictory pat-search and coerced-consent reports; (2) enter Trombetta/Youngblood & PC § 1054.1 sanctions for the unlogged book safe, missing BWC, and off-book landline query; (3) dismiss FG § 5652(a) on the dried-up creek bed & correct Count 4 (PC § 25850(a)); and (4) acquit Defendant of all charges under People v. Morales before a 12-person jury.`
          : `WHEREFORE, Defendant respectfully requests that the Canal Township Justice Court: (1) EXCLUDE testimony regarding unproduced BWC 25LY43787 under NRS 174.235, NRS 289.830 & Brady; (2) EXCLUDE unstamped EXIF-less photographs under NRS 52.015 & NRS 50.275; (3) invoke witness exclusion under NRS 50.155 and Crawford; (4) admit Defense Exhibits A, B & C under NRS 50.085; and (5) enter judgment of ACQUITTAL / NOT GUILTY on NRS 200.485.`
        : input.jurisdiction === 'CA'
        ? `WHEREFORE, the self-represented litigant respectfully requests that the Court: (1) quash defective service and dismiss any untimely Unlawful Detainer claim under AB 2347; (2) deny any short-served Summary Judgment motion under AB 2049; (3) order restitution of the $${input.disputedAmount.toLocaleString()} security deposit plus statutory bad-faith damages under Cal. Civ. Code § 1950.5; and (4) grant such further relief as the Court deems just.`
        : `WHEREFORE, the self-represented litigant respectfully requests that the Court: (1) enforce the Tenant Affidavit stay and dismiss any premature summary eviction under NRS 40.253; (2) order full restitution of the $${input.disputedAmount.toLocaleString()} escrow/security deposit plus statutory damages under NRS 118A.242; and (3) retain jurisdiction under NRS 73.010 / 4.370.`),
    { fontSize: 10.5 }
  );

  y += 14;
  ensureSpace(95);
  const dateStr = new Date().toISOString().slice(0, 10);
  writeWrapped(
    input.jurisdiction === 'CA'
      ? `I declare under penalty of perjury under the laws of the State of California that the foregoing is true and correct. Executed on ${dateStr}.`
      : `Pursuant to NRS 53.045, I declare under penalty of perjury under the laws of the State of Nevada that the foregoing is true and correct. Executed on ${dateStr}.`,
    { fontSize: 10 }
  );

  y += 20;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('__________________________________________', leftMargin, y);
  y += 14;
  doc.setFont('times', 'bold');
  doc.text(
    `${input.filerName || 'Self-Represented Litigant'} (${
      input.jurisdiction === 'CA' ? 'In Pro Per' : 'In Proper Person'
    })`,
    leftMargin,
    y
  );

  const safeCase = input.caseNumber.replace(/[^a-zA-Z0-9-_]/g, '_');
  doc.save(`Juris_Noir_Brief_${input.jurisdiction}_${input.practiceArea}_${safeCase}.pdf`);
}
