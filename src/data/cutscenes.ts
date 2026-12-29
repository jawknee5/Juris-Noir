import { CampaignConfig, LevelId } from '../types/legal';

export type CutsceneId =
  | 'intro'
  | 'boss_alley'
  | 'vault_ambush'
  | 'boss_vault'
  | 'courtroom_entry'
  | 'outro_victory'
  | 'outro_defeat';

export interface CutsceneShot {
  id: string;
  level: LevelId;
  durationMs: number;
  speaker: string;
  speakerRole: string;
  dialogue: string;
  camStart: [number, number, number];
  camEnd: [number, number, number];
  lookAtStart: [number, number, number];
  lookAtEnd: [number, number, number];
  fovStart?: number;
  fovEnd?: number;
  rollDeg?: number;
  mood: 'tense' | 'sorrow' | 'action' | 'triumph';
  fx?: 'lightning' | 'slam' | 'gavel' | 'heartbeat' | 'uv_flash';
  actorPose?:
    | 'prowler_post'
    | 'client_plea'
    | 'sterling_slam'
    | 'judge_gavel'
    | 'victory_cheer'
    | 'boss_confront'
    | 'player_hero_pose';
}

export interface CutsceneScript {
  id: CutsceneId;
  title: string;
  chapterLabel: string;
  shots: CutsceneShot[];
}

