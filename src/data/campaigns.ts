import { CampaignConfig, CampaignId, ObjectionGround, StatuteCard } from '../types/legal';
import { CAMPAIGN_ENCOUNTERS } from './campaignEncounters';

const CIVIL_OBJECTIONS: ObjectionGround[] = [
  'Statutory Bar',
  'Improper Service',
  'Hearsay',
  'Foundation'
];

const CA_CRIMINAL_OBJECTIONS: ObjectionGround[] = [
  'Illegal Search (4th Am.)',
  'Brady / Chain of Custody',
  'Confrontation / Miranda',
  'Lack of Knowledge'
];

const NV_CRIMINAL_OBJECTIONS: ObjectionGround[] = [
  'Brady / Chain of Custody',
  'Foundation',
  'Confrontation / Miranda',
  'Bias / Impeachment'
];

export const STATUTES_DATABASE: StatuteCard[] = [
  // ===================== CALIFORNIA CIVIL =====================
  {
    id: 'ca-ccp-116-220',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    code: 'Cal. CCP §§ 116.220, 116.221, 116.231',
    title: 'California Small Claims Jurisdiction & Caps',
    summary:
      'Natural persons may sue for up to $12,500 in Small Claims Court (a division of Superior Court). Corporations and LLCs are capped at $6,250. Attorneys cannot represent parties at the Small Claims hearing (CCP § 116.530).',
    trapWarning:
      'Filing more than two Small Claims actions exceeding $2,500 in a single calendar year triggers the statutory bar under CCP § 116.231.',
    monetaryCap: '$12,500 Individual · $6,250 Business',
    deadlineRule: '20–70 days to hearing after SC-100 filing',
    tags: ['small claims', 'jurisdiction', 'monetary cap', 'pro se', 'superior court']
  },
  {
    id: 'ca-limited-civil',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    code: 'Cal. CCP §§ 85, 86 (SB 71)',
    title: 'California Limited Civil Threshold ($35,000)',
    summary:
      'Civil actions seeking $35,000 or less (excluding Small Claims) proceed as Limited Civil cases in Superior Court with streamlined discovery limits under CCP § 94.',
    trapWarning:
      'Do not confuse the $12,500 Small Claims cap with the $35,000 Limited Civil cap; discovery tools (interrogatories/depositions) are strictly limited in Limited Civil.',
    monetaryCap: 'Up to $35,000',
    deadlineRule: '30 calendar days to answer standard civil summons',
    tags: ['limited civil', 'threshold', 'discovery', 'venue', 'superior court']
  },
  {
    id: 'ca-ab-2347',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    code: 'Cal. CCP § 1167 (AB 2347, eff. 2025)',
    title: 'Unlawful Detainer 10-Court-Day Answer Window',
    summary:
      'AB 2347 expanded the tenant deadline to file a UD-105 Answer or responsive pleading in an Unlawful Detainer eviction from 5 court days to 10 court days after service of the Summons & Complaint.',
    trapWarning:
      'Count COURT DAYS only (exclude Saturdays, Sundays, and judicial holidays under CCP § 12a). Landlords using outdated 5-day summons forms issue defective process.',
    deadlineRule: '10 court days from service to file UD-105',
    tags: ['eviction', 'unlawful detainer', 'ab 2347', 'answer', 'summons']
  },
  {
    id: 'ca-ab-2049',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    code: 'Cal. CCP § 437c (AB 2049, eff. 2025)',
    title: 'Summary Judgment 81-Day Notice Mandate',
    summary:
      'AB 2049 extended notice for a Motion for Summary Judgment (MSJ) from 75 days to 81 calendar days before the hearing. Oppositions are due 20 calendar days before hearing; replies 11 days before.',
    trapWarning:
      'Add 2 court days if served electronically or 5 calendar days for California mail service (CCP § 1010.6 / § 1013). Short-served MSJs must be objected to immediately.',
    deadlineRule: '81 days notice · 20 days opposition · 11 days reply',
    tags: ['summary judgment', 'ab 2049', '437c', 'motion', 'deadline']
  },
  {
    id: 'ca-civ-1950-5',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    code: 'Cal. Civ. Code § 1950.5',
    title: 'Residential Security Deposit 21-Day Accounting',
    summary:
      'Landlords must return the security deposit or send an itemized statement with repair/cleaning receipts (for deductions >= $125) within 21 calendar days after the tenant vacates.',
    trapWarning:
      'Bad-faith retention exposes a landlord to statutory damages up to TWICE (2x) the security deposit amount in addition to actual wrongfully withheld funds.',
    monetaryCap: 'Up to 2x deposit bad-faith penalty',
    deadlineRule: '21 calendar days after move-out',
    tags: ['security deposit', '1950.5', 'receipts', 'bad faith']
  },

  // ===================== CALIFORNIA CRIMINAL (SUPERIOR COURT · F2600922) =====================
  {
    id: 'ca-pc-1538-5',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    code: 'Cal. Penal Code § 1538.5 & Fourth Amendment',
    title: 'Pretrial Suppression of Coerced Consent & Unlawful Search',
    summary:
      'Authorizes Superior Court defendants to suppress physical evidence and derivative statements where officers claim "conversational voluntary consent" while another officer admits executing a weapons pat-search, issuing commands, surrounding the suspect with four deputies, or asking consent post-handcuffs.',
    trapWarning:
      'Under Bumper v. North Carolina and PC § 1538.5, acquiescence to armed authority is not voluntary consent. Serve noticed motion at least 10 court days before the suppression hearing.',
    deadlineRule: '10 court days notice prior to Superior Court § 1538.5 hearing',
    tags: ['criminal', 'suppression', '1538.5', 'fourth amendment', 'consent', 'superior court']
  },
  {
    id: 'ca-pc-1054-1',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    code: 'Cal. Penal Code § 1054.1, Trombetta & Brady',
    title: 'Chain-of-Custody Preservation & Exculpatory Discovery',
    summary:
      'Mandates prosecution disclosure of all BWC footage, CAD audio, transfer-station landline logs, and Evidence.com metadata 30+ days before trial (PC § 1054.1). Returning a locked book safe unlogged with personal items inside destroys exculpatory fingerprint/DNA testing under Trombetta / Youngblood.',
    trapWarning:
      'Serve an Informal Discovery Demand under PC § 1054.5(b) demanding unedited BWC, transfer-station landline query logs, and Evidence.com property receipts at least 15 days before moving to compel.',
    deadlineRule: '30 days before trial (15-day informal PC § 1054.5 demand first)',
    tags: ['criminal', 'brady', '1054.1', 'trombetta', 'youngblood', 'chain of custody', 'bodycam']
  },
  {
    id: 'ca-hs-11370-morales',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    code: 'HS § 11370.1 · PC §§ 33600, 23920, 25850 · FG § 5652 · People v. Morales',
    title: 'Found Property, Temporary Control & Statutory Elements',
    summary:
      'HS § 11370.1 requires knowing possession of a usable controlled substance alongside an immediate, accessible, loaded firearm. Under People v. Morales (25 Cal.4th 34) / Mijares, brief temporary possession solely to safely surrender abandoned creek-bed property lacks criminal intent; FG § 5652(a) requires deposit into active state waters—not a summer dried-up creek bed.',
    trapWarning:
      'Audit the Felony Complaint line-by-line: Count 4 (PC § 25850(a)) was mislabeled a "Felony" on Page 3 despite misdemeanor triad/report classification. Challenge defaced-ID knowledge (PC § 23920) and missing DNA/fingerprint links.',
    deadlineRule: 'Raise at Prelim / PC § 995 Motion & Jury Instructions (CALCRIM)',
    tags: ['criminal', '11370.1', '33600', '23920', '25850', '5652', 'morales', 'found property']
  },
  {
    id: 'ca-pc-859b-1382',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    code: 'Cal. Penal Code §§ 859b & 1382',
    title: 'CA Felony Preliminary Hearing & Speedy Trial Clocks',
    summary:
      'Under PC § 859b, an in-custody felony defendant is entitled to a Superior Court preliminary hearing within 10 court days (60 calendar days out of custody). Under PC § 1382, trial must begin within 60 days of felony Information or 30/45 days for misdemeanors.',
    trapWarning:
      'Never casually enter a general time waiver ("waive time") at arraignment unless strategic—an unwaived statutory violation mandates dismissal under PC § 1382.',
    deadlineRule: '10 court days Prelim · 30/45d Misd. Trial · 60d Felony Trial',
    tags: ['criminal', 'speedy trial', '859b', '1382', 'preliminary hearing', 'superior court']
  },
  {
    id: 'ca-const-jury',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    code: 'Cal. Const. art. I, § 16 & Penal Code §§ 19.6, 1042',
    title: 'Superior Court Bench vs. 12-Person Jury Right',
    summary:
      'In California Superior Court, infractions are tried by bench trial only (no jury). Both misdemeanors and felonies carry the constitutional right to a 12-person unanimous jury unless personally waived on the record for a bench trial.',
    trapWarning:
      'Both defendant and prosecutor must consent on the record to waive a jury for a bench trial; in jury trials, present corroborated veteran/SSVF stability and chain gaps to defeat proof beyond a reasonable doubt.',
    deadlineRule: 'Unanimous 12-juror verdict required for Misd. & Felony',
    tags: ['criminal', 'jury trial', 'bench trial', 'voir dire', 'superior court']
  },

  // ===================== NEVADA CIVIL (JUSTICE & DISTRICT) =====================
  {
    id: 'nv-nrs-73-010',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 73.010',
    title: 'Nevada Justice Court Small Claims Limit ($10,000)',
    summary:
      'Nevada Justice Courts hear Small Claims actions where the amount claimed does not exceed $10,000, providing an accessible pro se forum for deposit, escrow, and contract disputes.',
    trapWarning:
      'Demand letter proof is required in Clark/Washoe Justice Courts before filing; claims over $10,000 must be filed in regular Justice Court Civil (up to $15,000) or District Court.',
    monetaryCap: '$10,000 Small Claims',
    deadlineRule: '10-day demand notice prior to filing',
    tags: ['nevada', 'small claims', 'justice court', '73.010']
  },
  {
    id: 'nv-nrs-4-370',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 4.370',
    title: 'Nevada Justice Court Civil Jurisdiction ($15,000)',
    summary:
      'Nevada Justice Courts exercise general civil jurisdiction up to $15,000 (exclusive of interest and costs) and hear summary and formal eviction proceedings; claims over $15,000 belong in District Court.',
    trapWarning:
      'Counterclaims exceeding $15,000 trigger transfer from Justice Court to Nevada Judicial District Court under JCRCP rules.',
    monetaryCap: '$15,000 Justice Court Civil · >$15k District Court',
    deadlineRule: '20 calendar days to answer standard JCRCP summons',
    tags: ['nevada', 'justice court', 'district court', 'civil', '4.370']
  },
  {
    id: 'nv-nrs-40-253',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 40.253 & 40.2516',
    title: 'Nevada 7-Day Pay-or-Quit & Summary Eviction Affidavit',
    summary:
      'For nonpayment of rent, landlords must serve a 7-Day Notice to Pay Rent or Quit (counted in judicial/business days). Lease violations require a 5-Day Notice (NRS 40.2516); nuisance/waste 3-Day (NRS 40.2514).',
    trapWarning:
      'Filing a Tenant Affidavit in Justice Court before the 7th judicial day ends BLOCKS an automatic summary lockout and mandates a judicial hearing. Never miss the judicial-day cutoff!',
    deadlineRule: '7 judicial days (Pay/Quit) · 5 judicial days (Lease Violation)',
    tags: ['nevada', 'summary eviction', '40.253', 'affidavit', '7-day']
  },
  {
    id: 'nv-nrs-118a-242',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 118A.242',
    title: 'Nevada 30-Day Security Deposit Return Mandate',
    summary:
      'Within 30 calendar days after termination of tenancy and delivery of possession, the landlord must return the deposit or provide an itemized written accounting.',
    trapWarning:
      'Failure or bad-faith refusal within 30 days forfeits the landlord’s right to withhold any portion and allows liability for the full deposit plus up to equal statutory damages.',
    monetaryCap: 'Deposit + up to 1x deposit statutory damages',
    deadlineRule: '30 calendar days from surrender of keys',
    tags: ['nevada', 'deposit', '118a.242', '30-day']
  },

  // ===================== NEVADA CRIMINAL (JUSTICE & DISTRICT COURTS · 25-CR-430-3F) =====================
  {
    id: 'nv-nrs-200-485',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 200.485(1)(a), 200.481, 33.018 & Andersen',
    title: 'Misdemeanor Domestic Battery Elements & Jury Protection',
    summary:
      'Requires proof beyond a reasonable doubt of willful and unlawful use of force or violence upon a domestic partner. Under Andersen v. Eighth Judicial Dist. Court (135 Nev. 321), first-offense domestic battery carries constitutional Sixth Amendment jury trial protection in Nevada Justice & Municipal Courts alongside bench settings.',
    trapWarning:
      'A deputy’s Probable Cause sheet is only an arrest threshold—never proof beyond a reasonable doubt. Challenge surname misspellings ("REYEZ" vs. "REYES") and demand strict proof without stipulations.',
    deadlineRule: 'Justice Court Bench Trial or Andersen Jury Demand',
    tags: ['criminal', 'domestic battery', '200.485', '33.018', 'andersen', 'justice court', 'fernley']
  },
  {
    id: 'nv-nrs-174-235-bwc',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'District & Justice Courts',
    code: 'Nev. NRS 174.235, NRS 289.830 & Brady v. Maryland',
    title: 'Withheld Body-Worn Camera (BWC) Footage & Discovery Bar',
    summary:
      'NRS 174.235 and Brady mandate disclosure of all audio/video recordings in State custody. NRS 289.830 governs sheriff body-worn camera recordings. Proceeding to trial when BWC (e.g., 25LY43787) was confirmed to exist yet withheld ("files too large to send via email") violates due process.',
    trapWarning:
      'Move pretrial before the first witness is sworn to exclude any deputy testimony describing scenes captured on unproduced BWC, or compel immediate production with a continuance.',
    deadlineRule: 'Move in limine pretrial prior to first witness sworn',
    tags: ['criminal', 'bwc', 'bodycam', '174.235', '289.830', 'brady', 'fernley']
  },
  {
    id: 'nv-nrs-50-085',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'District & Justice Courts',
    code: 'Nev. NRS 50.085, NRS 50.135, NRS 51.035(2)(a) & Davis v. Alaska',
    title: 'Impeachment by Retaliatory Motive & TPO Violations',
    summary:
      'Under NRS 50.085 and Davis v. Alaska, bias, interest, and retaliatory motive are never collateral. Unsolicited emails confessing retaliation ("I hate that I’ve had to make the moves I have made... You cut me off like I was nothing") and subsequent TPO contact violations disprove fear and expose fabrication.',
    trapWarning:
      'Authenticate native email headers, timestamps, and third-party text screenshots prior to cross-examination under NRS 50.135 so prior inconsistent statements come into evidence cleanly.',
    deadlineRule: 'Mark Defense Exhibits A, B & C prior to cross-examination',
    tags: ['criminal', 'impeachment', '50.085', '50.135', 'retaliation', 'tpo', 'bias']
  },
  {
    id: 'nv-nrs-50-155-52',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'District & Justice Courts',
    code: 'Nev. NRS 50.155, NRS 52.015, NRS 50.275 & Crawford v. Washington',
    title: 'Witness Exclusion, Crawford Hearsay & Photo Foundation',
    summary:
      'NRS 50.155 entitles the defense to exclude non-testifying witnesses from the courtroom/Zoom session. Under Crawford (541 U.S. 36), testimonial statements made after an emergency ends cannot be relayed via deputy hearsay. Unstamped photos lacking EXIF timestamps or medical certification fail NRS 52.015 & NRS 50.275.',
    trapWarning:
      'Invoke NRS 50.155 at the opening gavel and object immediately to unauthenticated photos lacking EXIF metadata or expired Ring links marked "EVIDENCE: None."',
    deadlineRule: 'Invoke NRS 50.155 at start of trial',
    tags: ['criminal', '50.155', '52.015', '50.275', 'crawford', 'exif', 'hearsay', 'foundation']
  },
  {
    id: 'nv-nrs-171-196',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'Justice Court',
    code: 'Nev. NRS 171.196 & NRS 4.370(3)',
    title: 'NV Justice Court Misdemeanors & 15-Day Felony Prelim',
    summary:
      'Nevada Justice Courts hear misdemeanors (up to 6 months jail / $1,000 fine) and conduct preliminary examinations for gross misdemeanors and felonies within 15 days of initial appearance before binding over to District Court.',
    trapWarning:
      'Preserve every objection on the Justice Court record to protect suppression and appellate issues if bound over to District Court.',
    deadlineRule: '15 calendar days for Justice Court Preliminary Hearing',
    tags: ['criminal', 'justice court', 'preliminary hearing', '171.196', 'bind over', 'nevada']
  },
  {
    id: 'nv-nrs-178-556',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'District Court',
    code: 'Nev. NRS 178.556 & NRS 179.085',
    title: 'Nevada 60-Day Speedy Trial & Pretrial Suppression',
    summary:
      'NRS 178.556 mandates dismissal if an unwaived trial exceeds 60 days post-arraignment absent good cause. NRS 179.085 authorizes pretrial motions to suppress unlawfully seized evidence in Nevada District or Justice Courts.',
    trapWarning:
      'Preserve no-time-waiver status on the record and file pretrial suppression motions at least 15 days before trial.',
    deadlineRule: '60 calendar days trial · 15 days pretrial suppression',
    tags: ['criminal', 'speedy trial', '178.556', '179.085', 'district court', 'nevada']
  }
];

