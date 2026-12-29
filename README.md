# Juris Noir: Pro Se Trial Simulation

> **A late-2000s PS2 / GameCube-styled 3D stealth-investigation and courtroom trial game** where you operate as a self-represented (*pro se*) legal operative—infiltrating guarded crime scenes and courthouse vaults, decoding UV forensic clues, neutralizing patrols from the shadows, defeating statutory gatekeeper bosses, and arguing real California & Nevada procedure in Department 402.

---

## Game Summary

**Juris Noir** blends *Splinter Cell*-inspired shadow stealth with *Ace Attorney*-style courtroom combat across **4 full campaigns** spanning California and Nevada Civil & Criminal law:

1. **CA Civil — *Lin v. Apex Harbor Properties*** (`25-UD-04819-CA`): Unlawful Detainer 10-court-day defense (AB 2347), 81-day Summary Judgment bar (AB 2049), and $9,450 deposit restitution (Civ. Code § 1950.5).
2. **CA Criminal — *People v. Mateo Cruz*** (`F2600922`): Pretrial PC § 1538.5 Fourth Amendment suppression, *Trombetta*/*Brady* chain-of-custody sanctions, *People v. Morales* found-property defense, and a 12-person Superior Court jury trial.
3. **NV Civil — *Vargas v. Mojave Crest Holdings*** (`25-JC-09114-NV`): Nevada NRS 40.253 judicial-day counting, Tenant Affidavit lockout bar, NRS 118A.242 30-day deposit mandate, and NRS 73.010 Small Claims ($10k cap).
4. **NV Criminal — *State of Nevada v. Dante Reyes*** (`25-CR-430-3F`): Canal Township Justice Court domestic battery defense, NRS 174.235 withheld BWC exclusion, EXIF foundation challenges (NRS 52.015), *Crawford* hearsay bar, and *Andersen* jury protection.

### Core Gameplay Loop
- **Stage 1 (Midnight Alley / Trailhead)** & **Stage 2 (Courthouse Records Vault)**:
  - Stay in dark cover (`SHADOW` exposure < 35%) or hide inside **Shadow Booths & Archive Alcoves** (`Space` / `A`) to avoid patrolling guards and sweeping security cameras.
  - Scan scenes with **Forensic UV Tri-Focal Goggles** (`V` / `Y`) to reveal hidden ink on exhibits and decode **2-digit UV Clue fragments**.
  - Solve each stage's **Security Keypad / Statutory Combination Safe**, defeat the **Stage Gatekeeper Boss** in timed legal counter-strikes, and unlock the next stage.
  - Track guards, cover, checkpoints, and objectives on your live **OPSAT Tactical Minimap**.
- **Stage 3 (Department 402 Trial Showdown)**:
  - Optional Pretrial Fourth Amendment **Motion to Suppress** hearing (Criminal tracks).
  - Real-time timed courtroom battle against **Victor Sterling, Esq.**: match the controlling legal objection with your UV-verified exhibits to shatter Sterling's **Final Boss Armor** and win judgment or acquittal.
- **Case Dossier & Tools** (`Tab` / `Menu`): Built-in Statutory Index, Procedural Deadline Calculator, Document Analyzer, and **PDF Legal Brief Exporter**.

---

## One-Click Setup & Install (Recommended)

### macOS
1. Clone or download this repository:
   ```bash
   git clone https://github.com/jawknee5/Juris-Noir.git
   cd Juris-Noir
   ```
2. Double-click **`install-mac.command`** in Finder (if macOS asks for permission, right-click → **Open**).
3. The wizard automatically checks/installs Node.js, installs dependencies, builds the game, creates a **`Juris Noir.command`** shortcut on your **Desktop**, and offers to launch immediately.

### Windows
1. Clone or download this repository:
   ```bat
   git clone https://github.com/jawknee5/Juris-Noir.git
   cd Juris-Noir
   ```
2. Double-click **`install-windows.bat`** in File Explorer.
3. The wizard checks/installs Node.js (via `winget` if needed), installs dependencies, builds the game, creates a **`Juris Noir`** shortcut on your **Desktop**, and prompts to launch.

---

## Manual CLI / Docker Run

### Node.js (Local)
```bash
npm install --legacy-peer-deps
npm run dev
```
Open **http://localhost:3000** in your browser.

### Docker Compose
```bash
docker compose up --build
```
Open **http://localhost:3000** in your browser.

---

## Controls (Keyboard & Xbox Controller)

| Action | Keyboard / Mouse | Xbox Controller |
| :--- | :--- | :--- |
| **Move** | `W` `A` `S` `D` | Left Stick |
| **Look / Orbit Camera** | `Arrow Keys` or Drag Canvas | Right Stick |
| **Interact / Hide / Silent Takedown** | `Space` (when close) or Click | `A` |
| **Directional Dodge Roll** | `Space` + `W`/`A`/`S`/`D` | `B` |
| **Coin Decoy Lure** | `G` | `X` |
| **UV Tri-Focal Goggles (Night Vision)** | `V` | `Y` |
| **OPSAT Sonar (Patrol Cones)** | `X` | `LB` |
| **EMP / UV Strobe (Stun & Cameras)** | `⌘ Cmd` | `RB` |
| **Tactical Mag-Lite** | `F` | `LT` |
| **Sprint** | `Shift` (Hold) | `RT` (Hold) |
| **Stealth Crouch** | `C` | `L3` (Left Stick Click) |
| **3rd-Person / 1st-Person Camera** | `Q` | `R3` (Right Stick Click) |
| **Case Dossier / Briefs** | `Tab` | `Menu / Start` |
| **Reset Camera** | Dock Button | `View / Back` |

> **Educational Simulation Notice:** Juris Noir is an interactive educational simulation covering California and Nevada civil and criminal procedure. It does not constitute legal advice.
