import {
  BossEncounterConfig,
  CampaignId,
  ClueItem,
  EnemyPatrolConfig,
  PuzzleConfig
} from '../types/legal';

export interface CampaignEncounterPack {
  clues: ClueItem[];
  puzzles: PuzzleConfig[];
  enemies: EnemyPatrolConfig[];
  bosses: BossEncounterConfig[];
}

export const CAMPAIGN_ENCOUNTERS: Record<CampaignId, CampaignEncounterPack> = {
  CA_CIVIL: {
    clues: [
      {
        id: 'ca-clue-1',
        level: 1,
        title: 'Torn Door-Frame Notice Tag',
        summary:
          'A crumpled adhesive tag peeled off Unit 4B reads: "AB 2347 eff. 2025 — tenant UD-105 window is __ COURT DAYS, not 5."',
        uvHint: 'UV CIPHER [10]: Under UV ink, the number "10" glows bright cyan above CCP § 1167.',
        codeFragment: '10',
        statuteAnchor: 'Cal. CCP § 1167 (AB 2347)',
        requiresUv: true,
        position: [-6.0, 0, -0.8]
      },
      {
        id: 'ca-clue-2',
        level: 1,
        title: 'Security Camera Time-Stamp',
        summary:
          'A cracked security slate near the alley sedan froze at 11:__ PM when the process runner taped the summons to Maya’s door.',
        uvHint: 'UV CIPHER [48]: Infrared timestamp marker reads "23:48 / 11:48 PM" — combine with [10] -> 1048.',
        codeFragment: '48',
        statuteAnchor: 'Cal. CCP § 1162 Service Timing',
        requiresUv: true,
        position: [4.3, 0, -1.2]
      },
      {
        id: 'ca-clue-3',
        level: 2,
        title: 'Vault MSJ Calendar Slip',
        summary:
          'Filing docket slip stamped by Sterling’s courier shows a 62-day Summary Judgment notice—short of AB 2049’s __-day statutory mandate.',
        uvHint: 'UV CIPHER [81]: Margin stamp highlights "81 CALENDAR DAYS MINIMUM (CCP § 437c)".',
        codeFragment: '81',
        statuteAnchor: 'Cal. CCP § 437c (AB 2049)',
        requiresUv: true,
        position: [-6.8, 0, -0.5]
      },
      {
        id: 'ca-clue-4',
        level: 2,
        title: 'Process Server GPS Toll Receipt',
        summary:
          'Bridge toll transponder log recovered behind the clerk counter proves the process server was __ miles away at 2:15 PM.',
        uvHint: 'UV CIPHER [40]: Toll distance log glows "40 MILES" — combine with [81] -> 8140.',
        codeFragment: '40',
        statuteAnchor: 'Cal. CCP § 415.20 Service Verification',
        requiresUv: true,
        position: [6.8, 0, -0.5]
      }
    ],
    puzzles: [
      {
        id: 'ca-puz-1',
        level: 1,
        title: 'Alley Evidence Gate Keypad',
        subtitle: 'STAGE 1 SECURITY LOCK · HARBOR ALLEY',
        prompt:
          'Enter the 4-digit statutory cipher from the two Alley Clues: [AB 2347 Court-Day Mandate] + [Midnight Posting Minute].',
        lockType: 'keypad',
        targetCode: '1048',
        hintFormula: '10 (AB 2347 court days) + 48 (11:48 PM posting) = 1048',
        requiredClueIds: ['ca-clue-1', 'ca-clue-2'],
        rewardSummary:
          'Alley Security Gate unlocked! Confront Apex Harbor Enforcer Marcus Vance at the rear gate to claim Courthouse Vault clearance.',
        position: [-0.4, 0, -5.8]
      },
      {
        id: 'ca-puz-2',
        level: 2,
        title: 'Master Exhibit Vault Safe',
        subtitle: 'STAGE 2 COMBINATION LOCK · RECORDS VAULT',
        prompt:
          'Align the three statutory controls to unseal Maya Lin’s certified record packet and confront Auditor Kaelen Cross.',
        lockType: 'cipher_dial',
        targetCode: '8140',
        hintFormula: '81 Days (AB 2049) + 40 Miles (GPS Alibi) + 21-Day Deposit Rule (§ 1950.5)',
        requiredClueIds: ['ca-clue-3', 'ca-clue-4'],
        dialSlots: [
          {
            label: 'CCP § 437c (AB 2049) MSJ Notice Floor',
            choices: ['45 Calendar Days', '75 Calendar Days', '81 Calendar Days'],
            correctIndex: 2
          },
          {
            label: 'POS-010 Process Server Toll Log',
            choices: ['At Unit 4B Door', '40 Miles Away', 'Courthouse Lobby'],
            correctIndex: 1
          },
          {
            label: 'Civ. Code § 1950.5 Deposit Return Deadline',
            choices: ['14 Calendar Days', '21 Calendar Days', '60 Calendar Days'],
            correctIndex: 1
          }
        ],
        rewardSummary:
          'Master Exhibit Safe unsealed! Defeat Auditor Kaelen Cross to secure full entry into Department 402.',
        position: [0, 0, -7.2]
      }
    ],
    enemies: [
      {
        id: 'ca-en-1',
        name: 'Harbor Night Watchman',
        role: 'Apex Harbor Patrol',
        level: 1,
        waypoints: [
          [-3.8, 0, -3.2],
          [3.6, 0, -3.2],
          [3.6, 0, 1.2],
          [-3.8, 0, 1.2]
        ],
        speed: 2.0,
        visionRange: 4.5,
        visionAngleDeg: 58,
        coatColor: 0x1e2430,
        accentColor: 0xf59e0b
      },
      {
        id: 'ca-en-2',
        name: 'Vault Compliance Sentinel',
        role: 'Records Security Guard',
        level: 2,
        waypoints: [
          [-4.8, 0, -1.8],
          [4.8, 0, -1.8],
          [4.8, 0, -5.8],
          [-4.8, 0, -5.8]
        ],
        speed: 2.2,
        visionRange: 4.8,
        visionAngleDeg: 55,
        coatColor: 0x161b26,
        accentColor: 0xef4444
      }
    ],
    bosses: [
      {
        id: 'ca-boss-1',
        level: 1,
        name: 'Marcus "Viper" Vance',
        title: 'Alley Gatekeeper · Apex Harbor Enforcer',
        role: 'Field Enforcer',
        maxHp: 3,
        coatColor: 0x14171f,
        accentColor: 0xef4444,
        position: [0, 0, -8.2],
        rotationY: 0,
        requiresPuzzleId: 'ca-puz-1',
        rewardExhibitId: 'ca-ev-ledger',
        introLine:
          'You cracked the alley gate, pro se rookie? Turn around—Apex Harbor owns these bins, and our 5-day eviction clock already ran out!',
        defeatLine:
          'Ugh... how did a self-represented tenant know AB 2347 and trace our shell DBA?! Fine—take the Courthouse Vault passcard!',
        turns: [
          {
            id: 'cab1-1',
            claimTitle: 'STRIKE 1: MIDNIGHT 5-DAY LOCKOUT',
            bossQuote:
              'We taped a 5-day summons at midnight—the 5 days expired yesterday, so I am padlocking Unit 4B tonight!',
            timerSec: 18,
            statuteRef: 'Cal. CCP § 1167 (AB 2347)',
            choices: [
              {
                id: 'a',
                label: 'Counter-Strike: AB 2347 mandates 10 COURT DAYS to answer—your 5-day form is void!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Vance staggers back as AB 2347 voids the obsolete 5-day form.'
              },
              {
                id: 'b',
                label: 'Pay $4,950 in cash to delay the lockout.',
                isCorrect: false,
                damage: 0,
                feedback: 'INEFFECTIVE! Never surrender disputed funds on a defective summons.'
              },
              {
                id: 'c',
                label: 'Claim Small Claims Court has a $50,000 cap.',
                isCorrect: false,
                damage: 0,
                feedback: 'OVERRULED! California Individual Small Claims cap is $12,500 (CCP § 116.221).'
              }
            ]
          },
          {
            id: 'cab1-2',
            claimTitle: 'STRIKE 2: SHELL REPAIR INVOICE',
            bossQuote:
              'That $4,950 painting invoice by Harbor Maintenance wipes out Ms. Lin’s $9,450 deposit—no receipts required!',
            timerSec: 18,
            statuteRef: 'Cal. Civ. Code § 1950.5',
            choices: [
              {
                id: 'a',
                label: 'Agree to split the $9,450 deposit 50/50 outside court.',
                isCorrect: false,
                damage: 0,
                feedback: 'TRAP! Bad-faith retention triggers up to 2x statutory damages under § 1950.5.'
              },
              {
                id: 'b',
                label: 'Counter-Strike: Civ. Code § 1950.5 requires genuine itemized receipts >= $125 within 21 days!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD BROKEN! Your UV scan exposes the Harbor Maintenance shell Tax ID!'
              },
              {
                id: 'c',
                label: 'Object under Criminal Speedy Trial PC § 1382.',
                isCorrect: false,
                damage: 0,
                feedback: 'WRONG TRACK! PC § 1382 is a criminal statute, not residential deposit law.'
              }
            ]
          },
          {
            id: 'cab1-3',
            claimTitle: 'FINAL STAND: SMALL CLAIMS JURISDICTION',
            bossQuote:
              '$9,450 is too big for Small Claims—you have to hire a $400/hr lawyer or drop your claim!',
            timerSec: 18,
            statuteRef: 'Cal. CCP §§ 116.221, 116.530',
            choices: [
              {
                id: 'a',
                label: 'Finish Him: CCP § 116.221 sets the individual Small Claims cap at $12,500—pro se ready!',
                isCorrect: true,
                damage: 1,
                feedback: 'KNOCKOUT! Marcus Vance drops the Vault Keycard and retreats into the rain!'
              },
              {
                id: 'b',
                label: 'Concede venue to Federal Bankruptcy Court.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! $9,450 sits squarely below California’s $12,500 individual Small Claims cap.'
              }
            ]
          }
        ]
      },
      {
        id: 'ca-boss-2',
        level: 2,
        name: 'Kaelen Cross',
        title: 'Vault Boss · Apex Harbor Shell Auditor',
        role: 'Corporate Fixer',
        maxHp: 3,
        coatColor: 0x1e293b,
        accentColor: 0xf43f5e,
        position: [2.5, 0, -6.5],
        rotationY: -0.4,
        requiresPuzzleId: 'ca-puz-2',
        rewardExhibitId: 'ca-ev-msj',
        introLine:
          'Impressive—you unsealed the Master Vault Safe. But Judge Vance already has our 62-day Summary Judgment packet on the docket!',
        defeatLine:
          'My POS-010 log, my 62-day MSJ, my shell ledger... shredded! Dept. 402 is yours—Sterling will handle you himself!',
        turns: [
          {
            id: 'cab2-1',
            claimTitle: 'VAULT BARRIER 1: SHORT-SERVED MSJ',
            bossQuote:
              'We served Summary Judgment 62 calendar days out—that’s close enough to the old 75-day rule!',
            timerSec: 18,
            statuteRef: 'Cal. CCP § 437c (AB 2049)',
            choices: [
              {
                id: 'a',
                label: 'Shatter Barrier: AB 2049 expanded CCP § 437c to 81 calendar days minimum notice!',
                isCorrect: true,
                damage: 1,
                feedback: 'CRITICAL COUNTER! Cross loses a shield as AB 2049’s 81-day rule locks out his MSJ!'
              },
              {
                id: 'b',
                label: 'Request 5 days electronic service extension only.',
                isCorrect: false,
                damage: 0,
                feedback: 'TOO WEAK! 62 days is 19 days short of the mandatory 81-day threshold.'
              }
            ]
          },
          {
            id: 'cab2-2',
            claimTitle: 'VAULT BARRIER 2: PHANTOM SERVICE',
            bossQuote:
              'Our process server swore he handed the papers to Ms. Lin at 2:15 PM—nobody can prove where he really was!',
            timerSec: 18,
            statuteRef: 'Cal. CCP § 415.20 / POS-010',
            choices: [
              {
                id: 'a',
                label: 'Present GPS Toll Alibi: Transponder proves the server was 40 miles away with no badge ID!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! The forged POS-010 collapses in front of Clerk Evelyn Torres!'
              },
              {
                id: 'b',
                label: 'Waive defective service and enter a general appearance.',
                isCorrect: false,
                damage: 0,
                feedback: 'BLUNDER! Never waive a jurisdictional service defect.'
              }
            ]
          },
          {
            id: 'cab2-3',
            claimTitle: 'VAULT FINALE: BAD-FAITH PENALTIES',
            bossQuote:
              'Even if we missed 21 days, the worst a landlord owes is the base deposit—zero penalties!',
            timerSec: 18,
            statuteRef: 'Cal. Civ. Code § 1950.5(l)',
            choices: [
              {
                id: 'a',
                label: 'Final Strike: Bad-faith retention under § 1950.5(l) triggers up to 2x statutory damages!',
                isCorrect: true,
                damage: 1,
                feedback: 'BOSS DEFEATED! Cross drops the sealed Dept. 402 Trial Dossier!'
              },
              {
                id: 'b',
                label: 'Accept $100 nominal interest.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISSED LEVERAGE! Statutory bad-faith damages double the deposit recovery.'
              }
            ]
          }
        ]
      }
    ]
  },

  CA_CRIMINAL: {
    clues: [
      {
        id: 'ca-cr-clue-1',
        level: 1,
        title: 'Thorne’s Pat-Search Field Tag',
        summary:
          'Dropped patrol slip notes: "Weapons pat-search executed; __ armed deputies surrounded cooler before post-handcuff consent."',
        uvHint: 'UV CIPHER [04]: Glowing badge tally marks "04 DEPUTIES" surrounding Mateo Cruz.',
        codeFragment: '04',
        statuteAnchor: 'Cal. Penal Code § 1538.5 / Bumper',
        requiresUv: true,
        position: [-6.0, 0, -0.8]
      },
      {
        id: 'ca-cr-clue-2',
        level: 1,
        title: 'Summer Creek Bed Survey Stake',
        summary:
          'Gilroy Open Space survey stake matches Report Page __: "The creek bed was dried up due to the summer conditions."',
        uvHint: 'UV CIPHER [16]: Page reference "P.16" illuminates under UV — combine with [04] -> 0416.',
        codeFragment: '16',
        statuteAnchor: 'Fish & Game Code § 5652(a)',
        requiresUv: true,
        position: [4.3, 0, -1.2]
      },
      {
        id: 'ca-cr-clue-3',
        level: 2,
        title: 'Evidence Locker #10 Landline Slip',
        summary:
          'Transfer-station sticky note: "Book safe contents placed in Locker #__; officers ran electronics serials on landline—NO CAD log."',
        uvHint: 'UV CIPHER [10]: Locker #10 + 10 court days § 1538.5 notice -> "10".',
        codeFragment: '10',
        statuteAnchor: 'Cal. Penal Code § 1054.1 / Trombetta',
        requiresUv: true,
        position: [-6.8, 0, -0.5]
      },
      {
        id: 'ca-cr-clue-4',
        level: 2,
        title: 'Complaint F2600922 Page 3 Audit',
        summary:
          'Clerk’s red-ink audit flags Count __ (PC § 25850(a)) erroneously pleaded as a "Felony" despite misdemeanor classification.',
        uvHint: 'UV CIPHER [04]: "COUNT 04 MISLABELED FELONY" glows violet — combine with [10] -> 1004.',
        codeFragment: '04',
        statuteAnchor: 'Cal. Penal Code § 25850(a) / § 995',
        requiresUv: true,
        position: [6.8, 0, -0.5]
      }
    ],
    puzzles: [
      {
        id: 'ca-cr-puz-1',
        level: 1,
        title: 'Trailhead Patrol Lockbox',
        subtitle: 'STAGE 1 DISPATCH LOCK · SOUTH COUNTY TRAILHEAD',
        prompt:
          'Enter the 4-digit code from the Trailhead Clues: [Number of Deputies Surrounding Cooler (2 digits)] + [Report Page Admitting Dried Creek].',
        lockType: 'keypad',
        targetCode: '0416',
        hintFormula: '04 (deputies on scene) + 16 (Report p. 16 dried creek) = 0416',
        requiredClueIds: ['ca-cr-clue-1', 'ca-cr-clue-2'],
        rewardSummary:
          'Patrol Lockbox opened! Confront Deputy Grant Holloway (#412) on the trailhead to unlock the Courthouse Vault.',
        position: [-0.4, 0, -5.8]
      },
      {
        id: 'ca-cr-puz-2',
        level: 2,
        title: 'South County Sealed Evidence Safe',
        subtitle: 'STAGE 2 ARCHIVE LOCK · SANTA CLARA VAULT',
        prompt:
          'Cross-reference the Trombetta chain break, § 1538.5 notice rule, and Complaint F2600922 pleading defect to unseal Dept. 402.',
        lockType: 'cipher_dial',
        targetCode: '1004',
        hintFormula: '10 Court Days (§ 1538.5) + Unlogged Book Safe + Count 04 Pleading Defect',
        requiredClueIds: ['ca-cr-clue-3', 'ca-cr-clue-4'],
        dialSlots: [
          {
            label: 'Cal. Penal Code § 1538.5 Written Notice',
            choices: ['3 Court Days', '10 Court Days', '90 Calendar Days'],
            correctIndex: 1
          },
          {
            label: 'Trombetta Destruction of Exculpatory Proof',
            choices: ['Unlogged Returned Book Safe (Shaver/Yen)', 'Signed Property Receipt', '4K Lab DNA Match'],
            correctIndex: 0
          },
          {
            label: 'Complaint F2600922 Page 3 Error',
            choices: ['Count 1 Dismissed', 'Count 4 Mislabeled Felony', 'Wrong Courthouse County'],
            correctIndex: 1
          }
        ],
        rewardSummary:
          'Sealed Evidence Safe open! Defeat Sgt. Arthur Shaw (#702) to advance to South County Dept. 402.',
        position: [0, 0, -7.2]
      }
    ],
    enemies: [
      {
        id: 'ca-cr-en-1',
        name: 'Sheriff Perimeter Deputy',
        role: 'Trailhead Containment',
        level: 1,
        waypoints: [
          [-3.8, 0, -3.2],
          [3.6, 0, -3.2],
          [3.6, 0, 1.2],
          [-3.8, 0, 1.2]
        ],
        speed: 2.1,
        visionRange: 4.6,
        visionAngleDeg: 58,
        coatColor: 0x1c2721,
        accentColor: 0xd4a359
      },
      {
        id: 'ca-cr-en-2',
        name: 'Evidence Room Sentinel',
        role: 'Custody Watch',
        level: 2,
        waypoints: [
          [-4.8, 0, -1.8],
          [4.8, 0, -1.8],
          [4.8, 0, -5.8],
          [-4.8, 0, -5.8]
        ],
        speed: 2.3,
        visionRange: 4.9,
        visionAngleDeg: 55,
        coatColor: 0x19202b,
        accentColor: 0xef4444
      }
    ],
    bosses: [
      {
        id: 'ca-cr-boss-1',
        level: 1,
        name: 'Deputy Grant Holloway (#412)',
        title: 'Trailhead Boss · Consent Narrative Author',
        role: 'Arresting Deputy',
        maxHp: 3,
        coatColor: 0x1e2923,
        accentColor: 0xd4a359,
        position: [0, 0, -8.2],
        rotationY: 0,
        requiresPuzzleId: 'ca-cr-puz-1',
        rewardExhibitId: 'ca-cr-waterway',
        introLine:
          'Hold it right there, Cruz! I wrote in my report it was a calm "conversational tone" 5 yards back with zero commands—you consented!',
        defeatLine:
          'Wait—you pulled Thorne’s pat-search notes and page 16 of the creek survey?! Take the Vault clearance—Shaw won’t let you past!',
        turns: [
          {
            id: 'cacb1-1',
            claimTitle: 'CONSENT CLASH: "NO COMMANDS GIVEN"',
            bossQuote:
              'I stayed 5 yards back in a friendly tone—your "sure / ok" waived the Fourth Amendment for every zipped bag!',
            timerSec: 18,
            statuteRef: 'PC § 1538.5 · Bumper v. North Carolina',
            choices: [
              {
                id: 'a',
                label: 'Impeach with Thorne (#431): Weapons pat-search, cooler order, & 4 deputies = coerced submission!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Holloway’s "conversational" story fractures under Thorne’s own report!'
              },
              {
                id: 'b',
                label: 'Admit you waived Fourth Amendment privacy by camping.',
                isCorrect: false,
                damage: 0,
                feedback: 'ERROR! Citizens retain Fourth Amendment protection in closed bags and safes.'
              }
            ]
          },
          {
            id: 'cacb1-2',
            claimTitle: 'STATUTORY CLASH: FG § 5652(a) WATERS',
            bossQuote:
              'Your trash bag beside the creek proves you polluted active California state waters under Fish & Game Code § 5652!',
            timerSec: 18,
            statuteRef: 'Cal. Fish & Game Code § 5652(a)',
            choices: [
              {
                id: 'a',
                label: 'Cite Report Page 16: The creek bed was completely dried up—zero deposit into state waters!',
                isCorrect: true,
                damage: 1,
                feedback: 'CRITICAL STRIKE! Holloway’s own report page 16 defeats the FG § 5652(a) element!'
              },
              {
                id: 'b',
                label: 'Plead no contest to environmental dumping.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! Summer dry beds do not satisfy active state-waters pollution.'
              }
            ]
          },
          {
            id: 'cacb1-3',
            claimTitle: 'INTENT CLASH: FOUND PROPERTY SURRENDER',
            bossQuote:
              'Clearing a chambered 9mm and packing an abandoned zip gun from the embankment makes you guilty regardless of intent!',
            timerSec: 18,
            statuteRef: 'People v. Morales (25 Cal.4th 34)',
            choices: [
              {
                id: 'a',
                label: 'Invoke Morales / Mijares: Temporary found-property control solely to safely surrender negates guilt!',
                isCorrect: true,
                damage: 1,
                feedback: 'KNOCKOUT! Holloway steps aside as the South County Vault opens!'
              },
              {
                id: 'b',
                label: 'Agree that clearing a chamber proves criminal knowledge of a locked safe.',
                isCorrect: false,
                damage: 0,
                feedback: 'TRAP! Safety clearing abandoned hazards shows protective intent, not guilt.'
              }
            ]
          }
        ]
      },
      {
        id: 'ca-cr-boss-2',
        level: 2,
        name: 'Sgt. Arthur Shaw (#702)',
        title: 'Vault Boss · Complaint F2600922 Signatory',
        role: 'Supervising Sergeant',
        maxHp: 3,
        coatColor: 0x1c212b,
        accentColor: 0xef4444,
        position: [2.5, 0, -6.5],
        rotationY: -0.4,
        requiresPuzzleId: 'ca-cr-puz-2',
        rewardExhibitId: 'ca-cr-discovery-ssvf',
        introLine:
          'I signed Felony Complaint F2600922 myself. You won’t suppress those Locker #10 items or reach the 12-person jury in Dept. 402!',
        defeatLine:
          'You caught the Count 4 felony typo, the unlogged book safe, AND the off-book landline check?! Go face DDA Sterling in Dept. 402!',
        turns: [
          {
            id: 'cacb2-1',
            claimTitle: 'CHAIN CLASH: UNLOGGED BOOK SAFE',
            bossQuote:
              'We pried open the book safe, took the tin to Locker #10, and handed the safe back to you—there’s no Trombetta issue!',
            timerSec: 18,
            statuteRef: 'California v. Trombetta · PC § 1054.1',
            choices: [
              {
                id: 'a',
                label: 'Expose Chain Break: Returning it unlogged with shaver, yen & lottery ticket ruined DNA/print testing!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Trombetta / Youngblood sanctions strip Shaw’s chain defense!'
              },
              {
                id: 'b',
                label: 'Skip discovery demands under PC § 1054.5(b).',
                isCorrect: false,
                damage: 0,
                feedback: 'BLUNDER! Always demand Evidence.com metadata and BWC under PC § 1054.1.'
              }
            ]
          },
          {
            id: 'cacb2-2',
            claimTitle: 'AUDIT CLASH: LANDLINE & COMPLAINT',
            bossQuote:
              'My officers ran electronics serials on a transfer-station landline and I labeled Count 4 a Felony—so what?!',
            timerSec: 18,
            statuteRef: 'Cal. Penal Code §§ 25850(a), 1054.1',
            choices: [
              {
                id: 'a',
                label: 'Strike Pleading Defect: Count 4 is mislabeled Felony on p. 3 and landline queries have zero CAD log!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD SHATTERED! Sgt. Shaw cannot explain the off-book serial queries!'
              },
              {
                id: 'b',
                label: 'Stipulate to the Felony Complaint as written.',
                isCorrect: false,
                damage: 0,
                feedback: 'NEVER STIPULATE! Challenge mislabeled counts and unlogged police actions.'
              }
            ]
          },
          {
            id: 'cacb2-3',
            claimTitle: 'FINAL STAND: TERRY CONTAINER LIMITS',
            bossQuote:
              'Handcuffs and Miranda right afterward cured everything—all bags and locked safes come in at trial!',
            timerSec: 18,
            statuteRef: 'Wong Sun · Terry v. Ohio',
            choices: [
              {
                id: 'a',
                label: 'Wong Sun Knockout: Post-handcuff Miranda never cures an unlawful warrantless container search!',
                isCorrect: true,
                damage: 1,
                feedback: 'BOSS DEFEATED! South County Dept. 402 doors swing open!'
              },
              {
                id: 'b',
                label: 'Waive the 12-person jury without SSVF corroboration.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! Preserve your 12-person jury right under Cal. Const. art. I, § 16.'
              }
            ]
          }
        ]
      }
    ]
  },

  NV_CIVIL: {
    clues: [
      {
        id: 'nv-clue-1',
        level: 1,
        title: 'Justice Court Judicial Day Chart',
        summary:
          'Posted court notice: "Under NRS 40.253, Pay-or-Quit notices grant __ JUDICIAL DAYS excluding weekends and NV holidays."',
        uvHint: 'UV CIPHER [07]: "07 JUDICIAL DAYS" highlights in neon violet.',
        codeFragment: '07',
        statuteAnchor: 'Nev. NRS 40.253',
        requiresUv: true,
        position: [-6.0, 0, -0.8]
      },
      {
        id: 'nv-clue-2',
        level: 1,
        title: 'Escrow Accounting Deadline Stub',
        summary:
          'Mojave Crest deposit folder reads: "NRS 118A.242 requires itemized return within __ calendar days (held 38 days)."',
        uvHint: 'UV CIPHER [30]: "30 CALENDAR DAYS" glows — combine with [07] -> 0730.',
        codeFragment: '30',
        statuteAnchor: 'Nev. NRS 118A.242',
        requiresUv: true,
        position: [4.3, 0, -1.2]
      },
      {
        id: 'nv-clue-3',
        level: 2,
        title: 'Detached Affidavit Receipt Stub',
        summary:
          'Clerk intake log records Elena Vargas filed her Tenant Affidavit on Judicial Day __ at 10:14 AM.',
        uvHint: 'UV CIPHER [05]: "JUDICIAL DAY 05" blocks automatic summary eviction.',
        codeFragment: '05',
        statuteAnchor: 'Nev. NRS 40.253(3)',
        requiresUv: true,
        position: [-6.8, 0, -0.5]
      },
      {
        id: 'nv-clue-4',
        level: 2,
        title: 'Justice Court Small Claims Cap Ledger',
        summary:
          'NRS 73.010 jurisdiction ledger confirms Nevada Small Claims covers up to $__k (Vargas seeks $8,900).',
        uvHint: 'UV CIPHER [10]: "$10,000 CAP (NRS 73.010)" — combine with [05] -> 0510.',
        codeFragment: '10',
        statuteAnchor: 'Nev. NRS 73.010 / 4.370',
        requiresUv: true,
        position: [6.8, 0, -0.5]
      }
    ],
    puzzles: [
      {
        id: 'nv-puz-1',
        level: 1,
        title: 'Mojave Alley Escrow Keypad',
        subtitle: 'STAGE 1 SECURITY LOCK · LAS VEGAS ALLEY',
        prompt:
          'Enter the 4-digit Nevada statutory code: [NRS 40.253 Judicial Days (2 digits)] + [NRS 118A.242 Deposit Days].',
        lockType: 'keypad',
        targetCode: '0730',
        hintFormula: '07 (Judicial Days) + 30 (Deposit Return Days) = 0730',
        requiredClueIds: ['nv-clue-1', 'nv-clue-2'],
        rewardSummary: 'Alley gate unlocked! Confront Mojave process runner "Slick" Rick Vance.',
        position: [-0.4, 0, -5.8]
      },
      {
        id: 'nv-puz-2',
        level: 2,
        title: 'Justice Court Sealed Escrow Safe',
        subtitle: 'STAGE 2 VAULT COMBINATION · JUSTICE COURT',
        prompt:
          'Verify the Tenant Affidavit filing day, Nevada Small Claims limit, and 30-day deposit rule to unseal Dept. 402.',
        lockType: 'cipher_dial',
        targetCode: '0510',
        hintFormula: 'Day 05 Affidavit + $10,000 Small Claims Cap (NRS 73.010) + 30-Day Rule',
        requiredClueIds: ['nv-clue-3', 'nv-clue-4'],
        dialSlots: [
          {
            label: 'Day Tenant Affidavit Was Filed',
            choices: ['Judicial Day 05', 'Day 18 Late', 'Never Filed'],
            correctIndex: 0
          },
          {
            label: 'NRS 73.010 Small Claims Jurisdiction Cap',
            choices: ['$5,000', '$10,000', '$2,500'],
            correctIndex: 1
          },
          {
            label: 'Effect of Missing 30-Day NRS 118A.242 Accounting',
            choices: ['Landlord Keeps All Funds', 'Forfeits Withholding + Up to 1x Damages', 'Automatic Dismissal'],
            correctIndex: 1
          }
        ],
        rewardSummary: 'Safe unsealed! Defeat Mojave Managing Agent Sloane Mercer to enter Dept. 402.',
        position: [0, 0, -7.2]
      }
    ],
    enemies: [
      {
        id: 'nv-en-1',
        name: 'Mojave Patrol Runner',
        role: 'Private Security',
        level: 1,
        waypoints: [
          [-3.8, 0, -3.2],
          [3.6, 0, -3.2],
          [3.6, 0, 1.2],
          [-3.8, 0, 1.2]
        ],
        speed: 2.0,
        visionRange: 4.5,
        visionAngleDeg: 58,
        coatColor: 0x261e29,
        accentColor: 0xf59e0b
      },
      {
        id: 'nv-en-2',
        name: 'Vault Records Sentinel',
        role: 'Security Guard',
        level: 2,
        waypoints: [
          [-4.8, 0, -1.8],
          [4.8, 0, -1.8],
          [4.8, 0, -5.8],
          [-4.8, 0, -5.8]
        ],
        speed: 2.2,
        visionRange: 4.8,
        visionAngleDeg: 55,
        coatColor: 0x1a1e29,
        accentColor: 0xef4444
      }
    ],
    bosses: [
      {
        id: 'nv-boss-1',
        level: 1,
        name: '"Slick" Rick Vance',
        title: 'Alley Boss · Unlicensed Process Runner',
        role: 'Process Runner',
        maxHp: 3,
        coatColor: 0x1f1926,
        accentColor: 0xef4444,
        position: [0, 0, -8.2],
        rotationY: 0,
        requiresPuzzleId: 'nv-puz-1',
        rewardExhibitId: 'nv-ev-escrow',
        introLine:
          'Friday to Friday is 7 days in my book! Step aside before I execute a summary lockout on Ms. Vargas!',
        defeatLine:
          'Judicial days?! You spotted the missing constable stamp?! Fine—take the Courthouse Vault pass!',
        turns: [
          {
            id: 'nvb1-1',
            claimTitle: 'STRIKE 1: WEEKEND DAY COUNTING',
            bossQuote:
              'We posted Friday night and counted Saturday and Sunday toward the 7-day Pay-or-Quit!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 40.253',
            choices: [
              {
                id: 'a',
                label: 'Counter-Strike: NRS 40.253 requires 7 JUDICIAL days—weekends & holidays are excluded!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Premature notice fails Nevada statutory counting!'
              },
              {
                id: 'b',
                label: 'Agree that Friday to Friday equals 7 judicial days.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! Judicial days exclude Saturdays, Sundays, and non-judicial holidays.'
              }
            ]
          },
          {
            id: 'nvb1-2',
            claimTitle: 'STRIKE 2: 38-DAY ESCROW HOLD',
            bossQuote:
              'Mojave Crest held the $8,900 for 38 days—landlords get 60 days in Nevada!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 118A.242',
            choices: [
              {
                id: 'a',
                label: 'Shatter Claim: NRS 118A.242 strictly mandates itemized return within 30 calendar days!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD BROKEN! The 38-day hold violates NRS 118A.242!'
              },
              {
                id: 'b',
                label: 'Accept a 60-day grace period.',
                isCorrect: false,
                damage: 0,
                feedback: 'WRONG! Nevada’s security deposit accounting limit is 30 calendar days.'
              }
            ]
          },
          {
            id: 'nvb1-3',
            claimTitle: 'FINALE: JUSTICE COURT CAP',
            bossQuote:
              '$8,900 forces you out of Small Claims into District Court!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 73.010 / NRS 4.370',
            choices: [
              {
                id: 'a',
                label: 'Knockout: NRS 73.010 covers Small Claims up to $10,000 (and $15,000 Justice Civil)!',
                isCorrect: true,
                damage: 1,
                feedback: 'KNOCKOUT! Rick Vance flees and the Vault unlocks!'
              },
              {
                id: 'b',
                label: 'Dismiss the Small Claims filing.',
                isCorrect: false,
                damage: 0,
                feedback: 'BLUNDER! $8,900 fits cleanly inside the $10,000 NRS 73.010 limit.'
              }
            ]
          }
        ]
      },
      {
        id: 'nv-boss-2',
        level: 2,
        name: 'Sloane Mercer',
        title: 'Vault Boss · Mojave Crest Managing Agent',
        role: 'Managing Agent',
        maxHp: 3,
        coatColor: 0x281e2c,
        accentColor: 0xf43f5e,
        position: [2.5, 0, -6.5],
        rotationY: -0.4,
        requiresPuzzleId: 'nv-puz-2',
        rewardExhibitId: 'nv-ev-demand',
        introLine:
          'You found the detached Tenant Affidavit? Too bad—Justice Court won’t hear a deposit dispute without a lawyer!',
        defeatLine:
          'A pro se resident knows NRS 40.253(3) AND NRS 73.010 better than our counsel?! Go to Dept. 402!',
        turns: [
          {
            id: 'nvb2-1',
            claimTitle: 'VAULT BARRIER 1: SUMMARY LOCKOUT',
            bossQuote: 'The Tenant Affidavit was detached—lockout proceeds automatically!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 40.253(3)',
            choices: [
              {
                id: 'a',
                label: 'Produce Day 5 Timestamp: Timely Tenant Affidavit legally bars summary lockout pending hearing!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! The Day 5 clerk stamp blocks Mercer’s lockout!'
              },
              {
                id: 'b',
                label: 'Wait until after the constable changes the locks.',
                isCorrect: false,
                damage: 0,
                feedback: 'TOO LATE! Always enforce the stamped Affidavit immediately.'
              }
            ]
          },
          {
            id: 'nvb2-2',
            claimTitle: 'VAULT BARRIER 2: 10-DAY DEMAND',
            bossQuote: 'You never sent a written 10-day demand before filing Small Claims!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 73.010 / JCRCP',
            choices: [
              {
                id: 'a',
                label: 'Present UV Return Receipt: Certified demand signed 14 days prior to filing!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD SHATTERED! Signed statutory-agent receipt verified!'
              },
              {
                id: 'b',
                label: 'Admit no demand was mailed.',
                isCorrect: false,
                damage: 0,
                feedback: 'FALSE! Exhibit D proves certified 10-day demand was served.'
              }
            ]
          },
          {
            id: 'nvb2-3',
            claimTitle: 'VAULT FINALE: STATUTORY DAMAGES',
            bossQuote: 'Even if we kept $8,900 past Day 30, you recover nothing extra!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 118A.242',
            choices: [
              {
                id: 'a',
                label: 'Final Strike: Bad-faith retention forfeits withholding & triggers up to 1x deposit statutory damages!',
                isCorrect: true,
                damage: 1,
                feedback: 'BOSS DEFEATED! Dept. 402 opens for final trial!'
              },
              {
                id: 'b',
                label: 'Waive all statutory remedies.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! NRS 118A.242 protects tenants with full restitution plus statutory damages.'
              }
            ]
          }
        ]
      }
    ]
  },

  NV_CRIMINAL: {
    clues: [
      {
        id: 'nv-cr-clue-1',
        level: 1,
        title: 'LCSO BWC Log Tag (25LY43787)',
        summary:
          'Dispatch printout reads: "*Body worn camera available* (__LY43787) — Ring video link expired: EVIDENCE: None."',
        uvHint: 'UV CIPHER [25]: Case year prefix "25" (Case 25-CR-430-3F / 25LY43787) glows violet.',
        codeFragment: '25',
        statuteAnchor: 'Nev. NRS 174.235 & NRS 289.830',
        requiresUv: true,
        position: [-6.0, 0, -0.8]
      },
      {
        id: 'nv-cr-clue-2',
        level: 1,
        title: 'CAD Medical Dispatch Ticket',
        summary:
          'Lyon County CAD medical field reads: "Paramedics / Ambulance Dispatched: __ (neg paramedics) — zero forehead bruising documented."',
        uvHint: 'UV CIPHER [00]: "00 PARAMEDICS / NEG" — combine with [25] -> 2500.',
        codeFragment: '00',
        statuteAnchor: 'Nev. NRS 52.015 & NRS 50.275',
        requiresUv: true,
        position: [4.3, 0, -1.2]
      },
      {
        id: 'nv-cr-clue-3',
        level: 2,
        title: 'Dec 17 Native Email Header',
        summary:
          'Verbatim header from claire.halvorsen@example.invalid dated Dec __ (19:00:06 UTC): "I hate that I’ve had to make the moves I have made."',
        uvHint: 'UV CIPHER [17]: "DEC 17 RETALIATION ADMISSION" glows neon rose.',
        codeFragment: '17',
        statuteAnchor: 'Nev. NRS 50.085 & Davis v. Alaska',
        requiresUv: true,
        position: [-6.8, 0, -0.5]
      },
      {
        id: 'nv-cr-clue-4',
        level: 2,
        title: 'PI Nathaniel Brooks TPO Log',
        summary:
          'Private Investigator report dated March __ documents third-party tracking & TPO contact violations after Dante moved to Silver Springs.',
        uvHint: 'UV CIPHER [10]: "MARCH 10 TPO REPORT" — combine with [17] -> 1710.',
        codeFragment: '10',
        statuteAnchor: 'Nev. NRS 50.085 & Andersen (135 Nev. 321)',
        requiresUv: true,
        position: [6.8, 0, -0.5]
      }
    ],
    puzzles: [
      {
        id: 'nv-cr-puz-1',
        level: 1,
        title: 'Fernley Evidence Locker Keypad',
        subtitle: 'STAGE 1 DISCOVERY LOCK · LYON COUNTY',
        prompt:
          'Enter the 4-digit audit code: [BWC Prefix (25LY43787)] + [CAD Paramedics Dispatched Count (00)].',
        lockType: 'keypad',
        targetCode: '2500',
        hintFormula: '25 (Case/BWC prefix) + 00 (neg paramedics) = 2500',
        requiredClueIds: ['nv-cr-clue-1', 'nv-cr-clue-2'],
        rewardSummary:
          'Discovery Locker unlocked! Confront Deputy Cole Callahan (Unit LY578F) over withheld BWC & EXIF-less photos.',
        position: [-0.4, 0, -5.8]
      },
      {
        id: 'nv-cr-puz-2',
        level: 2,
        title: 'Canal Township Sealed Defense Safe',
        subtitle: 'STAGE 2 IMPEACHMENT LOCK · JUSTICE COURT VAULT',
        prompt:
          'Align the Dec 17 email date, March 10 TPO report, and Nevada Brady exclusion rule to unseal Defense Exhibits A, B & C.',
        lockType: 'cipher_dial',
        targetCode: '1710',
        hintFormula: 'Dec 17 Email + March 10 PI Report + NRS 174.235 / NRS 50.085',
        requiredClueIds: ['nv-cr-clue-3', 'nv-cr-clue-4'],
        dialSlots: [
          {
            label: 'Withheld BWC 25LY43787 Discovery Mandate',
            choices: ['NRS 174.235 & Brady', 'Email Too Large Exception', 'Civil Small Claims Only'],
            correctIndex: 0
          },
          {
            label: '11 Discovery Photos Missing Metadata',
            choices: ['Certified Hospital Scan', 'Zero EXIF & Zero Forehead Injury', 'Ring Video Verified'],
            correctIndex: 1
          },
          {
            label: 'Dec 17 Email & March/May TPO Breaches',
            choices: ['Collateral / Irrelevant', 'Admissible Bias & Retaliation (NRS 50.085)', 'Inadmissible Character'],
            correctIndex: 1
          }
        ],
        rewardSummary:
          'Defense Safe unsealed! Defeat State Fixer Vance to advance into Canal Township Dept. 402.',
        position: [0, 0, -7.2]
      }
    ],
    enemies: [
      {
        id: 'nv-cr-en-1',
        name: 'Willow Way Scene Guard',
        role: 'Perimeter Patrol',
        level: 1,
        waypoints: [
          [-3.8, 0, -3.2],
          [3.6, 0, -3.2],
          [3.6, 0, 1.2],
          [-3.8, 0, 1.2]
        ],
        speed: 2.1,
        visionRange: 4.5,
        visionAngleDeg: 58,
        coatColor: 0x202724,
        accentColor: 0xd4a359
      },
      {
        id: 'nv-cr-en-2',
        name: 'Lyon Records Sentinel',
        role: 'Vault Watchman',
        level: 2,
        waypoints: [
          [-4.8, 0, -1.8],
          [4.8, 0, -1.8],
          [4.8, 0, -5.8],
          [-4.8, 0, -5.8]
        ],
        speed: 2.2,
        visionRange: 4.8,
        visionAngleDeg: 55,
        coatColor: 0x1b202c,
        accentColor: 0xef4444
      }
    ],
    bosses: [
      {
        id: 'nv-cr-boss-1',
        level: 1,
        name: 'Deputy Cole Callahan (LY578F)',
        title: 'Stage 1 Boss · Probable Cause Author',
        role: 'Investigating Deputy',
        maxHp: 3,
        coatColor: 0x1c2621,
        accentColor: 0xd4a359,
        position: [0, 0, -8.2],
        rotationY: 0,
        requiresPuzzleId: 'nv-cr-puz-1',
        rewardExhibitId: 'nv-cr-photos',
        introLine:
          'My Probable Cause sheet set bail at $3,140 on "REYEZ"—you don’t need the bodycam video or Ring clip when my summary is right here!',
        defeatLine:
          'You logged BWC 25LY43787, the expired Ring link, AND the missing EXIF timestamps?! Go check the Vault—the State Fixer is waiting!',
        turns: [
          {
            id: 'nvcb1-1',
            claimTitle: 'STRIKE 1: WITHHELD BWC 25LY43787',
            bossQuote:
              'Bodycam 25LY43787 was too large to email, so I can still testify to everything I saw in the hallway!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 174.235, NRS 289.830 & Brady',
            choices: [
              {
                id: 'a',
                label: 'Counter-Strike: Move pretrial under NRS 174.235 & Brady to exclude unproduced-BWC testimony!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Withholding BWC 25LY43787 triggers Brady exclusion!'
              },
              {
                id: 'b',
                label: 'Accept that email size excuses State discovery.',
                isCorrect: false,
                damage: 0,
                feedback: 'ERROR! Technical email limits never excuse Brady/NRS 174.235 duties.'
              }
            ]
          },
          {
            id: 'nvcb1-2',
            claimTitle: 'STRIKE 2: 11 UNSTAMPED PHOTOS',
            bossQuote:
              'These 11 cropped closet and skin photos prove a forceful headbutt—no timestamps or medical records required!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 52.015 & NRS 50.275',
            choices: [
              {
                id: 'a',
                label: 'Strike Foundation: Zero EXIF timestamps, zero forehead redness, & CAD logged neg paramedics!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD BROKEN! The 11 photos fail NRS 52.015 authentication!'
              },
              {
                id: 'b',
                label: 'Stipulate that a coat rack photo proves battery.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! Always demand EXIF metadata and medical causation.'
              }
            ]
          },
          {
            id: 'nvcb1-3',
            claimTitle: 'FINALE: PROBABLE CAUSE VS. TRIAL PROOF',
            bossQuote:
              'My arrest sheet misspelled "REYEZ", and an arrest sheet is proof beyond a reasonable doubt!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 200.485 & Andersen',
            choices: [
              {
                id: 'a',
                label: 'Knockout: A PC sheet is only an arrest threshold—demand strict proof & Andersen jury protection!',
                isCorrect: true,
                damage: 1,
                feedback: 'KNOCKOUT! Callahan backs down and the Courthouse Vault opens!'
              },
              {
                id: 'b',
                label: 'Waive all objections to hearsay in the PC sheet.',
                isCorrect: false,
                damage: 0,
                feedback: 'BLUNDER! A deputy’s PC sheet is never proof beyond a reasonable doubt.'
              }
            ]
          }
        ]
      },
      {
        id: 'nv-cr-boss-2',
        level: 2,
        name: 'Fixer Julian Vance',
        title: 'Vault Boss · Discovery Gatekeeper',
        role: 'State Fixer',
        maxHp: 3,
        coatColor: 0x201824,
        accentColor: 0xef4444,
        position: [2.5, 0, -6.5],
        rotationY: -0.4,
        requiresPuzzleId: 'nv-cr-puz-2',
        rewardExhibitId: 'nv-cr-tpo-ssvf',
        introLine:
          'You cracked the Defense Safe?! Even with Defense Exhibits A, B & C, you can’t introduce retaliation emails or exclude witnesses!',
        defeatLine:
          'NRS 50.085, NRS 50.155, AND Crawford?! Chief DDA Sterling is waiting for you in Dept. 402!',
        turns: [
          {
            id: 'nvcb2-1',
            claimTitle: 'VAULT BARRIER 1: COLLATERAL BIAS CLAIM',
            bossQuote:
              'Claire’s Dec 17 email confessing "moves I have made" is collateral—the Court won’t let you impeach her!',
            timerSec: 18,
            statuteRef: 'Nev. NRS 50.085 & Davis v. Alaska',
            choices: [
              {
                id: 'a',
                label: 'Counter-Strike: Under NRS 50.085 & Davis v. Alaska, bias and retaliatory motive are NEVER collateral!',
                isCorrect: true,
                damage: 1,
                feedback: 'DIRECT HIT! Defense Exhibit A enters to shatter credibility!'
              },
              {
                id: 'b',
                label: 'Drop Defense Exhibit A from cross-examination.',
                isCorrect: false,
                damage: 0,
                feedback: 'NEVER! Retaliatory motive is central Sixth Amendment impeachment.'
              }
            ]
          },
          {
            id: 'nvcb2-2',
            claimTitle: 'VAULT BARRIER 2: TESTIMONIAL HEARSAY',
            bossQuote:
              'Deputy Callahan can just read Claire’s narrative at trial while witnesses watch from the gallery!',
            timerSec: 18,
            statuteRef: 'Crawford v. Washington · NRS 50.155',
            choices: [
              {
                id: 'a',
                label: 'Invoke NRS 50.155 & Crawford: Sequester witnesses & bar uncross-examined testimonial hearsay!',
                isCorrect: true,
                damage: 1,
                feedback: 'SHIELD SHATTERED! Witness sequestration and Confrontation Clause enforced!'
              },
              {
                id: 'b',
                label: 'Allow non-testifying witnesses to listen before testifying.',
                isCorrect: false,
                damage: 0,
                feedback: 'MISS! Invoke NRS 50.155 at the opening gavel.'
              }
            ]
          },
          {
            id: 'nvcb2-3',
            claimTitle: 'VAULT FINALE: TPO & SILVER SPRINGS RECORD',
            bossQuote:
              'She lived in terror—there’s zero proof she ever contacted Dante or tracked him after he left Fernley!',
            timerSec: 18,
            statuteRef: 'Defense Exhibits B & C · SSVF',
            choices: [
              {
                id: 'a',
                label: 'Final Strike: Present March 10 PI Report, Feb 27 text, May 1 email, & Army E-5 SSVF caretaker proof!',
                isCorrect: true,
                damage: 1,
                feedback: 'BOSS DEFEATED! Dept. 402 opens for the final showdown!'
              },
              {
                id: 'b',
                label: 'Concede the TPO narrative without exhibits.',
                isCorrect: false,
                damage: 0,
                feedback: 'TRAP! Defense Exhibits B & C reverse the fear narrative.'
              }
            ]
          }
        ]
      }
    ]
  }
};