export const CAMPAIGNS: Record<CampaignId, CampaignConfig> = {
  CA_CIVIL: {
    id: 'CA_CIVIL',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    courtTier: 'Superior Court',
    trialProceedings: ['Pretrial', 'Bench'],
    caseNumber: '25-UD-04819-CA',
    title: 'Lin v. Apex Harbor Properties',
    subtitle: 'CA Superior Court · Civil & Unlawful Detainer Defense',
    courtName: 'Superior Court of California · Dept. 402 (Civil)',
    disputedAmount: 9450,
    disputedLabel: 'Dispute: $9,450 Deposit & Rent',
    venueTrack: 'Superior Court · Small Claims ($12,500 Cap) / Limited Civil ($35,000)',
    summary:
      'Apex Harbor Properties served a defective midnight notice and withheld $9,450 in deposits while filing an eviction using an obsolete 5-day summons. Gather forensic proof in the alley, audit the vault records, and defeat Opposing Counsel Victor Sterling in Dept. 402.',
    proSeChecklist: [
      'Confirm venue sits under $12,500 Small Claims cap (CCP § 116.220) or $35,000 Limited Civil.',
      'Verify UD-105 Answer deadline under AB 2347 (10 court days, not 5).',
      'Inspect proof of service & postmarks using UV Blacklight Scanner [V].',
      'Challenge short-served MSJ under AB 2049 (81 calendar days minimum notice).',
      'Demand itemized receipts under Civ. Code § 1950.5 (21-day rule).'
    ],
    ...CAMPAIGN_ENCOUNTERS.CA_CIVIL,
    evidence: [
      {
        id: 'ca-ev-notice',
        title: 'Exhibit A: Midnight 5-Day UD Summons',
        level: 1,
        jurisdiction: 'CA',
        practiceArea: 'civil',
        category: 'Notice',
        summary:
          'Eviction summons taped to Unit 4B door at 11:48 PM demanding a response within "5 court days" on an obsolete pre-2025 form.',
        uvSecret:
          'UV INK REVEALS: Clerk stamp altered by hand from "2024" to "2025"; violates AB 2347 mandatory 10-court-day notice language.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-claim-1',
        statuteRef: 'Cal. CCP § 1167 (AB 2347)',
        authenticity: 'Defective',
        position: [-4.8, 1.15, -3.5]
      },
      {
        id: 'ca-ev-ledger',
        title: 'Exhibit B: Shredded Alley Repair Invoice',
        level: 1,
        jurisdiction: 'CA',
        practiceArea: 'civil',
        category: 'Financial',
        summary:
          'Water-damaged invoice for "$4,950 Emergency Repainting" recovered beside the law office dumpster, dated 3 days before move-out.',
        uvSecret:
          'UV INK REVEALS: Vendor Tax ID matches Apex Harbor shell company "Harbor Maintenance DBA" — zero third-party payment cleared.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-claim-3',
        statuteRef: 'Cal. Civ. Code § 1950.5(g)',
        authenticity: 'Tampered',
        position: [5.4, 0.9, -4.8]
      },
      {
        id: 'ca-ev-service',
        title: 'Exhibit C: Uncertified Proof of Service (POS-010)',
        level: 2,
        jurisdiction: 'CA',
        practiceArea: 'civil',
        category: 'Service',
        summary:
          'Process server log claiming personal hand-delivery at 2:15 PM, despite missing badge number and conflicting courthouse sign-in logs.',
        uvSecret:
          'UV INK REVEALS: Process server signature traced in faint blue toner; actual time-clock punch shows server was 40 miles away.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-claim-2',
        statuteRef: 'Cal. CCP § 415.20 / § 1162',
        authenticity: 'Defective',
        position: [-4.5, 1.15, -2.5]
      },
      {
        id: 'ca-ev-msj',
        title: 'Exhibit D: Short-Served MSJ Packet (62 Days)',
        level: 2,
        jurisdiction: 'CA',
        practiceArea: 'civil',
        category: 'Notice',
        summary:
          'Opposing counsel served a Motion for Summary Judgment only 62 calendar days prior to trial, claiming the old 75-day rule still applies with waiver.',
        uvSecret:
          'UV INK REVEALS: Postmark metered 19 days late; violates AB 2049 mandatory 81-calendar-day notice threshold under CCP § 437c.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-claim-4',
        statuteRef: 'Cal. CCP § 437c (AB 2049)',
        authenticity: 'Defective',
        position: [4.6, 1.15, -3.2]
      }
    ],
    npcs: [
      {
        id: 'npc-maya',
        name: 'Maya Lin',
        role: 'Pro Se Tenant & Client',
        level: 1,
        position: [-2.2, 0, -1.8],
        rotationY: 0.4,
        coatColor: 0x3b4d63,
        accentColor: 0xd4a359,
        startNodeId: 'maya-1',
        nodes: {
          'maya-1': {
            id: 'maya-1',
            speaker: 'Maya Lin',
            role: 'Pro Se Tenant',
            text: 'They taped this summons to my door near midnight and kept my $9,450 deposit. Victor Sterling told me I missed a 5-day deadline and owe $4,950 for fake painting. Where do we even start?',
            choices: [
              {
                label: 'Explain AB 2347: You actually have 10 court days to answer.',
                nextNodeId: 'maya-2',
                credibilityDelta: 10
              },
              {
                label: 'Ask about the $9,450 deposit and Small Claims cap.',
                nextNodeId: 'maya-3',
                credibilityDelta: 5
              }
            ]
          },
          'maya-2': {
            id: 'maya-2',
            speaker: 'Maya Lin',
            role: 'Pro Se Tenant',
            text: 'Ten court days under AB 2347? That means the 5-day form on the door is defective! Check the alley bins too—I saw their maintenance supervisor tearing up invoices before I moved out.',
            choices: [
              {
                label: 'I will scan the door notice and alley bins with UV light.',
                nextNodeId: 'maya-end',
                credibilityDelta: 5
              }
            ]
          },
          'maya-3': {
            id: 'maya-3',
            speaker: 'Maya Lin',
            role: 'Pro Se Tenant',
            text: '$9,450 is under California’s $12,500 individual Small Claims limit, and Civ. Code § 1950.5 requires itemized receipts within 21 days. I moved out 26 days ago and got zero valid receipts!',
            choices: [
              {
                label: 'We will gather the invoice and check the Courthouse Vault next.',
                nextNodeId: 'maya-end',
                credibilityDelta: 5
              }
            ]
          },
          'maya-end': {
            id: 'maya-end',
            speaker: 'Maya Lin',
            role: 'Pro Se Tenant',
            text: 'Meet me inside the County Courthouse Records Vault once you collect the alley exhibits. Evelyn at the clerk window knows Sterling’s tricks.',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-evelyn',
        name: 'Evelyn Torres',
        role: 'Senior Courthouse Filing Clerk',
        level: 2,
        position: [0, 0, -5.2],
        rotationY: 0,
        coatColor: 0x263240,
        accentColor: 0x94a3b8,
        startNodeId: 'ev-1',
        nodes: {
          'ev-1': {
            id: 'ev-1',
            speaker: 'Evelyn Torres',
            role: 'Courthouse Filing Clerk',
            text: 'Keep your voice down in the vault. Sterling tried to slip a 62-day Summary Judgment motion onto the Dept. 402 calendar and an uncertified Proof of Service into the jacket.',
            choices: [
              {
                label: 'Cite AB 2049: Summary Judgment requires 81 calendar days notice.',
                nextNodeId: 'ev-2',
                credibilityDelta: 10
              },
              {
                label: 'Request access to the POS-010 Proof of Service drawer.',
                nextNodeId: 'ev-3',
                credibilityDelta: 5
              }
            ]
          },
          'ev-2': {
            id: 'ev-2',
            speaker: 'Evelyn Torres',
            role: 'Courthouse Filing Clerk',
            text: 'Spot on. Under CCP § 437c as amended by AB 2049, 81 calendar days is mandatory—plus opposition is 20 days out. Grab both packets on the archive tables and inspect them with your UV scanner.',
            choices: [
              {
                label: 'Thank you. Heading to Dept. 402 once I inspect the files.',
                nextNodeId: 'ev-end'
              }
            ]
          },
          'ev-3': {
            id: 'ev-3',
            speaker: 'Evelyn Torres',
            role: 'Courthouse Filing Clerk',
            text: 'It is sitting on the left archive table. Look closely at the server badge line under UV light—something does not add up.',
            choices: [
              {
                label: 'Will inspect both vault exhibits right away.',
                nextNodeId: 'ev-end'
              }
            ]
          },
          'ev-end': {
            id: 'ev-end',
            speaker: 'Evelyn Torres',
            role: 'Courthouse Filing Clerk',
            text: 'Judge Vance is waiting in Department 402. Make sure every exhibit is scanned before trial.',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-sterling',
        name: 'Victor Sterling, Esq.',
        role: 'Opposing Counsel',
        level: 2,
        position: [3.2, 0, -1.5],
        rotationY: -0.7,
        coatColor: 0x1c1c22,
        accentColor: 0x991b1b,
        startNodeId: 'st-1',
        nodes: {
          'st-1': {
            id: 'st-1',
            speaker: 'Victor Sterling, Esq.',
            role: 'Opposing Counsel',
            text: 'A self-represented litigant wandering the records vault? Charming. Our 5-day notice expired, our Summary Judgment motion is set, and my client keeps every cent of that deposit.',
            choices: [
              {
                label: 'Your 5-day form violates AB 2347 (10 court days) and your MSJ is short-served.',
                nextNodeId: 'st-2',
                credibilityDelta: 10
              },
              {
                label: 'See you in Department 402, Counselor.',
                nextNodeId: 'st-end'
              }
            ]
          },
          'st-2': {
            id: 'st-2',
            speaker: 'Victor Sterling, Esq.',
            role: 'Opposing Counsel',
            text: 'Hmph. Quoting statutory amendments won’t save you when I take the podium in Dept. 402. Bring whatever scraps you found in the alley.',
            choices: [],
            isTerminal: true
          },
          'st-end': {
            id: 'st-end',
            speaker: 'Victor Sterling, Esq.',
            role: 'Opposing Counsel',
            text: 'Don’t trip over the rules of evidence on your way to the podium.',
            choices: [],
            isTerminal: true
          }
        }
      }
    ],
    trialPhases: [
      {
        id: 'ca-t1',
        phaseNumber: 1,
        trialStage: 'Pretrial',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Your Honor, Tenant Maya Lin failed to file a UD-105 Answer within 5 court days of our midnight posting. Default judgment should enter immediately!',
        claimId: 'ca-claim-1',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Statutory Bar',
        correctEvidenceId: 'ca-ev-notice',
        statuteCitation: 'Cal. CCP § 1167 (AB 2347)',
        sustainedResponse:
          'SUSTAINED. Under AB 2347, defendants have 10 court days—not 5—to respond to an Unlawful Detainer summons. Exhibit A confirms a defective pre-2025 form.',
        overruledResponse:
          'Judge Vance frowns: Check the Unlawful Detainer answer period amended by AB 2347 and present the tampered door notice!',
        hint: 'Look at the statutory deadline under AB 2347 and present Exhibit A.'
      },
      {
        id: 'ca-t2',
        phaseNumber: 2,
        trialStage: 'Pretrial',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Our process server testified in a signed slip that he personally handed the summons to Ms. Lin at 2:15 PM—no further foundation is needed.',
        claimId: 'ca-claim-2',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Improper Service',
        correctEvidenceId: 'ca-ev-service',
        statuteCitation: 'Cal. CCP § 415.20 / § 1162',
        sustainedResponse:
          'SUSTAINED. Exhibit C lacks a registered server badge number and UV inspection reveals a falsified time log. Personal service is quashed.',
        overruledResponse:
          'Overruled—you must challenge the defective service directly with the uncertified POS-010 log.',
        hint: 'Challenge service defects with Exhibit C (POS-010).'
      },
      {
        id: 'ca-t3',
        phaseNumber: 3,
        trialStage: 'Bench',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Regardless, my client’s property manager claims a painter verbally quoted $4,950 for repairs, justifying our refusal to refund the $9,450 deposit after 26 days.',
        claimId: 'ca-claim-3',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Hearsay',
        correctEvidenceId: 'ca-ev-ledger',
        statuteCitation: 'Cal. Evid. Code § 1200 & Civ. Code § 1950.5',
        sustainedResponse:
          'SUSTAINED. An out-of-court oral quote is inadmissible hearsay, and Exhibit B exposes a sham shell invoice past the strict 21-day Civ. Code § 1950.5 deadline!',
        overruledResponse:
          'Careful—an unverified third-party statement offered for its truth is Hearsay, and Exhibit B proves the invoice is a sham.',
        hint: 'Object on Hearsay and impeach with Exhibit B (Shredded Repair Invoice).'
      },
      {
        id: 'ca-t4',
        phaseNumber: 4,
        trialStage: 'Bench',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Then I move for Summary Judgment today! We served notice 62 days ago, which is plenty of time for a pro se party.',
        claimId: 'ca-claim-4',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Foundation',
        correctEvidenceId: 'ca-ev-msj',
        statuteCitation: 'Cal. CCP § 437c (AB 2049)',
        sustainedResponse:
          'SUSTAINED. Under AB 2049, CCP § 437c mandates at least 81 calendar days notice before an MSJ hearing. Motion denied; judgment for Defendant & restitution of deposit!',
        overruledResponse:
          'Remember AB 2049 requires 81 calendar days notice under CCP § 437c—present Exhibit D!',
        hint: 'Cite AB 2049’s 81-day notice requirement with Exhibit D.'
      }
    ]
  },

  CA_CRIMINAL: {
    id: 'CA_CRIMINAL',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    courtTier: 'Superior Court',
    trialProceedings: ['Pretrial', 'Bench', 'Jury'],
    caseNumber: 'F2600922 (DA 260610230)',
    title: 'People v. Mateo Cruz',
    subtitle: 'Santa Clara Superior Ct (South County) · § 1538.5, Trombetta & 12-Juror Trial',
    courtName: 'Superior Court of California, County of Santa Clara · South County Courthouse',
    disputedAmount: 0,
    disputedLabel: 'Charges: HS § 11370.1 · PC §§ 33600, 23920, 25850 · FG § 5652',
    venueTrack: 'CA Superior Court · Pretrial § 1538.5 Suppression · Bench Rulings · 12-Person Jury',
    summary:
      'Honorably discharged Army veteran Mateo Cruz recovered an abandoned Hi-Point C9 9mm, taped two-pipe zip gun, and locked book safe along a summer-dried Gilroy Open Space creek bed intending morning surrender. Exposing Deputy Holloway’s "conversational consent" claim against Deputy Thorne’s pat-search report, an unlogged returned book safe (shaver, Chinese yen, old lottery ticket), and off-book landline serial queries drives pretrial suppression, Brady exclusion, and jury acquittal.',
    proSeChecklist: [
      'Move to suppress under PC § 1538.5: contrast Deputy Holloway ("no commands, conversational tone") with Deputy Thorne (weapons pat-search, cooler order, 4 deputies, post-handcuff consent).',
      'Serve PC § 1054.1 / § 1054.5(b) discovery demand for all 4 deputies’ unedited BWC, CAD audio, Evidence.com (S261580081), & transfer-station landline logs.',
      'Preserve Trombetta / Youngblood sanction over the opened book safe returned unlogged with shaver, Chinese yen, & lottery ticket inside.',
      'Assert People v. Morales innocent/temporary found-property control and challenge FG § 5652(a) on a dried-up summer creek bed.',
      'Flag Complaint F2600922 pleading defect (Count 4 PC § 25850(a) mislabeled Felony on p. 3) & corroborate stability with SSVF housing records before the 12-person jury.'
    ],
    ...CAMPAIGN_ENCOUNTERS.CA_CRIMINAL,
    evidence: [
      {
        id: 'ca-cr-contradiction',
        title: 'Exhibit A: Contradictory Deputy Reports (26-158-0081)',
        level: 1,
        jurisdiction: 'CA',
        practiceArea: 'criminal',
        category: 'Forensic',
        summary:
          'Deputy Grant Holloway (#412) claims a casual "conversational tone" 5 yards away with voluntary consent ("sure"/"ok") on June 7 after clearing June 6 trespass (SO Event #26-157-0122G) as "no report."',
        uvSecret:
          'UV INK REVEALS: Deputy Marcus Thorne (#431) directly contradicts Holloway—admitting an active weapons pat-search, ordering phone/notebook/pen onto the cooler, 4 deputies surrounding Cruz, and Deputy Vega asking consent AFTER handcuffing (PC § 1538.5 bar).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-cr-claim-1',
        statuteRef: 'Cal. Penal Code § 1538.5 & U.S. Const. Amend. IV',
        authenticity: 'Tampered',
        position: [-4.8, 1.15, -3.5]
      },
      {
        id: 'ca-cr-waterway',
        title: 'Exhibit B: Waterway Discovery & Dried-Creek Log',
        level: 1,
        jurisdiction: 'CA',
        practiceArea: 'criminal',
        category: 'Forensic',
        summary:
          'June 6 ~7:00 PM field notes documenting net, 3 hunting arrows, Hi-Point C9 (safety-cleared chamber -> loose 9mm round in pocket), zip gun w/ .243 round, & locked book safe recovered by the embankment.',
        uvSecret:
          'UV INK REVEALS: Report p. 16 admits the creek bed "was dried up due to the summer conditions" (negating FG § 5652(a) state waters), while the June 6->7 timeline proves temporary found-property control for safe surrender (People v. Morales).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-cr-claim-3',
        statuteRef: 'People v. Morales (25 Cal.4th 34) & FG § 5652(a)',
        authenticity: 'Verified',
        position: [5.4, 0.9, -4.8]
      },
      {
        id: 'ca-cr-booksafe',
        title: 'Exhibit C: Unlogged Book Safe & Transfer Landline Declaration',
        level: 2,
        jurisdiction: 'CA',
        practiceArea: 'criminal',
        category: 'Service',
        summary:
          'Sworn Declaration under penalty of perjury detailing deputies prying open the locked book safe, seizing tin/powder/pipes to Locker #10, and handing the safe container back unlogged.',
        uvSecret:
          'UV INK REVEALS: Returned book safe still held a shaver, old Chinese yen, and old lottery ticket—destroying fingerprint/DNA preservation (Trombetta/Youngblood)—plus officers ran electronics serials on a transfer-station landline with ZERO property receipt or CAD log!',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-cr-claim-2',
        statuteRef: 'California v. Trombetta & Cal. Penal Code § 1054.1',
        authenticity: 'Defective',
        position: [-4.5, 1.15, -2.5]
      },
      {
        id: 'ca-cr-discovery-ssvf',
        title: 'Exhibit D: PC § 1054.1 Demand, Complaint Audit & SSVF Record',
        level: 2,
        jurisdiction: 'CA',
        practiceArea: 'criminal',
        category: 'Notice',
        summary:
          'Formal discovery demand for Evidence.com (S261580081) & BWC audio, Felony Complaint F2600922 (signed by Sgt. Arthur Shaw #702), and July 22 SSVF veteran housing stabilization letter from Elena Morales.',
        uvSecret:
          'UV INK REVEALS: Complaint p. 3 erroneously pleads Count 4 (PC § 25850(a)) as a "Felony" despite misdemeanor classification, zero fingerprints/DNA tie Cruz to the locked safe, and SSVF stabilization proves credible good-faith intent before the 12-person jury.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'ca-cr-claim-4',
        statuteRef: 'Cal. Penal Code §§ 1054.1, 25850(a) & Cal. Const. art. I, § 16',
        authenticity: 'Defective',
        position: [4.6, 1.15, -3.2]
      }
    ],
    npcs: [
      {
        id: 'npc-mateo',
        name: 'Mateo Cruz',
        role: 'U.S. Army Veteran & Pro Per Defendant',
        level: 1,
        position: [-2.2, 0, -1.8],
        rotationY: 0.4,
        coatColor: 0x374151,
        accentColor: 0xf59e0b,
        startNodeId: 'mateo-1',
        nodes: {
          'mateo-1': {
            id: 'mateo-1',
            speaker: 'Mateo Cruz',
            role: 'Pro Per Defendant',
            text: 'Deputies cleared my Open Space camp at 4 PM on June 6 and told me to pack out by 8 AM. Around 7 PM I pulled a net, arrows, an un-serialized Hi-Point 9mm, a pipe zip gun, and a locked book safe from the dry creek embankment. I cleared the chamber for safety to turn everything in—and got booked at Main Jail instead!',
            choices: [
              {
                label: 'Use Deputy Thorne’s pat-search report to shatter Holloway’s consent story under PC § 1538.5.',
                nextNodeId: 'mateo-2',
                credibilityDelta: 10
              },
              {
                label: 'Assert People v. Morales found-property intent & audit the dried creek under FG § 5652(a).',
                nextNodeId: 'mateo-3',
                credibilityDelta: 10
              }
            ]
          },
          'mateo-2': {
            id: 'mateo-2',
            speaker: 'Mateo Cruz',
            role: 'Pro Per Defendant',
            text: 'Yes! Deputy Holloway swore it was a casual chat 5 yards back with "no commands," yet Thorne wrote he ordered me onto a weapons pat-search, told me to put my phone and pen on the cooler, and had 4 deputies surrounding me before handcuffs went on!',
            choices: [
              {
                label: 'Scan the contradictory reports and waterway discovery notes in the alley now.',
                nextNodeId: 'mateo-end'
              }
            ]
          },
          'mateo-3': {
            id: 'mateo-3',
            speaker: 'Mateo Cruz',
            role: 'Pro Per Defendant',
            text: 'Their own report on page 16 admits the creek bed was dried up from summer conditions, and the deputies handed my opened book safe right back to me unlogged—with my shaver, Chinese yen, and an old lottery ticket still inside!',
            choices: [
              {
                label: 'That breaks chain of custody under Trombetta. Let’s gather all exhibits for South County Courthouse.',
                nextNodeId: 'mateo-end'
              }
            ]
          },
          'mateo-end': {
            id: 'mateo-end',
            speaker: 'Mateo Cruz',
            role: 'Pro Per Defendant',
            text: 'Evelyn in the Courthouse Vault has my signed Declaration on the returned book safe and transfer-station landline query, plus my SSVF letter from Elena Morales and Complaint F2600922.',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-evelyn-cacr',
        name: 'Evelyn Torres',
        role: 'South County Superior Court Clerk',
        level: 2,
        position: [0, 0, -5.2],
        rotationY: 0,
        coatColor: 0x263240,
        accentColor: 0x94a3b8,
        startNodeId: 'evc-1',
        nodes: {
          'evc-1': {
            id: 'evc-1',
            speaker: 'Evelyn Torres',
            role: 'South County Superior Court Clerk',
            text: 'Case F2600922 is set in South County Courthouse for pretrial § 1538.5 motions, Trombetta chain-of-custody rulings, and a 12-person jury trial. Check the vault archive tables closely.',
            choices: [
              {
                label: 'Inspect the unlogged book safe declaration and Complaint F2600922 defects.',
                nextNodeId: 'evc-2',
                credibilityDelta: 10
              }
            ]
          },
          'evc-2': {
            id: 'evc-2',
            speaker: 'Evelyn Torres',
            role: 'South County Superior Court Clerk',
            text: 'Sgt. Shaw’s Complaint mislabels Count 4 (PC § 25850(a)) as a Felony on page 3, and there is zero dispatch log for the transfer-station landline electronics check. Scan both Vault packets with UV light!',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-sterling-cacr',
        name: 'Deputy DA Victor Sterling',
        role: 'Santa Clara County Prosecutor',
        level: 2,
        position: [3.2, 0, -1.5],
        rotationY: -0.7,
        coatColor: 0x1c1c22,
        accentColor: 0x991b1b,
        startNodeId: 'stc-1',
        nodes: {
          'stc-1': {
            id: 'stc-1',
            speaker: 'Deputy DA Victor Sterling',
            role: 'Santa Clara County Prosecutor',
            text: 'Five counts—HS § 11370.1(a), a PC § 33600 zip gun, defaced serial PC § 23920, loaded carry, and FG § 5652 creek trash. Deputy Holloway says you gave voluntary consent on that trailhead!',
            choices: [
              {
                label: 'Deputy Thorne’s report admits a pat-search, cooler order, and 4-deputy encirclement.',
                nextNodeId: 'stc-2',
                credibilityDelta: 10
              }
            ]
          },
          'stc-2': {
            id: 'stc-2',
            speaker: 'Deputy DA Victor Sterling',
            role: 'Santa Clara County Prosecutor',
            text: 'Save your PC § 1538.5 arguments and found-property excuses for Judge Vance and the 12 jurors in Dept. 402.',
            choices: [],
            isTerminal: true
          }
        }
      }
    ],
    trialPhases: [
      {
        id: 'ca-cr-t1',
        phaseNumber: 1,
        trialStage: 'Pretrial',
        speaker: 'Deputy DA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Pretrial § 1538.5 Motion: Deputy Holloway kept a relaxed "conversational tone" 5 yards away with zero commands, so Mr. Cruz’s consent to search his laptop bag and tan backpack was wholly voluntary!',
        claimId: 'ca-cr-claim-1',
        timeLimitSec: 30,
        availableObjections: CA_CRIMINAL_OBJECTIONS,
        correctObjection: 'Illegal Search (4th Am.)',
        correctEvidenceId: 'ca-cr-contradiction',
        statuteCitation: 'Cal. Penal Code § 1538.5 & Fourth Amendment',
        sustainedResponse:
          'SUSTAINED. Exhibit A proves Deputy Thorne initiated an active weapons pat-search, ordered Cruz’s gear onto the cooler amid four surrounding deputies, and Deputy Vega sought consent post-handcuffs. Search fruits suppressed under PC § 1538.5!',
        overruledResponse:
          'Overruled—challenge the fabricated "voluntary consent" under Illegal Search (4th Am.) and present Exhibit A showing Holloway vs. Thorne contradictions!',
        hint: 'Raise Illegal Search (4th Am.) and present Exhibit A (Contradictory Deputy Reports).'
      },
      {
        id: 'ca-cr-t2',
        phaseNumber: 2,
        trialStage: 'Pretrial',
        speaker: 'Deputy DA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Pretrial Discovery & Chain Motion: Returning the pried-open book safe unlogged—and running serial numbers off-record on a transfer-station landline without producing BWC—does not undermine our chain of custody!',
        claimId: 'ca-cr-claim-2',
        timeLimitSec: 30,
        availableObjections: CA_CRIMINAL_OBJECTIONS,
        correctObjection: 'Brady / Chain of Custody',
        correctEvidenceId: 'ca-cr-booksafe',
        statuteCitation: 'Trombetta / Youngblood & Cal. Penal Code § 1054.1',
        sustainedResponse:
          'SUSTAINED. Returning the book safe unlogged with a shaver, Chinese yen, and lottery ticket destroyed defense forensic testing, while the off-book landline check breaches PC § 1054.1 Brady duties. Sanctions & exclusion ordered!',
        overruledResponse:
          'Cite Brady / Chain of Custody and present Exhibit C (Unlogged Book Safe & Transfer Landline Declaration)!',
        hint: 'Select Brady / Chain of Custody with Exhibit C (Book Safe Declaration).'
      },
      {
        id: 'ca-cr-t3',
        phaseNumber: 3,
        trialStage: 'Bench',
        speaker: 'Deputy DA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Bench Evidentiary & Statutory Ruling: Deputy Vega’s post-handcuff quote about the 9mm proves guilt, and the 40-gallon trash bag pulled from the creek proves illegal refuse deposit into state waters under FG § 5652(a)!',
        claimId: 'ca-cr-claim-3',
        timeLimitSec: 30,
        availableObjections: CA_CRIMINAL_OBJECTIONS,
        correctObjection: 'Confrontation / Miranda',
        correctEvidenceId: 'ca-cr-waterway',
        statuteCitation: 'Miranda v. Arizona · FG § 5652(a) · People v. Morales',
        sustainedResponse:
          'SUSTAINED. Exhibit B confirms custodial questioning occurred immediately upon handcuffing without waiver AND Report p. 16 admits the creek was dried up due to summer conditions—defeating FG § 5652(a)!',
        overruledResponse:
          'Object under Confrontation / Miranda and present Exhibit B (Waterway Discovery & Dried-Creek Log)!',
        hint: 'Select Confrontation / Miranda and present Exhibit B (Waterway Discovery Log).'
      },
      {
        id: 'ca-cr-t4',
        phaseNumber: 4,
        trialStage: 'Jury',
        speaker: 'Deputy DA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Before the 12-Person Jury: Ladies and gentlemen, Mr. Cruz knowingly possessed the locked safe’s contraband, altered serial gun, and felony-level Count 4 loaded firearm with criminal intent!',
        claimId: 'ca-cr-claim-4',
        timeLimitSec: 30,
        availableObjections: CA_CRIMINAL_OBJECTIONS,
        correctObjection: 'Lack of Knowledge',
        correctEvidenceId: 'ca-cr-discovery-ssvf',
        statuteCitation: 'People v. Morales (25 Cal.4th 34) · PC § 25850(a) · Cal. Const. art. I, § 16',
        sustainedResponse:
          'SUSTAINED. Exhibit D exposes the defective Felony Count 4 pleading, zero DNA/fingerprint links to the locked safe, and SSVF Army veteran verification supporting temporary found-property surrender. All 12 jurors return NOT GUILTY!',
        overruledResponse:
          'Challenge criminal intent and knowledge under Lack of Knowledge and present Exhibit D (PC § 1054.1, Complaint Audit & SSVF Record)!',
        hint: 'Raise Lack of Knowledge and present Exhibit D (Complaint Audit & SSVF Record).'
      }
    ],
    suppressionChallenge: {
      statuteCode: 'Cal. Penal Code § 1538.5',
      title: 'Pretrial Motion to Suppress: Trailhead Consent, Terry Scope & Wong Sun',
      filingDeadlineRule: 'Notice served >= 10 court days before Superior Court § 1538.5 suppression hearing',
      burdenSummary:
        'A warrantless search or seizure is presumptively unreasonable under the Fourth Amendment. Once the defense challenges a warrantless search under PC § 1538.5, the People bear the burden of proving voluntary consent or a valid exception.',
      taintedItems: [
        'Hi-Point C9 9mm recovered from outer zippered compartment of grey laptop bag',
        'Two-pipe makeshift device ("zip gun") & .243 round from tan backpack',
        'Opened book safe contents seized without inventory receipt (Coors tin, powder, glass pipes)',
        'Unrecorded transfer-station landline electronics serial queries & post-handcuff custodial quote'
      ],
      steps: [
        {
          id: 'ca-sup-1',
          stepNumber: 1,
          doctrineTitle: 'Show of Authority vs. Voluntary Consent (Bumper v. North Carolina)',
          issuePrompt:
            'Before trial begins, evaluate whether Deputy Holloway’s claim of casual consent survives Fourth Amendment scrutiny against Deputy Thorne’s supplemental report.',
          policeClaim:
            'Deputy Grant Holloway (#412) claims he maintained a "conversational tone" 5 yards away with "no commands given" and that Mateo Cruz replied "sure"/"ok" to a bag search.',
          defenseCounter:
            'Deputy Marcus Thorne (#431) admits he informed Cruz he was conducting a weapons pat-search, ordered Cruz to place his phone, notebook, and pen on the cooler, and had 4 armed deputies surrounding him before Deputy Vega sought consent post-handcuffs.',
          statuteCitation: 'Cal. Penal Code § 1538.5 · Bumper v. North Carolina, 391 U.S. 543',
          choices: [
            {
              id: 'ca-sup-1a',
              label: 'Invalid Consent — Four-deputy encirclement, pat-search notice, and compliance orders constitute submission to authority, not voluntary consent.',
              isCorrect: true,
              explanation:
                'Correct. Under Bumper v. North Carolina and Schneckloth v. Bustamonte, the prosecution cannot prove free and voluntary consent when a citizen is surrounded by four officers under weapons-frisk orders.'
            },
            {
              id: 'ca-sup-1b',
              label: 'Valid Consent — Accepting a courtesy ride to Coyote Reservoir automatically waives Fourth Amendment privacy in closed luggage.',
              isCorrect: false,
              explanation:
                'Incorrect. Agreeing to a ride or clearing a trespass warning never strips Fourth Amendment protection from zipped backpacks or locked safes.'
            },
            {
              id: 'ca-sup-1c',
              label: 'Harmless Variance — Courts credit a primary deputy’s claim of "conversational tone" even when a fellow deputy documents an active pat-search.',
              isCorrect: false,
              explanation:
                'Incorrect. Contradictory patrol accounts undermine the prosecution’s burden to prove voluntary, uncoerced consent by a preponderance of the evidence.'
            }
          ]
        },
        {
          id: 'ca-sup-2',
          stepNumber: 2,
          doctrineTitle: 'Protective Frisk Limits & Closed Containers (Terry v. Ohio)',
          issuePrompt:
            'Assuming deputies could justify a protective pat-down based on knives mentioned the prior day, could they unzip closed backpacks and pry a locked book safe without a warrant?',
          policeClaim:
            'Deputies state officer safety justified moving from Cruz’s person into the zippered grey laptop bag, the tan backpack, and prying open the locked book safe.',
          defenseCounter:
            'Cruz complied with the 8:00 AM move-out order, had already dropped a loose 9mm round only after being ordered to empty items onto the cooler, and posed no ongoing threat inside locked or closed containers.',
          statuteCitation: 'Terry v. Ohio, 392 U.S. 1 · Minnesota v. Dickerson, 508 U.S. 366',
          choices: [
            {
              id: 'ca-sup-2a',
              label: 'Container Exception Applies — Any closed book safe at a public trailhead may be forced open without a warrant during a courtesy check.',
              isCorrect: false,
              explanation:
                'Incorrect. Locked containers and zipped luggage retain high privacy expectations; absent exigent danger or probable cause for an arrest/inventory, a warrant is required.'
            },
            {
              id: 'ca-sup-2b',
              label: 'Exceeded Terry Scope — A weapons frisk is strictly confined to outer clothing; unzipping closed bags and forcing a locked book safe requires probable cause or a warrant.',
              isCorrect: true,
              explanation:
                'Correct. Under Terry and Dickerson, protective searches cannot morph into general exploratory rummaging through zipped compartments or locked containers once secured away from the detainee.'
            },
            {
              id: 'ca-sup-2c',
              label: 'Plain Feel Doctrine — Touching an exterior backpack fabric automatically authorizes cutting open an interior combination safe.',
              isCorrect: false,
              explanation:
                'Incorrect. Plain feel permits seizure only if an object’s incriminating character is immediately apparent by outer touch—never authorizing forced entry into a separate locked safe.'
            }
          ]
        },
        {
          id: 'ca-sup-3',
          stepNumber: 3,
          doctrineTitle: 'Fruit of the Poisonous Tree & Post-Handcuff Statements (Wong Sun)',
          issuePrompt:
            'After handcuffing Cruz on the trailhead, Deputy Vega administered Miranda warnings, noted Cruz’s firearm explanation, and solicited post-handcuff consent while officers later ran electronics serials off-log. What must be suppressed?',
          policeClaim:
            'The People argue Miranda warnings after handcuffing cured any prior detention defect and rendered all bags, the book safe contents, and post-handcuff remarks admissible.',
          defenseCounter:
            'Every physical item and statement flowed unbroken within minutes from the unlawful encirclement, forced cooler production, and warrantless bag entries, with zero intervening attenuation.',
          statuteCitation: 'Wong Sun v. United States, 371 U.S. 471 · Cal. Penal Code § 1538.5(a)',
          choices: [
            {
              id: 'ca-sup-3a',
              label: 'Suppress Only the Loose Round — Physical items logged later at South County Substation are purged automatically by booking.',
              isCorrect: false,
              explanation:
                'Incorrect. Later substation logging does not retroactively validate an unconstitutional field search or unlogged container return.'
            },
            {
              id: 'ca-sup-3b',
              label: 'Purged by Miranda — Reciting Miranda warnings immediately upon handcuffing erases an unconstitutional Fourth Amendment search seconds earlier.',
              isCorrect: false,
              explanation:
                'Incorrect. Under Brown v. Illinois, Miranda warnings alone do not automatically break the causal chain after an unlawful Fourth Amendment seizure.'
            },
            {
              id: 'ca-sup-3c',
              label: 'Full Suppression Under Wong Sun — All bag/safe items, off-log serial queries, and unattenuated post-handcuff statements are suppressed as tainted fruits.',
              isCorrect: true,
              explanation:
                'Correct. Without temporal break or intervening independent source, every derivative firearm, zip gun, safe item, and custodial remark fails under Wong Sun and PC § 1538.5.'
            }
          ]
        }
      ]
    }
  },

  NV_CIVIL: {
    id: 'NV_CIVIL',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    courtTier: 'Justice Court',
    trialProceedings: ['Pretrial', 'Bench'],
    caseNumber: '25-JC-09114-NV',
    title: 'Vargas v. Mojave Crest Holdings',
    subtitle: 'NV Justice Court · Civil Small Claims & Summary Eviction',
    courtName: 'Las Vegas Justice Court · Dept. 402 (Civil)',
    disputedAmount: 8900,
    disputedLabel: 'Dispute: $8,900 Escrow & Deposit',
    venueTrack: 'Justice Court · Small Claims ($10,000 · NRS 73.010) / Civil ($15,000 · NRS 4.370)',
    summary:
      'Mojave Crest Holdings served an invalid weekend-counted 7-Day Pay-or-Quit notice and froze $8,900 in condo escrow & security deposits beyond the 30-day statutory limit. Uncover the forged delivery sheet, verify Justice Court filing logs, and prevail in Dept. 402.',
    proSeChecklist: [
      'Confirm $8,900 dispute sits within Nevada $10,000 Small Claims cap (NRS 73.010) / $15,000 Civil cap (NRS 4.370).',
      'Count judicial days strictly for NRS 40.253 7-Day Notice to Pay Rent or Quit.',
      'File Tenant Affidavit before the 7th judicial day ends to block automatic summary lockout.',
      'Inspect delivery receipts & escrow ledger with UV Scanner [V].',
      'Enforce NRS 118A.242 (30-day deposit accounting mandate).'
    ],
    ...CAMPAIGN_ENCOUNTERS.NV_CIVIL,
    evidence: [
      {
        id: 'nv-ev-notice',
        title: 'Exhibit A: Backdated 7-Day Pay-or-Quit Notice',
        level: 1,
        jurisdiction: 'NV',
        practiceArea: 'civil',
        category: 'Notice',
        summary:
          'Summary eviction notice posted Friday evening claiming expiration on the following Friday, illegally counting weekend/holiday non-judicial days.',
        uvSecret:
          'UV INK REVEALS: Constable stamp missing; handwritten date pushed back 3 days to disguise premature lockout filing under NRS 40.253.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-claim-1',
        statuteRef: 'Nev. NRS 40.253 (7 Judicial Days)',
        authenticity: 'Defective',
        position: [-4.8, 1.15, -3.5]
      },
      {
        id: 'nv-ev-escrow',
        title: 'Exhibit B: Concealed Escrow Hold Ledger',
        level: 1,
        jurisdiction: 'NV',
        practiceArea: 'civil',
        category: 'Financial',
        summary:
          'Escrow disbursement printout showing $8,900 transferred to Mojave Crest operating cash 38 days after keys were surrendered.',
        uvSecret:
          'UV INK REVEALS: Accounting memo reads "Hold past 30-day NRS 118A.242 limit—tenant likely won’t file Justice Court claim."',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-claim-3',
        statuteRef: 'Nev. NRS 118A.242 (30-Day Rule)',
        authenticity: 'Tampered',
        position: [5.4, 0.9, -4.8]
      },
      {
        id: 'nv-ev-affidavit',
        title: 'Exhibit C: Stamped Tenant Affidavit Receipt',
        level: 2,
        jurisdiction: 'NV',
        practiceArea: 'civil',
        category: 'Service',
        summary:
          'Clerk-stamped Tenant Answer/Affidavit filed on Judicial Day 5 contesting alleged arrears, mysteriously detached from the Justice Court packet.',
        uvSecret:
          'UV INK REVEALS: Timestamp 10:14 AM Judicial Day 5—proving summary lockout was legally barred pending hearing!',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-claim-2',
        statuteRef: 'Nev. NRS 40.253(3) Affidavit Bar',
        authenticity: 'Verified',
        position: [-4.5, 1.15, -2.5]
      },
      {
        id: 'nv-ev-demand',
        title: 'Exhibit D: Certified 10-Day Demand & Fee Cap Audit',
        level: 2,
        jurisdiction: 'NV',
        practiceArea: 'civil',
        category: 'Financial',
        summary:
          'Verified certified-mail demand for $8,900 under NRS 73.010 ($10,000 Small Claims cap), disproving Mojave Crest’s claim that District Court is required.',
        uvSecret:
          'UV INK REVEALS: Signed return receipt from Mojave Crest statutory agent dated 14 days before Justice Court filing.',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-claim-4',
        statuteRef: 'Nev. NRS 73.010 / NRS 4.370',
        authenticity: 'Verified',
        position: [4.6, 1.15, -3.2]
      }
    ],
    npcs: [
      {
        id: 'npc-sal',
        name: 'Elena Vargas',
        role: 'Pro Se Resident & Buyer',
        level: 1,
        position: [-2.2, 0, -1.8],
        rotationY: 0.4,
        coatColor: 0x4b3b52,
        accentColor: 0xd4a359,
        startNodeId: 'sal-1',
        nodes: {
          'sal-1': {
            id: 'sal-1',
            speaker: 'Elena Vargas',
            role: 'Pro Se Litigant',
            text: 'Mojave Crest slapped a 7-Day Pay-or-Quit notice on my condo Friday night and refused to return my $8,900 deposit & escrow after 38 days. Sterling claims I have to hire a lawyer in District Court!',
            choices: [
              {
                label: 'Verify NRS 73.010: $8,900 fits inside Nevada’s $10,000 Small Claims cap.',
                nextNodeId: 'sal-2',
                credibilityDelta: 10
              },
              {
                label: 'Explain NRS 40.253 judicial-day counting and the 30-day deposit rule.',
                nextNodeId: 'sal-3',
                credibilityDelta: 10
              }
            ]
          },
          'sal-2': {
            id: 'sal-2',
            speaker: 'Elena Vargas',
            role: 'Pro Se Litigant',
            text: 'Right! Under NRS 73.010 Justice Court Small Claims goes up to $10,000 (and Justice Court Civil up to $15,000 under NRS 4.370). Check the alley table and bin for the backdated notice and escrow sheet!',
            choices: [
              {
                label: 'Scanning both alley exhibits with UV light now.',
                nextNodeId: 'sal-end'
              }
            ]
          },
          'sal-3': {
            id: 'sal-3',
            speaker: 'Elena Vargas',
            role: 'Pro Se Litigant',
            text: 'Yes—7-Day Pay-or-Quit notices exclude weekends and court holidays, and NRS 118A.242 gives landlords only 30 calendar days to account for deposits. My stamped Tenant Affidavit is inside the Courthouse Vault!',
            choices: [
              {
                label: 'Let’s recover the alley evidence and meet at the Courthouse Vault.',
                nextNodeId: 'sal-end'
              }
            ]
          },
          'sal-end': {
            id: 'sal-end',
            speaker: 'Elena Vargas',
            role: 'Pro Se Litigant',
            text: 'Use your UV Scanner [V] on every document—Mojave Crest hides internal notes in faint toner.',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-evelyn-nv',
        name: 'Evelyn Torres',
        role: 'Justice Court Filing Clerk',
        level: 2,
        position: [0, 0, -5.2],
        rotationY: 0,
        coatColor: 0x263240,
        accentColor: 0x94a3b8,
        startNodeId: 'evn-1',
        nodes: {
          'evn-1': {
            id: 'evn-1',
            speaker: 'Evelyn Torres',
            role: 'Justice Court Clerk',
            text: 'Someone detached Ms. Vargas’s Tenant Affidavit from the NRS 40.253 summary eviction jacket to push through a default lockout order.',
            choices: [
              {
                label: 'A timely Tenant Affidavit blocks summary lockout pending hearing.',
                nextNodeId: 'evn-2',
                credibilityDelta: 10
              }
            ]
          },
          'evn-2': {
            id: 'evn-2',
            speaker: 'Evelyn Torres',
            role: 'Justice Court Clerk',
            text: 'Exactly. Both the stamped Affidavit receipt and the certified 10-day demand audit are on the vault tables. Scan them before entering Dept. 402.',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-sterling-nv',
        name: 'Victor Sterling, Esq.',
        role: 'Opposing Counsel',
        level: 2,
        position: [3.2, 0, -1.5],
        rotationY: -0.7,
        coatColor: 0x1c1c22,
        accentColor: 0x991b1b,
        startNodeId: 'stn-1',
        nodes: {
          'stn-1': {
            id: 'stn-1',
            speaker: 'Victor Sterling, Esq.',
            role: 'Opposing Counsel',
            text: 'Seven calendar days came and went, and this court lacks jurisdiction over an $8,900 escrow claim anyway. Pack your bags.',
            choices: [
              {
                label: 'NRS 40.253 uses judicial days, and NRS 73.010 covers up to $10,000.',
                nextNodeId: 'stn-2',
                credibilityDelta: 10
              }
            ]
          },
          'stn-2': {
            id: 'stn-2',
            speaker: 'Victor Sterling, Esq.',
            role: 'Opposing Counsel',
            text: 'Save the statutory lecture for Judge Vance in Dept. 402.',
            choices: [],
            isTerminal: true
          }
        }
      }
    ],
    trialPhases: [
      {
        id: 'nv-t1',
        phaseNumber: 1,
        trialStage: 'Pretrial',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Your Honor, 7 calendar days elapsed since Friday evening, so our NRS 40.253 summary eviction matured automatically!',
        claimId: 'nv-claim-1',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Statutory Bar',
        correctEvidenceId: 'nv-ev-notice',
        statuteCitation: 'Nev. NRS 40.253 (Judicial Days)',
        sustainedResponse:
          'SUSTAINED. NRS 40.253 counts judicial/business days—excluding weekends and holidays—and Exhibit A bears an altered non-constable date.',
        overruledResponse:
          'Remember NRS 40.253 excludes weekends/holidays—present Exhibit A!',
        hint: 'Object with Statutory Bar and present Exhibit A.'
      },
      {
        id: 'nv-t2',
        phaseNumber: 2,
        trialStage: 'Pretrial',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Moreover, no Tenant Affidavit appears in my courtesy copy, so Ms. Vargas waived her right to a hearing.',
        claimId: 'nv-claim-2',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Improper Service',
        correctEvidenceId: 'nv-ev-affidavit',
        statuteCitation: 'Nev. NRS 40.253(3)',
        sustainedResponse:
          'SUSTAINED. Exhibit C shows a clerk-stamped Tenant Affidavit filed on Judicial Day 5, legally barring summary eviction.',
        overruledResponse:
          'Produce the stamped Tenant Affidavit (Exhibit C) from the Courthouse Vault!',
        hint: 'Present Exhibit C (Stamped Tenant Affidavit Receipt).'
      },
      {
        id: 'nv-t3',
        phaseNumber: 3,
        trialStage: 'Bench',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'My client’s property director told me over the phone that $8,900 in repairs wiped out the deposit—we don’t need an accounting.',
        claimId: 'nv-claim-3',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Hearsay',
        correctEvidenceId: 'nv-ev-escrow',
        statuteCitation: 'Nev. NRS 47.040 & NRS 118A.242',
        sustainedResponse:
          'SUSTAINED. Oral third-party claims are inadmissible hearsay, and Exhibit B proves bad-faith retention past the strict 30-day NRS 118A.242 deadline!',
        overruledResponse:
          'Oral claims by an absent director are Hearsay, and Exhibit B proves the 30-day violation!',
        hint: 'Object for Hearsay and present Exhibit B (Concealed Escrow Ledger).'
      },
      {
        id: 'nv-t4',
        phaseNumber: 4,
        trialStage: 'Bench',
        speaker: 'Victor Sterling, Esq.',
        speakerRole: 'Opposing Counsel',
        statement:
          'Even so, Justice Court lacks subject-matter jurisdiction over an $8,900 claim without a formal District Court complaint!',
        claimId: 'nv-claim-4',
        timeLimitSec: 28,
        availableObjections: CIVIL_OBJECTIONS,
        correctObjection: 'Foundation',
        correctEvidenceId: 'nv-ev-demand',
        statuteCitation: 'Nev. NRS 73.010 ($10k) / NRS 4.370 ($15k)',
        sustainedResponse:
          'SUSTAINED. NRS 73.010 grants Small Claims jurisdiction up to $10,000 and NRS 4.370 up to $15,000. Exhibit D proves proper 10-day demand. Judgment for Plaintiff!',
        overruledResponse:
          'Cite Nevada’s $10,000 Small Claims / $15,000 Justice Court limits and present Exhibit D!',
        hint: 'Cite NRS 73.010 / 4.370 and present Exhibit D.'
      }
    ]
  },

  NV_CRIMINAL: {
    id: 'NV_CRIMINAL',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    courtTier: 'Justice Court',
    trialProceedings: ['Pretrial', 'Bench', 'Jury'],
    caseNumber: '25-CR-430-3F (LCSO 25LY04046)',
    title: 'State of Nevada v. Dante Reyes',
    subtitle: 'Canal Township / Fernley Justice Ct · Pretrial, Bench & Andersen Jury',
    courtName: 'Justice Court of Canal Township, Lyon County (Fernley) · Dept. 402',
    disputedAmount: 0,
    disputedLabel: 'Count I: Domestic Battery 1st (NRS 200.485 · Bail $3,140)',
    venueTrack: 'Justice Court Pretrial & Bench Trial (NRS 4.370(3)) · Andersen Jury Protection',
    summary:
      'Honorable U.S. Army Airborne veteran Dante Reyes ended his relationship in Fernley and relocated to Silver Springs to care full-time for an elderly veteran—only to face a misdemeanor Domestic Battery complaint misspelling his name "REYEZ." Expose withheld BWC footage (25LY43787), an expired Ring video link marked "EVIDENCE: None," EXIF-less photos, Claire Halvorsen’s Dec 17 retaliation email, and her March & May 2026 TPO violations.',
    proSeChecklist: [
      'Move pretrial under NRS 174.235, NRS 289.830 & Brady: BWC (25LY43787) confirmed to exist yet withheld ("files too large to send via email").',
      'Audit LCSO Report LYDA00001–00009, "EVIDENCE: None" expired Ring link, & "neg paramedics" CAD entry; contest "REYEZ" spelling error.',
      'Invoke NRS 50.155 witness sequestration & 6th Amendment Crawford hearsay bar against Deputy Cole Callahan’s uncorroborated narrative.',
      'Object under NRS 52.015 & NRS 50.275 to 11 unstamped discovery photos lacking EXIF timestamps, medical records, or forehead injury.',
      'Impeach Claire Halvorsen under NRS 50.085 using Defense Exhibit A (Dec 17 retaliation email) & Exhibits B/C (TPO text/email stalking).'
    ],
    ...CAMPAIGN_ENCOUNTERS.NV_CRIMINAL,
    evidence: [
      {
        id: 'nv-cr-bwc-report',
        title: 'Exhibit 1: Redacted Report & PC Sheet (LYDA00001–00009)',
        level: 1,
        jurisdiction: 'NV',
        practiceArea: 'criminal',
        category: 'Forensic',
        summary:
          'Deputy Cole Callahan (Unit LY578F) Probable Cause sheet ($3,140 bail) claiming a hallway cigarette slap and forehead headbutt, while the Amended Complaint misspells Reyes as "REYEZ."',
        uvSecret:
          'UV INK REVEALS: Report p. 3 logs "*Body worn camera available* (25LY43787)", p. 4 admits the Ring link expired ("EVIDENCE: None"), CAD shows "neg ambulance/paramedics," and discovery email admits BWC was withheld because "files are too large to send via email" (NRS 174.235 / Brady).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-cr-claim-1',
        statuteRef: 'Nev. NRS 174.235, NRS 289.830 & Brady v. Maryland',
        authenticity: 'Defective',
        position: [-4.8, 1.15, -3.5]
      },
      {
        id: 'nv-cr-photos',
        title: 'Exhibit 2: Unstamped Discovery Photos (11 Images)',
        level: 1,
        jurisdiction: 'NV',
        practiceArea: 'criminal',
        category: 'Forensic',
        summary:
          'Eleven PDF discovery photos showing a closet coat rack, black laundry basket trip hazard, facial/hand close-ups, and a faint lower-back mark.',
        uvSecret:
          'UV INK REVEALS: Zero native EXIF timestamps, zero certified hospital/medical records, and zero forehead redness or bruising despite alleging a forceful headbutt (fails NRS 52.015 & NRS 50.275).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-cr-claim-2',
        statuteRef: 'Nev. NRS 52.015 (Authentication) & NRS 50.275',
        authenticity: 'Defective',
        position: [5.4, 0.9, -4.8]
      },
      {
        id: 'nv-cr-retaliation-email',
        title: 'Defense Exhibit A: Dec 17 Retaliation Admission Email',
        level: 2,
        jurisdiction: 'NV',
        practiceArea: 'criminal',
        category: 'Notice',
        summary:
          'Unsolicited email from claire.halvorsen@example.invalid sent after Dante ended the relationship and moved to Silver Springs to care for an elderly veteran.',
        uvSecret:
          'UV INK REVEALS: Verbatim header (19:00:06 UTC): "I hate that I’ve had to make the moves I have made... You cut me off like I was nothing... still would go out of my way to help you." Proves retaliatory motive & total absence of fear (NRS 50.085 / Crawford).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-cr-claim-3',
        statuteRef: 'Nev. NRS 50.085, NRS 50.155 & Crawford v. Washington',
        authenticity: 'Verified',
        position: [-4.5, 1.15, -2.5]
      },
      {
        id: 'nv-cr-tpo-ssvf',
        title: 'Defense Exhibits B & C: TPO Violations & SSVF Record',
        level: 2,
        jurisdiction: 'NV',
        practiceArea: 'criminal',
        category: 'Service',
        summary:
          'March 10 report to PI Nathaniel Brooks with Feb 27 text screenshot, May 1 "You got mail" email, plus U.S. Army Airborne E-5 & SSVF caretaker documentation.',
        uvSecret:
          'UV INK REVEALS: Claire Halvorsen tracked Dante via third parties, had friends followed, and breached no-contact orders in March & May 2026—reversing protected-party claims (NRS 50.085 & Andersen Jury Defense).',
        uvRevealed: false,
        collected: false,
        contradictsClaimId: 'nv-cr-claim-4',
        statuteRef: 'Nev. NRS 50.085, NRS 200.485 & Andersen (135 Nev. 321)',
        authenticity: 'Verified',
        position: [4.6, 1.15, -3.2]
      }
    ],
    npcs: [
      {
        id: 'npc-dante',
        name: 'Dante Reyes',
        role: 'U.S. Army Airborne Veteran · Defendant',
        level: 1,
        position: [-2.2, 0, -1.8],
        rotationY: 0.4,
        coatColor: 0x3f2e3e,
        accentColor: 0xf59e0b,
        startNodeId: 'dante-1',
        nodes: {
          'dante-1': {
            id: 'dante-1',
            speaker: 'Dante Reyes',
            role: 'Veteran Defendant (In Proper Person)',
            text: 'I served as an Army Airborne Cavalry Scout and Combat Medic (E-5), left Fernley to care full-time for an elderly veteran in Silver Springs, and cut off all contact with Claire Halvorsen. Now the State charged "REYEZ" with Domestic Battery while hiding Deputy Callahan’s BWC footage!',
            choices: [
              {
                label: 'Move under NRS 174.235 & Brady over the withheld BWC and expired Ring link.',
                nextNodeId: 'dante-2',
                credibilityDelta: 10
              },
              {
                label: 'Deploy Defense Exhibits A, B & C to expose her retaliation and TPO stalking.',
                nextNodeId: 'dante-3',
                credibilityDelta: 10
              }
            ]
          },
          'dante-2': {
            id: 'dante-2',
            speaker: 'Dante Reyes',
            role: 'Veteran Defendant',
            text: 'Right on! Report LYDA00003 marks BWC 25LY43787 available, yet counsel emailed that "the files are too large to send via email," and the Ring link says "EVIDENCE: None." Scan Exhibit 1 and the 11 unstamped photos here in the alley!',
            choices: [
              {
                label: 'Inspecting both alley exhibits with UV light before checking the Vault.',
                nextNodeId: 'dante-end'
              }
            ]
          },
          'dante-3': {
            id: 'dante-3',
            speaker: 'Dante Reyes',
            role: 'Veteran Defendant',
            text: 'On December 17 she emailed: "I hate that I’ve had to make the moves I have made... You cut me off like I was nothing." Then in March and May she kept texting, emailing "You got mail," and tracking me through third parties despite the TPO!',
            choices: [
              {
                label: 'Those exhibits crush the State’s credibility. Heading to the Courthouse Vault next.',
                nextNodeId: 'dante-end'
              }
            ]
          },
          'dante-end': {
            id: 'dante-end',
            speaker: 'Dante Reyes',
            role: 'Veteran Defendant',
            text: 'Evelyn in the Canal Township Courthouse Vault logged Defense Exhibit A (the Dec 17 email) and Exhibits B & C (PI Nathaniel Brooks report, May 1 email, and my SSVF / Army E-5 record). Scan them both!',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-evelyn-nvcr',
        name: 'Evelyn Torres',
        role: 'Canal Township Justice Court Clerk',
        level: 2,
        position: [0, 0, -5.2],
        rotationY: 0,
        coatColor: 0x263240,
        accentColor: 0x94a3b8,
        startNodeId: 'evnc-1',
        nodes: {
          'evnc-1': {
            id: 'evnc-1',
            speaker: 'Evelyn Torres',
            role: 'Canal Township Justice Court Clerk',
            text: 'Case 25-CR-430-3F is called for pretrial motions, Justice Court bench rulings, and Andersen jury protections. The Amended Complaint still misspells Reyes as "REYEZ."',
            choices: [
              {
                label: 'Inspect Defense Exhibits A, B & C in the Vault archive drawers.',
                nextNodeId: 'evnc-2',
                credibilityDelta: 10
              }
            ]
          },
          'evnc-2': {
            id: 'evnc-2',
            speaker: 'Evelyn Torres',
            role: 'Canal Township Justice Court Clerk',
            text: 'Both packets are on the vault tables—the verbatim Dec 17 email header and the March 10 PI Nathaniel Brooks TPO report. Scan them under UV light before facing DDA Sterling!',
            choices: [],
            isTerminal: true
          }
        }
      },
      {
        id: 'npc-sterling-nvcr',
        name: 'Chief DDA Victor Sterling',
        role: 'Lyon County Prosecutor',
        level: 2,
        position: [3.2, 0, -1.5],
        rotationY: -0.7,
        coatColor: 0x1c1c22,
        accentColor: 0x991b1b,
        startNodeId: 'stnc-1',
        nodes: {
          'stnc-1': {
            id: 'stnc-1',
            speaker: 'Chief DDA Victor Sterling',
            role: 'Lyon County Prosecutor',
            text: 'You got four redacted PDFs, a Probable Cause sheet from Deputy Callahan, and 11 discovery photos. That’s more than enough to convict in Fernley Justice Court!',
            choices: [
              {
                label: 'Without BWC 25LY43787, EXIF metadata, or Claire’s cross-exam, you have zero proof.',
                nextNodeId: 'stnc-2',
                credibilityDelta: 10
              }
            ]
          },
          'stnc-2': {
            id: 'stnc-2',
            speaker: 'Chief DDA Victor Sterling',
            role: 'Lyon County Prosecutor',
            text: 'Make your record in Department 402 before the bench and jury.',
            choices: [],
            isTerminal: true
          }
        }
      }
    ],
    trialPhases: [
      {
        id: 'nv-cr-t1',
        phaseNumber: 1,
        trialStage: 'Pretrial',
        speaker: 'Chief DDA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Pretrial Motion in Limine: Your Honor, we produced four redacted PDFs! The Defense has no right to exclude Deputy Callahan’s scene testimony merely because BWC video 25LY43787 was too large to email!',
        claimId: 'nv-cr-claim-1',
        timeLimitSec: 30,
        availableObjections: NV_CRIMINAL_OBJECTIONS,
        correctObjection: 'Brady / Chain of Custody',
        correctEvidenceId: 'nv-cr-bwc-report',
        statuteCitation: 'Nev. NRS 174.235, NRS 289.830 & Brady v. Maryland',
        sustainedResponse:
          'SUSTAINED. Exhibit 1 confirms BWC 25LY43787 exists, the Ring link expired ("EVIDENCE: None"), and CAD logged zero paramedics. Under NRS 174.235 & Brady, unproduced-BWC deputy testimony is EXCLUDED!',
        overruledResponse:
          'Object under Brady / Chain of Custody and present Exhibit 1 (Redacted Report & PC Sheet LYDA00001–00009)!',
        hint: 'Raise Brady / Chain of Custody with Exhibit 1 (Report & PC Sheet).'
      },
      {
        id: 'nv-cr-t2',
        phaseNumber: 2,
        trialStage: 'Pretrial',
        speaker: 'Chief DDA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Pretrial Foundation Hearing: These 11 cropped PDF photographs of a hallway laundry basket and skin mark prove a forceful forehead headbutt beyond a reasonable doubt—no timestamps or medical records needed!',
        claimId: 'nv-cr-claim-2',
        timeLimitSec: 30,
        availableObjections: NV_CRIMINAL_OBJECTIONS,
        correctObjection: 'Foundation',
        correctEvidenceId: 'nv-cr-photos',
        statuteCitation: 'Nev. NRS 52.015 (Foundation) & NRS 50.275',
        sustainedResponse:
          'SUSTAINED. Exhibit 2 contains zero native EXIF timestamps, zero certified medical records, and zero forehead injury corroboration. Excluded under NRS 52.015 & NRS 50.275!',
        overruledResponse:
          'Challenge the missing EXIF metadata and medical causation with Foundation and Exhibit 2 (Discovery Photos)!',
        hint: 'Object with Foundation and present Exhibit 2 (Unstamped Discovery Photos).'
      },
      {
        id: 'nv-cr-t3',
        phaseNumber: 3,
        trialStage: 'Bench',
        speaker: 'Chief DDA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Bench Evidentiary Ruling: Deputy Callahan may read Claire Halvorsen’s post-incident narrative into the record verbatim—even without her live testimony or witness sequestration!',
        claimId: 'nv-cr-claim-3',
        timeLimitSec: 30,
        availableObjections: NV_CRIMINAL_OBJECTIONS,
        correctObjection: 'Confrontation / Miranda',
        correctEvidenceId: 'nv-cr-retaliation-email',
        statuteCitation: 'Crawford v. Washington · NRS 50.155 · NRS 51.035',
        sustainedResponse:
          'SUSTAINED. Witness sequestration ordered under NRS 50.155, testimonial hearsay barred under Crawford, and Defense Exhibit A exposes her Dec 17 admission ("I hate that I’ve had to make the moves I have made")!',
        overruledResponse:
          'Invoke Confrontation / Miranda (Crawford & NRS 50.155) and produce Defense Exhibit A (Dec 17 Email)!',
        hint: 'Select Confrontation / Miranda with Defense Exhibit A (Dec 17 Retaliation Email).'
      },
      {
        id: 'nv-cr-t4',
        phaseNumber: 4,
        trialStage: 'Jury',
        speaker: 'Chief DDA Victor Sterling',
        speakerRole: 'Prosecutor',
        statement:
          'Trial Verdict Argument (Bench / Andersen Jury): Ms. Halvorsen lived in constant fear of "REYEZ" and never initiated contact—the State proved Domestic Battery 1st Offense under NRS 200.485!',
        claimId: 'nv-cr-claim-4',
        timeLimitSec: 30,
        availableObjections: NV_CRIMINAL_OBJECTIONS,
        correctObjection: 'Bias / Impeachment',
        correctEvidenceId: 'nv-cr-tpo-ssvf',
        statuteCitation: 'Nev. NRS 50.085, Davis v. Alaska & Andersen (135 Nev. 321)',
        sustainedResponse:
          'SUSTAINED. Defense Exhibits B & C prove Ms. Halvorsen violated no-contact TPO boundaries in March & May 2026 while tracking Reyes through third parties, paired with his Army Airborne & SSVF caretaker verification. NOT GUILTY — Case DISMISSED!',
        overruledResponse:
          'Impeach her fear and motive under Bias / Impeachment and present Defense Exhibits B & C (TPO Violations & SSVF Record)!',
        hint: 'Select Bias / Impeachment and present Defense Exhibits B & C.'
      }
    ],
    suppressionChallenge: {
      statuteCode: 'Nev. NRS 179.085',
      title: 'Pretrial Motion to Suppress: Warrantless Residence Entry & BWC Audit',
      filingDeadlineRule: 'File pretrial in Justice / District Court (>= 15 days prior to trial or at pretrial calendar)',
      burdenSummary:
        'Under the Fourth Amendment and Nev. NRS 179.085, warrantless searches or interior inspections of a residence are presumptively unconstitutional. When challenged pretrial, the State must establish a valid warrant exception through competent objective evidence.',
      taintedItems: [
        'Warrantless interior closet & coat-rack observations lacking BWC corroboration',
        '11 unstamped interior/scene PDF photographs lacking EXIF timestamps or consent log',
        'Unproduced BWC (25LY43787) derivative scene testimony by Deputy Cole Callahan',
        'Uncorroborated PC sheet assertions omitted alongside expired Ring link ("EVIDENCE: None")'
      ],
      steps: [
        {
          id: 'nv-sup-1',
          stepNumber: 1,
          doctrineTitle: 'Warrantless Residential Inspection & Burden of Proof (NRS 179.085)',
          issuePrompt:
            'Deputy Cole Callahan investigated the Willow Way residence without a warrant, marked "*Body worn camera available* (25LY43787)", and logged negative paramedics on CAD—yet the State withheld the BWC video before trial. How must the Court apply the Fourth Amendment burden?',
          policeClaim:
            'The State asserts that Deputy Callahan’s redacted PC sheet ($3,140 bail) and verbal summary suffice to prove lawful warrantless entry without producing the BWC video.',
          defenseCounter:
            'Warrantless home entries are presumptively invalid (Payton / Brigham City). Without producing BWC 25LY43787, the State cannot prove emergency aid or free, voluntary third-party consent.',
          statuteCitation: 'Nev. NRS 179.085 · NRS 289.830 · Payton v. New York, 445 U.S. 573',
          choices: [
            {
              id: 'nv-sup-1a',
              label: 'Require Evidentiary Proof — Warrantless residential entry is presumptively invalid; the State must produce BWC 25LY43787 to prove consent or emergency aid.',
              isCorrect: true,
              explanation:
                'Correct. Under NRS 179.085 and Payton, the State carries the affirmative burden to justify a warrantless home inspection. Withholding the primary BWC recording defeats that burden.'
            },
            {
              id: 'nv-sup-1b',
              label: 'Defer to Probable Cause Sheet — A misdemeanor $3,140 bail sheet acts as a retroactive search warrant under Nevada law.',
              isCorrect: false,
              explanation:
                'Incorrect. A post-hoc probable cause arrest sheet is neither a judicial search warrant nor proof of a Fourth Amendment exception.'
            },
            {
              id: 'nv-sup-1c',
              label: 'Wait Until Jury Deliberations — Fourth Amendment search defects cannot be argued before trial in Justice Court.',
              isCorrect: false,
              explanation:
                'Incorrect. NRS 179.085 expressly mandates pretrial motions to suppress unlawfully seized evidence before jeopardy attaches.'
            }
          ]
        },
        {
          id: 'nv-sup-2',
          stepNumber: 2,
          doctrineTitle: 'Interior Room Photography & Plain View Limits (Arizona v. Hicks)',
          issuePrompt:
            'The prosecution offers 11 cropped photographs showing a hallway, closet coat rack, and black laundry basket taken inside the home without a warrant, search inventory, or EXIF verification. What Fourth Amendment doctrine limits interior inspections?',
          policeClaim:
            'Investigators argue that once inside a doorway on a domestic call, deputies may inspect closets and capture digital scene photographs anywhere in the dwelling without further authority.',
          defenseCounter:
            'Under Arizona v. Hicks and Mincey v. Arizona, there is no "crime scene exception" to the Fourth Amendment—officers cannot exceed an emergency sweep to inspect closets or gather evidence without a warrant or proven consent.',
          statuteCitation: 'Arizona v. Hicks, 480 U.S. 321 · Mincey v. Arizona, 437 U.S. 385',
          choices: [
            {
              id: 'nv-sup-2a',
              label: 'Blanket Scene Authority — Any domestic call creates a general warrantless crime-scene search exception across closets and bedrooms.',
              isCorrect: false,
              explanation:
                'Incorrect. The Supreme Court expressly rejected a "crime scene exception" in Mincey v. Arizona; once any emergency ends, a warrant or valid consent is mandatory.'
            },
            {
              id: 'nv-sup-2b',
              label: 'Plain View & Hicks Limit — Exceeding an immediate safety sweep to inspect closets or stage scene photos without probable cause or proven consent violates the Fourth Amendment.',
              isCorrect: true,
              explanation:
                'Correct. Under Arizona v. Hicks and Mincey, moving or inspecting items outside plain-view emergency sweeps constitutes an independent Fourth Amendment search requiring warrant or consent.'
            },
            {
              id: 'nv-sup-2c',
              label: 'Redaction Cures Defect — Bates-stamping LYDA00001–00009 waives Fourth Amendment authentication and warrant requirements.',
              isCorrect: false,
              explanation:
                'Incorrect. Bates stamps are administrative discovery numbers and do not establish Fourth Amendment legality.'
            }
          ]
        },
        {
          id: 'nv-sup-3',
          stepNumber: 3,
          doctrineTitle: 'Exclusionary Remedy & Omission Audit (NRS 179.085 & Wong Sun)',
          issuePrompt:
            'Where the Ring link reads "EVIDENCE: None," BWC 25LY43787 remains unproduced, and no consent form or warrant exists for the interior observations, what pretrial remedy applies under NRS 179.085?',
          policeClaim:
            'The State urges the Judge to admit all interior photos and derivative deputy testimony anyway and let credibility wait for final verdict.',
          defenseCounter:
            'Under NRS 179.085 and the exclusionary rule, evidence obtained via an unjustified warrantless search or unverified residential intrusion must be suppressed pretrial before the first witness is sworn.',
          statuteCitation: 'Nev. NRS 179.085 · Wong Sun v. United States, 371 U.S. 471',
          choices: [
            {
              id: 'nv-sup-3a',
              label: 'Admit for Weight Only — Illegally gathered observations stay in evidence if the prosecutor argues good faith.',
              isCorrect: false,
              explanation:
                'Incorrect. Warrantless searches without an established exception trigger exclusion, not mere weight-of-the-evidence treatment.'
            },
            {
              id: 'nv-sup-3b',
              label: 'Pretrial Suppression Order — Bar all warrantless interior closet/hallway observations, unauthenticated scene photos, and derivative testimony prior to trial.',
              isCorrect: true,
              explanation:
                'Correct. Granting suppression under NRS 179.085 removes all tainted warrantless fruits from the State’s case-in-chief before trial begins.'
            },
            {
              id: 'nv-sup-3c',
              label: 'Shift Burden to Defendant — The surname spelling error "REYEZ" obligates the accused to prove warrantless entry was illegal.',
              isCorrect: false,
              explanation:
                'Incorrect. The burden to justify any warrantless search or entry always rests squarely on the prosecution.'
            }
          ]
        }
      ]
    }
  }
};
