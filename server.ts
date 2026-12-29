import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface StatutoryAnchor {
  id: string;
  caseName: string;
  citation: string;
  court: string;
  dateFiled: string;
  snippet: string;
  url: string;
  jurisdiction: 'CA' | 'NV';
  practiceArea: 'civil' | 'criminal';
  keywords: string[];
}

const STATUTORY_ANCHORS: StatutoryAnchor[] = [
  {
    id: 'anchor-ca-ab2347',
    caseName: 'Cal. Code Civ. Proc. § 1167 (AB 2347 Unlawful Detainer Answer)',
    citation: 'Cal. CCP § 1167',
    court: 'California Legislature · Effective Jan 1, 2025',
    dateFiled: '2025-01-01',
    snippet:
      'Extends the tenant deadline to file an Answer (Form UD-105) or responsive motion in Unlawful Detainer actions from 5 court days to 10 court days after service of summons.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CCP&sectionNum=1167.',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    keywords: ['ab 2347', '1167', 'unlawful detainer', 'eviction', '10 court days', 'ud-105']
  },
  {
    id: 'anchor-ca-ab2049',
    caseName: 'Cal. Code Civ. Proc. § 437c (AB 2049 Summary Judgment Notice)',
    citation: 'Cal. CCP § 437c',
    court: 'California Legislature · Effective Jan 1, 2025',
    dateFiled: '2025-01-01',
    snippet:
      'Requires at least 81 calendar days notice before a Motion for Summary Judgment hearing, with opposition due 20 days before hearing and reply 11 days before hearing.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CCP&sectionNum=437c.',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    keywords: ['ab 2049', '437c', 'summary judgment', 'msj', '81 days']
  },
  {
    id: 'anchor-ca-1950',
    caseName: 'Granberry v. Islay Investments / Cal. Civ. Code § 1950.5',
    citation: '9 Cal.4th 738 · Civ. Code § 1950.5',
    court: 'Supreme Court of California',
    dateFiled: '1995-03-06',
    snippet:
      'Governs residential security deposit accounting within 21 calendar days of surrender of premises and statutory bad-faith damages up to twice the deposit amount.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=1950.5.',
    jurisdiction: 'CA',
    practiceArea: 'civil',
    keywords: ['deposit', '1950.5', 'granberry', '21 days', 'bad faith']
  },
  {
    id: 'anchor-nv-40-253',
    caseName: 'Nev. Rev. Stat. § 40.253 (Summary Eviction & Tenant Affidavit)',
    citation: 'NRS 40.253',
    court: 'Nevada Legislature · Justice Courts',
    dateFiled: '2023-07-01',
    snippet:
      'Requires 7 judicial days notice to pay rent or quit; timely filing of a Tenant Affidavit in Justice Court stays automatic summary eviction until a hearing is held.',
    url: 'https://www.leg.state.nv.us/NRS/NRS-040.html#NRS040Sec253',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    keywords: ['40.253', 'nevada', 'summary eviction', '7-day', 'affidavit', 'pay or quit']
  },
  {
    id: 'anchor-nv-118a',
    caseName: 'Nev. Rev. Stat. § 118A.242 & NRS 73.010',
    citation: 'NRS 118A.242 · NRS 73.010',
    court: 'Nevada Justice Court · Small Claims ($10,000)',
    dateFiled: '2023-07-01',
    snippet:
      'Mandates itemized security deposit accounting within 30 calendar days of termination of tenancy; Justice Court Small Claims hears disputes up to $10,000.',
    url: 'https://www.leg.state.nv.us/NRS/NRS-118A.html#NRS118ASec242',
    jurisdiction: 'NV',
    practiceArea: 'civil',
    keywords: ['118a.242', '73.010', 'deposit', 'small claims', '10000', 'nevada']
  },
  {
    id: 'anchor-ca-pc-1538-5',
    caseName: 'Cal. Penal Code § 1538.5 (Motion to Suppress Search & Seizure)',
    citation: 'Cal. Penal Code § 1538.5',
    court: 'Superior Court of California · Criminal Division',
    dateFiled: '2025-01-01',
    snippet:
      'Governs pretrial motions to suppress unlawfully seized evidence in misdemeanor and felony Superior Court proceedings; requires 10 court days notice before hearing.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=1538.5.',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    keywords: ['1538.5', 'suppress', 'criminal', 'fourth amendment', 'search', 'superior court', 'pretrial']
  },
  {
    id: 'anchor-ca-pc-1382',
    caseName: 'Cal. Penal Code §§ 859b & 1382 (Prelim & Speedy Trial)',
    citation: 'Cal. Penal Code §§ 859b, 1382',
    court: 'Superior Court of California · Bench & Jury',
    dateFiled: '2025-01-01',
    snippet:
      'Mandates 10-court-day felony preliminary hearing if in custody (60 days out), 30/45-day misdemeanor speedy trial, and 60-day felony trial deadline unless waived.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=1382.',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    keywords: ['1382', '859b', 'speedy trial', 'prelim', 'criminal', 'jury', 'bench', 'superior court']
  },
  {
    id: 'anchor-ca-pc-1054',
    caseName: 'Cal. Penal Code § 1054.1, Trombetta & Brady v. Maryland',
    citation: 'Cal. Penal Code § 1054.1 · 373 U.S. 83',
    court: 'Superior Court of California · Criminal Discovery',
    dateFiled: '1963-05-13',
    snippet:
      'Compels prosecution disclosure of exculpatory Brady evidence, bodycam recordings, and witness statements at least 30 days prior to trial, and protects physical preservation under Trombetta.',
    url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PEN&sectionNum=1054.1.',
    jurisdiction: 'CA',
    practiceArea: 'criminal',
    keywords: ['brady', '1054.1', 'trombetta', 'morales', 'discovery', 'criminal', 'exculpatory', 'bodycam']
  },
  {
    id: 'anchor-nv-nrs-171-196',
    caseName: 'Nev. NRS 171.196, NRS 4.370(3) & NRS 200.485 (Justice Court Criminal)',
    citation: 'NRS 171.196 · NRS 4.370(3) · NRS 200.485',
    court: 'Nevada Justice Court · Prelim & Misdemeanor Bench / Andersen Jury',
    dateFiled: '2023-07-01',
    snippet:
      'Grants Justice Court misdemeanor trial jurisdiction (including Andersen domestic battery jury protection) and requires felony preliminary examinations within 15 days before District Court bind-over.',
    url: 'https://www.leg.state.nv.us/NRS/NRS-171.html#NRS171Sec196',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    keywords: ['171.196', '4.370', '200.485', 'andersen', 'justice court', 'preliminary hearing', 'misdemeanor', 'bench', 'criminal', 'nevada']
  },
  {
    id: 'anchor-nv-nrs-178-556',
    caseName: 'Nev. NRS 178.556, NRS 179.085, NRS 174.235 & NRS 50.085',
    citation: 'NRS 178.556 · NRS 179.085 · NRS 174.235 · NRS 50.085',
    court: 'Nevada District & Justice Courts · Pretrial, Bench & Jury',
    dateFiled: '2023-07-01',
    snippet:
      'Enforces 60-day speedy trial cutoff, pretrial suppression of unlawful searches, mandatory BWC/Brady disclosure (NRS 174.235 / NRS 289.830), EXIF foundation (NRS 52.015), and bias impeachment (NRS 50.085).',
    url: 'https://www.leg.state.nv.us/NRS/NRS-178.html#NRS178Sec556',
    jurisdiction: 'NV',
    practiceArea: 'criminal',
    keywords: ['178.556', '179.085', '174.235', '289.830', '50.085', '50.155', '52.015', '175.021', 'district court', 'jury', 'speedy trial', 'suppress', 'criminal']
  }
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.get('/api/legal-search', async (req, res) => {
    const query = String(req.query.q || '').trim();
    const jurisdiction = String(req.query.jurisdiction || 'ALL').toUpperCase();
    const practiceArea = String(req.query.practiceArea || 'ALL').toLowerCase();

    const hits: Array<{
      id: string;
      caseName: string;
      citation: string;
      court: string;
      dateFiled: string;
      snippet: string;
      url: string;
      source: 'CourtListener' | 'Statutory Index';
    }> = [];

    // 1. Query CourtListener public REST search endpoint scoped strictly to active jurisdiction
    if (query) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const courtFilter = jurisdiction === 'CA' ? '&court=cal+calctapp' : jurisdiction === 'NV' ? '&court=nev' : '';
        const url = `https://www.courtlistener.com/api/rest/v4/search/?q=${encodeURIComponent(query)}&type=o${courtFilter}`;
        const resp = await fetch(url, {
          headers: { Accept: 'application/json', 'User-Agent': 'JurisNoirSimulation/1.0' },
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (resp.ok) {
          const data = (await resp.json()) as {
            results?: Array<{
              cluster_id?: number;
              caseName?: string;
              citation?: string[];
              court?: string;
              dateFiled?: string;
              snippet?: string;
              absolute_url?: string;
            }>;
          };
          const results = data.results || [];
          for (const r of results.slice(0, 5)) {
            const courtStr = r.court || '';
            if (jurisdiction === 'CA' && /nevada|\bnev\b/i.test(courtStr)) continue;
            if (jurisdiction === 'NV' && /california|\bcal\b/i.test(courtStr)) continue;
            hits.push({
              id: `cl-${r.cluster_id || Math.random().toString(36).slice(2)}`,
              caseName: r.caseName || 'Reported Judicial Opinion',
              citation: (r.citation && r.citation[0]) || 'CourtListener Opinion',
              court: courtStr || 'Appellate Court',
              dateFiled: r.dateFiled || 'Reported',
              snippet: (r.snippet || '').replace(/<[^>]+>/g, '').slice(0, 260) || 'View full opinion record on CourtListener.',
              url: r.absolute_url ? `https://www.courtlistener.com${r.absolute_url}` : 'https://www.courtlistener.com/',
              source: 'CourtListener'
            });
          }
        }
      } catch {
        // External endpoint timed out or requires token; fall through to statutory index
      }
    }

    // 2. Include matching verified CA/NV statutory anchors filtered by jurisdiction AND practiceArea
    const qLower = query.toLowerCase();
    const matchedAnchors = STATUTORY_ANCHORS.filter((a) => {
      if (jurisdiction !== 'ALL' && a.jurisdiction !== jurisdiction) return false;
      if (practiceArea !== 'all' && a.practiceArea !== practiceArea) return false;
      if (!qLower) return true;
      return (
        a.caseName.toLowerCase().includes(qLower) ||
        a.citation.toLowerCase().includes(qLower) ||
        a.snippet.toLowerCase().includes(qLower) ||
        a.keywords.some((kw) => qLower.includes(kw) || kw.includes(qLower))
      );
    });

    for (const a of matchedAnchors) {
      hits.push({
        id: a.id,
        caseName: a.caseName,
        citation: a.citation,
        court: a.court,
        dateFiled: a.dateFiled,
        snippet: a.snippet,
        url: a.url,
        source: 'Statutory Index'
      });
    }

    res.json({ hits });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