export function getCutscenesForCampaign(campaign: CampaignConfig): Record<CutsceneId, CutsceneScript> {
  const jur = campaign.jurisdiction;
  const isCrim = campaign.practiceArea === 'criminal';

  if (isCrim) {
    const clientName = jur === 'CA' ? 'Mateo Cruz' : 'Dante Reyes';
    const prosecutorTitle = jur === 'CA' ? 'Deputy DA Victor Sterling' : 'Chief DDA Victor Sterling';
    const boss1 = campaign.bosses[0];
    const boss2 = campaign.bosses[1];
    const courtLabel =
      jur === 'CA'
        ? 'Santa Clara Superior Court · South County Dept. 402'
        : 'Canal Township Justice Court (Fernley) · Lyon County';

    return {
      boss_alley: {
        id: 'boss_alley',
        title: `Gatekeeper Standoff: ${boss1?.name ?? 'Field Enforcer'}`,
        chapterLabel: 'ACT I BOSS · TRAILHEAD GATE',
        shots: [
          {
            id: 'cr-ba-1',
            level: 1,
            durationMs: 4200,
            speaker: boss1?.name ?? 'Field Enforcer',
            speakerRole: boss1?.title ?? 'Stage 1 Boss',
            dialogue: boss1?.introLine ?? 'Step back—this perimeter is closed!',
            camStart: [3.2, 1.35, -3.5],
            camEnd: [1.1, 1.55, -5.6],
            lookAtStart: [0, 1.4, -8.2],
            lookAtEnd: [0, 1.55, -8.2],
            fovStart: 56,
            fovEnd: 36,
            rollDeg: -4,
            mood: 'action',
            fx: 'slam',
            actorPose: 'boss_confront'
          },
          {
            id: 'cr-ba-2',
            level: 1,
            durationMs: 3600,
            speaker: 'Pro Se Advocate',
            speakerRole: 'Player · UV Scanner Ready',
            dialogue: 'Your own reports and the dried creek log say otherwise. Stand down or answer on the record!',
            camStart: [-1.4, 1.45, -5.0],
            camEnd: [0.6, 1.65, -4.4],
            lookAtStart: [0, 1.5, -8.2],
            lookAtEnd: [0, 1.55, -8.2],
            fovStart: 42,
            fovEnd: 48,
            rollDeg: 2,
            mood: 'tense',
            fx: 'uv_flash',
            actorPose: 'player_hero_pose'
          }
        ]
      },
      boss_vault: {
        id: 'boss_vault',
        title: `Vault Showdown: ${boss2?.name ?? 'Vault Boss'}`,
        chapterLabel: 'ACT II BOSS · RECORDS VAULT',
        shots: [
          {
            id: 'cr-bv-1',
            level: 2,
            durationMs: 4200,
            speaker: boss2?.name ?? 'Vault Boss',
            speakerRole: boss2?.title ?? 'Stage 2 Boss',
            dialogue: boss2?.introLine ?? 'You unsealed the safe—now face me!',
            camStart: [-2.8, 1.7, -1.8],
            camEnd: [0.8, 1.58, -4.1],
            lookAtStart: [2.5, 1.45, -6.5],
            lookAtEnd: [2.5, 1.55, -6.5],
            fovStart: 52,
            fovEnd: 35,
            rollDeg: 3.5,
            mood: 'action',
            fx: 'slam',
            actorPose: 'boss_confront'
          }
        ]
      },
      intro: {
        id: 'intro',
        title: jur === 'CA' ? 'Dawn at the Dry Creek Trailhead' : 'Redactions in Fernley',
        chapterLabel: 'ACT I · CRIMINAL PROLOGUE',
        shots: [
          {
            id: 'cr-intro-1',
            level: 1,
            durationMs: 5200,
            speaker: 'Narrator',
            speakerRole: jur === 'CA' ? 'South County Open Space · 8:05 AM' : 'Fernley, Lyon County · Case 25-CR-430-3F',
            dialogue:
              jur === 'CA'
                ? 'Four patrol cruisers boxed in the trailhead cooler at daybreak. One report swore it was a calm chat 5 yards back—the other admitted a weapons pat-search and handcuffs.'
                : 'A Domestic Battery complaint misspelled Dante Reyes as "REYEZ"—while Body-Worn Camera 25LY43787 vanished behind an email excuse and the Ring video link read "EVIDENCE: None."',
            camStart: [4.2, 0.85, 8.2],
            camEnd: [-1.4, 1.35, 3.2],
            lookAtStart: [-5.5, 2.6, -3.5],
            lookAtEnd: [-4.5, 1.4, -3.5],
            fovStart: 62,
            fovEnd: 46,
            rollDeg: -4,
            mood: 'tense',
            fx: 'lightning',
            actorPose: 'prowler_post'
          },
          {
            id: 'cr-intro-2',
            level: 1,
            durationMs: 5400,
            speaker: clientName,
            speakerRole:
              jur === 'CA'
                ? 'U.S. Army Veteran · Pro Per Defendant'
                : 'Army Airborne Veteran · Facing Justice Court Trial',
            dialogue:
              jur === 'CA'
                ? 'I pulled an abandoned 9mm and pipe zip gun from a dry creek bed intending to surrender them safely. They pried open my book safe, handed it back unlogged with my shaver and yen inside, and hit me with five counts!'
                : 'I ended contact and moved to Silver Springs to care for an elderly veteran. They withheld the bodycam video, produced 11 EXIF-less photos, and hid the email where she admitted making retaliatory moves!',
            camStart: [-4.1, 1.45, 0.4],
            camEnd: [-2.85, 1.58, -0.35],
            lookAtStart: [-2.2, 1.45, -1.8],
            lookAtEnd: [-2.2, 1.62, -1.8],
            fovStart: 44,
            fovEnd: 34,
            rollDeg: 2.5,
            mood: 'sorrow',
            fx: 'heartbeat',
            actorPose: 'client_plea'
          },
          {
            id: 'cr-intro-3',
            level: 1,
            durationMs: 5000,
            speaker: clientName,
            speakerRole: 'U.S. Army Veteran · Unbroken',
            dialogue:
              jur === 'CA'
                ? 'Fire up your UV scanner—check the contradictory deputy reports and the dried-creek log before we hit the South County Vault. Under PC § 1538.5 and People v. Morales, truth cuts straight through!'
                : 'Grab your UV scanner—inspect the redacted PC sheet and the 11 unstamped photos before we enter the Courthouse Vault. Pretrial Brady exclusion and cross-examination start right here!',
            camStart: [-1.2, 1.2, -0.2],
            camEnd: [0.0, 1.85, 4.8],
            lookAtStart: [-2.2, 1.55, -1.8],
            lookAtEnd: [0, 1.4, -3.8],
            fovStart: 38,
            fovEnd: 58,
            rollDeg: 0,
            mood: 'action',
            fx: 'lightning'
          }
        ]
      },
      vault_ambush: {
        id: 'vault_ambush',
        title: jur === 'CA' ? 'The Unlogged Safe & Landline Gap' : 'Impeachment & TPO Files in the Vault',
        chapterLabel: 'ACT II · RECORDS VAULT',
        shots: [
          {
            id: 'cr-vault-1',
            level: 2,
            durationMs: 4400,
            speaker: prosecutorTitle,
            speakerRole: jur === 'CA' ? 'Santa Clara County Prosecutor' : 'Lyon County Prosecutor',
            dialogue:
              jur === 'CA'
                ? 'Clerk! Push Complaint F2600922 straight past prelim—even with Count 4 mislabeled Felony. Nobody audits the transfer-station landline check or unlogged book safe!'
                : 'Clerk! Keep Defense Exhibits A, B, and C buried in the file. As long as the court sees only the PC sheet and cropped photos, nobody asks why BWC 25LY43787 wasn’t produced!',
            camStart: [-5.2, 2.2, 3.8],
            camEnd: [1.6, 1.65, -0.6],
            lookAtStart: [0, 1.4, -4.1],
            lookAtEnd: [3.2, 1.4, -1.5],
            fovStart: 56,
            fovEnd: 40,
            rollDeg: -3.5,
            mood: 'action',
            fx: 'slam',
            actorPose: 'sterling_slam'
          },
          {
            id: 'cr-vault-2',
            level: 2,
            durationMs: 4800,
            speaker: 'Evelyn Torres',
            speakerRole: jur === 'CA' ? 'South County Superior Court Clerk' : 'Canal Township Justice Court Clerk',
            dialogue:
              jur === 'CA'
                ? 'Wait until Sterling steps out... Both Mateo’s sworn Book Safe Declaration and the PC § 1054.1 / SSVF audit are on the archive tables. Hit both with your UV scanner!'
                : 'Look at the archive tables—Claire’s Dec 17 retaliation email header and PI Nathaniel Brooks’s March 10 TPO stalking packet are right there. Scan both with UV light!',
            camStart: [2.2, 1.5, -1.2],
            camEnd: [-0.4, 1.58, -2.5],
            lookAtStart: [0, 1.45, -5.2],
            lookAtEnd: [0, 1.55, -5.2],
            fovStart: 44,
            fovEnd: 35,
            rollDeg: 2,
            mood: 'tense',
            fx: 'heartbeat'
          }
        ]
      },
      courtroom_entry: {
        id: 'courtroom_entry',
        title: 'Pretrial, Bench & Jury Call · Dept. 402',
        chapterLabel: 'ACT III · CRIMINAL TRIAL',
        shots: [
          {
            id: 'cr-court-1',
            level: 3,
            durationMs: 4500,
            speaker: 'Hon. Catherine Vance',
            speakerRole: courtLabel,
            dialogue: `Calling ${campaign.title}. We proceed through Pretrial Motions, Bench Evidentiary Gatekeeping, and Final Verdict determination. State your objections on the record.`,
            camStart: [0, 4.3, 4.5],
            camEnd: [0, 2.25, -2.4],
            lookAtStart: [0, 3.2, -7.8],
            lookAtEnd: [0, 1.95, -6.2],
            fovStart: 54,
            fovEnd: 38,
            rollDeg: 0,
            mood: 'tense',
            fx: 'gavel',
            actorPose: 'judge_gavel'
          },
          {
            id: 'cr-court-2',
            level: 3,
            durationMs: 4600,
            speaker: prosecutorTitle,
            speakerRole: 'State Prosecutor',
            dialogue:
              jur === 'CA'
                ? 'Twelve Santa Clara jurors are seated, Your Honor. Holloway swore Cruz consented casually—a pro per defendant won’t beat five weapon & creek counts!'
                : 'Even without the BWC video link or EXIF data, Your Honor, the State demands a Domestic Battery conviction today in Canal Township!',
            camStart: [-4.0, 2.2, 0.2],
            camEnd: [1.3, 1.6, -0.3],
            lookAtStart: [-6.8, 1.5, -2.0],
            lookAtEnd: [3.1, 1.55, -2.3],
            fovStart: 46,
            fovEnd: 34,
            rollDeg: -4.0,
            mood: 'action',
            fx: 'heartbeat'
          },
          {
            id: 'cr-court-3',
            level: 3,
            durationMs: 4200,
            speaker: clientName,
            speakerRole: 'Pro Per Defendant',
            dialogue:
              jur === 'CA'
                ? 'Pit Thorne’s pat-search against Holloway under § 1538.5, hammer the unlogged book safe under Trombetta, and prove found-property innocence under Morales!'
                : 'Exclude the unproduced BWC testimony under NRS 174.235, strike the EXIF-less photos, invoke Crawford, and cross-examine with Defense Exhibits A, B & C!',
            camStart: [1.5, 1.6, 1.2],
            camEnd: [0, 2.6, 3.8],
            lookAtStart: [-6.8, 1.5, -1.8],
            lookAtEnd: [0, 1.5, -4.5],
            fovStart: 40,
            fovEnd: 56,
            rollDeg: 0,
            mood: 'tense',
            fx: 'uv_flash'
          }
        ]
      },
      outro_victory: {
        id: 'outro_victory',
        title: 'Not Guilty · Charges Dismissed',
        chapterLabel: 'EPILOGUE · ACQUITTAL',
        shots: [
          {
            id: 'cr-vic-1',
            level: 3,
            durationMs: 4800,
            speaker: 'Hon. Catherine Vance',
            speakerRole: courtLabel,
            dialogue:
              jur === 'CA'
                ? `Search fruits suppressed under PC § 1538.5, Trombetta chain sanctions entered, dried creek bars FG § 5652, and the 12-person Jury acquits ${clientName} on all counts!`
                : `Unproduced BWC testimony excluded under NRS 174.235, EXIF-less photos stricken under NRS 52.015, and retaliation impeachment acquits ${clientName} — Case DISMISSED!`,
            camStart: [2.2, 1.9, -1.4],
            camEnd: [0, 2.2, -2.2],
            lookAtStart: [-6.8, 1.5, -2.0],
            lookAtEnd: [0, 1.9, -6.2],
            fovStart: 46,
            fovEnd: 36,
            rollDeg: 0,
            mood: 'triumph',
            fx: 'gavel',
            actorPose: 'judge_gavel'
          },
          {
            id: 'cr-vic-2',
            level: 3,
            durationMs: 5600,
            speaker: clientName,
            speakerRole: 'Honorably Discharged Veteran · Vindicated',
            dialogue:
              'Every contradiction, every missing log, every retaliatory message—laid bare on the record! My military honor and freedom stand intact today.',
            camStart: [-2.1, 1.4, -1.6],
            camEnd: [-4.8, 2.9, 2.4],
            lookAtStart: [-4.3, 1.5, -4.6],
            lookAtEnd: [0, 2.8, -6.8],
            fovStart: 36,
            fovEnd: 58,
            rollDeg: 0,
            mood: 'triumph',
            actorPose: 'victory_cheer'
          }
        ]
      },
      outro_defeat: {
        id: 'outro_defeat',
        title: 'Record Preserved · Appeal & Rehearing Ready',
        chapterLabel: 'EPILOGUE · RETRIAL READY',
        shots: [
          {
            id: 'cr-def-1',
            level: 3,
            durationMs: 4800,
            speaker: 'Hon. Catherine Vance',
            speakerRole: courtLabel,
            dialogue:
              'Without the authenticated UV exhibits anchoring your statutory objections and impeachment proof, the Court cannot grant dismissal on this record.',
            camStart: [0, 2.2, -1.8],
            camEnd: [0, 3.2, 3.8],
            lookAtStart: [0, 1.9, -6.2],
            lookAtEnd: [0, 1.5, -5.2],
            fovStart: 38,
            fovEnd: 54,
            rollDeg: 3,
            mood: 'sorrow',
            fx: 'gavel'
          },
          {
            id: 'cr-def-2',
            level: 3,
            durationMs: 5200,
            speaker: clientName,
            speakerRole: 'Veteran Defendant · Unbroken',
            dialogue:
              'Hold the line—return to Stage 1 and Stage 2, scan every patrol contradiction, book safe log, or TPO impeachment exhibit under UV light, and retake Dept. 402!',
            camStart: [-2.4, 1.4, -1.5],
            camEnd: [-1.4, 1.7, 1.2],
            lookAtStart: [-4.3, 1.5, -4.6],
            lookAtEnd: [-4.3, 1.6, -4.6],
            fovStart: 42,
            fovEnd: 35,
            rollDeg: -2,
            mood: 'tense',
            fx: 'heartbeat'
          }
        ]
      }
    };
  }

  // Civil Campaigns
  const clientName = jur === 'CA' ? 'Maya Lin' : 'Elena Vargas';
  const amount = jur === 'CA' ? '$9,450' : '$8,900';
  const landlord = jur === 'CA' ? 'Apex Harbor Properties' : 'Mojave Crest Holdings';
  const noticeTrap =
    jur === 'CA'
      ? 'an illegal 5-day summons trying to cheat AB 2347’s 10-court-day shield'
      : 'a backdated 7-day notice counting weekends against NRS 40.253';

  const boss1 = campaign.bosses[0];
  const boss2 = campaign.bosses[1];

  return {
    boss_alley: {
      id: 'boss_alley',
      title: `Alley Showdown: ${boss1?.name ?? 'Gatekeeper'}`,
      chapterLabel: 'ACT I BOSS · ALLEY GATE',
      shots: [
        {
          id: 'civ-ba-1',
          level: 1,
          durationMs: 4200,
          speaker: boss1?.name ?? 'Alley Enforcer',
          speakerRole: boss1?.title ?? 'Stage 1 Boss',
          dialogue: boss1?.introLine ?? 'You won’t take these alley files inside the courthouse!',
          camStart: [3.2, 1.35, -3.5],
          camEnd: [1.1, 1.55, -5.6],
          lookAtStart: [0, 1.4, -8.2],
          lookAtEnd: [0, 1.55, -8.2],
          fovStart: 56,
          fovEnd: 36,
          rollDeg: -4,
          mood: 'action',
          fx: 'slam',
          actorPose: 'boss_confront'
        },
        {
          id: 'civ-ba-2',
          level: 1,
          durationMs: 3600,
          speaker: 'Pro Se Advocate',
          speakerRole: 'Player · UV Scanner Ready',
          dialogue: 'The statutory clock and UV ink don’t lie. Step aside—we are taking this straight to the Vault!',
          camStart: [-1.4, 1.45, -5.0],
          camEnd: [0.6, 1.65, -4.4],
          lookAtStart: [0, 1.5, -8.2],
          lookAtEnd: [0, 1.55, -8.2],
          fovStart: 42,
          fovEnd: 48,
          rollDeg: 2,
          mood: 'tense',
          fx: 'uv_flash',
          actorPose: 'player_hero_pose'
        }
      ]
    },
    boss_vault: {
      id: 'boss_vault',
      title: `Vault Showdown: ${boss2?.name ?? 'Vault Boss'}`,
      chapterLabel: 'ACT II BOSS · RECORDS VAULT',
      shots: [
        {
          id: 'civ-bv-1',
          level: 2,
          durationMs: 4200,
          speaker: boss2?.name ?? 'Vault Boss',
          speakerRole: boss2?.title ?? 'Stage 2 Boss',
          dialogue: boss2?.introLine ?? 'Nobody takes the Master Exhibit packet past this vault!',
          camStart: [-2.8, 1.7, -1.8],
          camEnd: [0.8, 1.58, -4.1],
          lookAtStart: [2.5, 1.45, -6.5],
          lookAtEnd: [2.5, 1.55, -6.5],
          fovStart: 52,
          fovEnd: 35,
          rollDeg: 3.5,
          mood: 'action',
          fx: 'slam',
          actorPose: 'boss_confront'
        }
      ]
    },
    intro: {
      id: 'intro',
      title: jur === 'CA' ? 'Midnight at Harbor Alley' : 'Shadows Over Mojave Crest',
      chapterLabel: 'ACT I · PROLOGUE',
      shots: [
        {
          id: 'intro-1',
          level: 1,
          durationMs: 5200,
          speaker: 'Narrator',
          speakerRole: jur === 'CA' ? 'San Diego · 11:48 PM' : 'Las Vegas · 11:52 PM',
          dialogue: `Rain hammered the alley outside the Legal Aid door. Somewhere behind that brick corner, ${landlord} had already set the trap—${noticeTrap}.`,
          camStart: [4.2, 0.85, 8.2],
          camEnd: [-1.4, 1.35, 3.2],
          lookAtStart: [-5.5, 2.6, -3.5],
          lookAtEnd: [-4.5, 1.4, -3.5],
          fovStart: 62,
          fovEnd: 46,
          rollDeg: -4,
          mood: 'tense',
          fx: 'lightning',
          actorPose: 'prowler_post'
        },
        {
          id: 'intro-2',
          level: 1,
          durationMs: 5400,
          speaker: clientName,
          speakerRole: 'Pro Se Litigant · Desperate',
          dialogue: `They taped this eviction notice in the dark and froze ${amount} of everything I saved. Every lawyer I called wanted three grand up front just to read the file...`,
          camStart: [-4.1, 1.45, 0.4],
          camEnd: [-2.85, 1.58, -0.35],
          lookAtStart: [-2.2, 1.45, -1.8],
          lookAtEnd: [-2.2, 1.62, -1.8],
          fovStart: 44,
          fovEnd: 34,
          rollDeg: 2.5,
          mood: 'sorrow',
          fx: 'heartbeat',
          actorPose: 'client_plea'
        },
        {
          id: 'intro-3',
          level: 1,
          durationMs: 5000,
          speaker: clientName,
          speakerRole: 'Pro Se Litigant · Determined',
          dialogue:
            'If they lock those doors before Friday, we lose our home. Grab your UV scanner—check the door notice and the alley bins. We fight this pro se tonight!',
          camStart: [-1.2, 1.2, -0.2],
          camEnd: [0.0, 1.85, 4.8],
          lookAtStart: [-2.2, 1.55, -1.8],
          lookAtEnd: [0, 1.4, -3.8],
          fovStart: 38,
          fovEnd: 58,
          rollDeg: 0,
          mood: 'action',
          fx: 'lightning'
        }
      ]
    },
    vault_ambush: {
      id: 'vault_ambush',
      title: 'Ambush in the Records Vault',
      chapterLabel: 'ACT II · COURTHOUSE VAULT',
      shots: [
        {
          id: 'vault-1',
          level: 2,
          durationMs: 4400,
          speaker: 'Victor Sterling, Esq.',
          speakerRole: 'Opposing Counsel',
          dialogue:
            jur === 'CA'
              ? 'Clerk! Put this 62-day Summary Judgment packet on Judge Vance’s calendar now. No self-represented tenant knows AB 2049 changed the clock!'
              : 'Clerk! Stamp this lockout order today. Nobody in Justice Court reads NRS 40.253 judicial-day math closely enough to stop us!',
          camStart: [-5.2, 2.2, 3.8],
          camEnd: [1.6, 1.65, -0.6],
          lookAtStart: [0, 1.4, -4.1],
          lookAtEnd: [3.2, 1.4, -1.5],
          fovStart: 56,
          fovEnd: 40,
          rollDeg: -3.5,
          mood: 'action',
          fx: 'slam',
          actorPose: 'sterling_slam'
        },
        {
          id: 'vault-2',
          level: 2,
          durationMs: 4800,
          speaker: 'Evelyn Torres',
          speakerRole: 'Senior Filing Clerk',
          dialogue:
            'Wait until he walks away... Look at what he tried to bury in the archive drawers. Scan the service logs with your UV light—your case depends on those two exhibits!',
          camStart: [2.2, 1.5, -1.2],
          camEnd: [-0.4, 1.58, -2.5],
          lookAtStart: [0, 1.45, -5.2],
          lookAtEnd: [0, 1.55, -5.2],
          fovStart: 44,
          fovEnd: 35,
          rollDeg: 2,
          mood: 'tense',
          fx: 'heartbeat'
        }
      ]
    },
    courtroom_entry: {
      id: 'courtroom_entry',
      title: 'All Rise in Department 402',
      chapterLabel: 'ACT III · TRIAL SHOWDOWN',
      shots: [
        {
          id: 'court-1',
          level: 3,
          durationMs: 4500,
          speaker: 'Hon. Catherine Vance',
          speakerRole: 'Presiding Judge · Dept. 402',
          dialogue: `Calling ${campaign.title}. This court will tolerate no ambush tactics—both sides will prove every fact on the record.`,
          camStart: [0, 4.3, 4.5],
          camEnd: [0, 2.25, -2.4],
          lookAtStart: [0, 3.2, -7.8],
          lookAtEnd: [0, 1.95, -6.2],
          fovStart: 54,
          fovEnd: 38,
          rollDeg: 0,
          mood: 'tense',
          fx: 'gavel',
          actorPose: 'judge_gavel'
        },
        {
          id: 'court-2',
          level: 3,
          durationMs: 4600,
          speaker: 'Victor Sterling, Esq.',
          speakerRole: 'Opposing Counsel',
          dialogue:
            'Let’s make this fast, Your Honor. A pro se litigant standing at counsel table won’t survive five minutes of evidentiary objections!',
          camStart: [-1.5, 1.5, 1.2],
          camEnd: [1.3, 1.6, -0.3],
          lookAtStart: [3.1, 1.4, -2.3],
          lookAtEnd: [3.1, 1.55, -2.3],
          fovStart: 42,
          fovEnd: 33,
          rollDeg: -4.5,
          mood: 'action',
          fx: 'heartbeat'
        },
        {
          id: 'court-3',
          level: 3,
          durationMs: 4200,
          speaker: clientName,
          speakerRole: 'Pro Se Litigant',
          dialogue:
            'Stay sharp—watch his exact claims, hit the right objection before the timer runs out, and slam our UV-verified exhibits onto the record!',
          camStart: [1.5, 1.6, 1.2],
          camEnd: [0, 2.6, 3.8],
          lookAtStart: [-3.1, 1.3, -1.4],
          lookAtEnd: [0, 1.5, -4.5],
          fovStart: 40,
          fovEnd: 56,
          rollDeg: 0,
          mood: 'tense',
          fx: 'uv_flash'
        }
      ]
    },
    outro_victory: {
      id: 'outro_victory',
      title: 'Judgment Entered · Justice Delivered',
      chapterLabel: 'EPILOGUE · VICTORY',
      shots: [
        {
          id: 'vic-1',
          level: 3,
          durationMs: 4800,
          speaker: 'Hon. Catherine Vance',
          speakerRole: 'Presiding Judge · Dept. 402',
          dialogue:
            jur === 'CA'
              ? `Judgment for ${clientName}! Defective service is quashed under AB 2347, the 62-day MSJ violates AB 2049, and full restitution plus Civ. Code § 1950.5 penalties are ordered!`
              : `Judgment for ${clientName}! The Tenant Affidavit stays eviction under NRS 40.253, and full ${amount} restitution plus NRS 118A.242 damages are hereby ordered!`,
          camStart: [2.2, 1.9, -1.4],
          camEnd: [0, 2.2, -2.2],
          lookAtStart: [3.1, 1.4, -2.3],
          lookAtEnd: [0, 1.9, -6.2],
          fovStart: 46,
          fovEnd: 36,
          rollDeg: 0,
          mood: 'triumph',
          fx: 'gavel',
          actorPose: 'judge_gavel'
        },
        {
          id: 'vic-2',
          level: 3,
          durationMs: 5600,
          speaker: clientName,
          speakerRole: 'Pro Se Litigant · Vindicated',
          dialogue:
            'We actually did it... My family keeps our home, our savings are coming back, and Sterling’s fraud is exposed on the permanent record. Thank you for standing with me!',
          camStart: [-2.1, 1.4, -1.6],
          camEnd: [-4.8, 2.9, 2.4],
          lookAtStart: [-4.3, 1.5, -4.6],
          lookAtEnd: [0, 2.8, -6.8],
          fovStart: 36,
          fovEnd: 58,
          rollDeg: 0,
          mood: 'triumph',
          actorPose: 'victory_cheer'
        }
      ]
    },
    outro_defeat: {
      id: 'outro_defeat',
      title: 'A Setback — Not the End',
      chapterLabel: 'EPILOGUE · RETRIAL READY',
      shots: [
        {
          id: 'def-1',
          level: 3,
          durationMs: 4800,
          speaker: 'Hon. Catherine Vance',
          speakerRole: 'Presiding Judge · Dept. 402',
          dialogue:
            'Key objections were overruled or left unsupported by authenticated exhibits. The Court must deny relief without prejudice on this record.',
          camStart: [0, 2.2, -1.8],
          camEnd: [0, 3.2, 3.8],
          lookAtStart: [0, 1.9, -6.2],
          lookAtEnd: [0, 1.5, -5.2],
          fovStart: 38,
          fovEnd: 54,
          rollDeg: 3,
          mood: 'sorrow',
          fx: 'gavel'
        },
        {
          id: 'def-2',
          level: 3,
          durationMs: 5200,
          speaker: clientName,
          speakerRole: 'Pro Se Litigant · Unbroken',
          dialogue:
            'It hurts—watching them walk out smiling. But we aren’t beaten yet. Let’s gather every missing UV exhibit in the Alley and Vault, sharpen our brief, and demand a rehearing!',
          camStart: [-2.4, 1.4, -1.5],
          camEnd: [-1.4, 1.7, 1.2],
          lookAtStart: [-4.3, 1.5, -4.6],
          lookAtEnd: [-4.3, 1.6, -4.6],
          fovStart: 42,
          fovEnd: 35,
          rollDeg: -2,
          mood: 'tense',
          fx: 'heartbeat'
        }
      ]
    }
  };
}
