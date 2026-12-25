import type { NavTabId } from '../site/navTabs';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  metaDescription: string;
  readTime: string;
  lastReviewed: string;
  disclaimer: string;
  targetTab: NavTabId;
  ctaLabel: string;
  summary: string;
  sections: GuideSection[];
}

const DEFAULT_GUIDE_DISCLAIMER =
  'Document organisation information only — not legal advice and not affiliated with the FCFCOA or any court.';

export const GUIDE_ARTICLES: readonly GuideArticle[] = [
  {
    slug: 'split-pdf-30mb-comcourts',
    title: 'How to split a PDF under 30MB for ComCourts',
    metaDescription:
      'Step-by-step guide to splitting oversized family law PDF bundles under 30 MB for the Commonwealth Courts Portal (ComCourts) without uploading private files.',
    readTime: '3 min read',
    lastReviewed: '2026-12-22',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'portal',
    ctaLabel: 'Open Portal & 30MB Splitter',
    summary:
      'The Commonwealth Courts Portal (ComCourts) rejects individual PDF uploads larger than 30 MB, as well as filenames with "&" or apostrophes and PDF Portfolios. Here is how to prepare and split your bundle cleanly on your own device.',
    sections: [
      {
        heading: 'Why ComCourts rejects large or bundled PDFs',
        paragraphs: [
          'Even if your documents are properly ordered, ComCourts enforces strict technical upload checks before accepting a filing.',
        ],
        bullets: [
          '30 MB per-file cap: any single PDF over 30 MB is rejected at upload.',
          'Forbidden filename characters: avoid "&" and "\'" in both your File Number and exhibit filenames.',
          'No PDF Portfolios or password protection: flatten or export standard PDFs rather than wrapping attachments inside a PDF Portfolio.',
        ],
      },
      {
        heading: 'How to split cleanly in CourtReady AU (zero uploads)',
        paragraphs: [
          'Instead of uploading sensitive family documents to an online PDF splitter, CourtReady AU splits your merged bundle into numbered parts locally in your browser.',
        ],
        bullets: [
          'Add your exhibits in Bundle Builder and set your exhibit prefix and order.',
          'Open the Portal tab and run the built-in ComCourts readiness check to spot "&", apostrophes, encrypted PDFs, or oversized files.',
          'Set the Smart Split limit to 30 MB (or 20–25 MB for extra safety margin) and click Export Merged PDF. CourtReady AU outputs sequential parts (Part 1 of N, Part 2 of N) with clean page numbering.',
        ],
      },
    ],
  },
  {
    slug: 'fcfcoa-rule-5-08-limits',
    title: 'FCFCOA Rule 5.08 page & annexure limits',
    metaDescription:
      'Plain-English guide to FCFCOA (Family Law) Rules 2021 r 5.08 affidavit page limits and annexure caps for Division 1 and Division 2 interim applications.',
    readTime: '4 min read',
    lastReviewed: '2026-12-22',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'portal',
    ctaLabel: 'Run Rule 5.08 Checks',
    summary:
      'Under rule 5.08 of the Federal Circuit and Family Court of Australia (Family Law) Rules 2021, interim and interlocutory affidavits have strict page and annexure limits unless the Court grants leave or an exemption applies.',
    sections: [
      {
        heading: 'Division 1 vs Division 2 limits at a glance',
        paragraphs: [
          'Always check which Division your matter is in before finalising your interim affidavit and bundle:',
        ],
        bullets: [
          'Division 1: maximum 25 pages for the affidavit body and maximum 10 annexures.',
          'Division 2: maximum 10 pages for the affidavit body and maximum 5 annexures.',
          'Needlessly repetitive, scandalous, or oppressive annexures can also be struck out under the rules — keep every annexure directly tied to a fact in your affidavit.',
        ],
      },
      {
        heading: 'How to check your bundle before filing',
        paragraphs: [
          'CourtReady AU lets you select Division 1 or Division 2 in the Portal tab and automatically flags if your included annexure count or estimated pages exceed the Rule 5.08 cap.',
        ],
        bullets: [
          'Mark duplicate or non-essential exhibits as Excluded instead of deleting them if you might need them later.',
          'Check for duplicate SHA-256 file hashes so you do not accidentally burn an annexure slot on the same document twice.',
          'Confirm any restricted-material flags (such as Child Impact Reports or subpoenaed records) before exporting.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-label-annexures',
    title: 'How to label annexures & build an index',
    metaDescription:
      'How to label family law annexures clearly, add an Index of Annexures, paginate consecutively, and include PDF bookmarks for FCFCOA filings.',
    readTime: '3 min read',
    lastReviewed: '2026-12-22',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'bundle',
    ctaLabel: 'Open Bundle Builder',
    summary:
      'Clear labelling makes it easy for a Registrar or Judge to find the exact page you refer to in your affidavit. Every annexure should have a consistent code, sequential page numbers, and an index entry.',
    sections: [
      {
        heading: 'Standard annexure labelling basics',
        paragraphs: [
          'Choose one consistent prefix (such as "EX" or your initials) and number your annexures in the exact order they are referred to in your affidavit.',
        ],
        bullets: [
          'Use sequential codes like EX-1, EX-2, EX-3 (or alphabetical codes if preferred).',
          'Paginate the entire bundle consecutively so page numbers match your Index of Annexures.',
          'Include an Annexure Certificate where required, signed by an authorised witness (such as a JP or Australian Legal Practitioner) identifying the annexure and deponent.',
        ],
      },
      {
        heading: 'Generating cover page, index & bookmarks automatically',
        paragraphs: [
          'In the Bundle tab, enter your Court Name, File Number, Parties, and Deponent once. CourtReady AU stamps each page, generates a formatted Index of Annexures, and embeds clickable PDF bookmarks for every exhibit.',
        ],
      },
    ],
  },
  {
    slug: 'first-time-self-representing-checklist',
    title: 'First-time representing yourself checklist',
    metaDescription:
      'A calm, practical checklist for self-represented litigants preparing documents, a chronology, and hearing notes for Australian family court.',
    readTime: '5 min read',
    lastReviewed: '2026-12-22',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'prep',
    ctaLabel: 'Open Hearing Prep Mode',
    summary:
      'Representing yourself is stressful enough without hunting through folders during a mention or interim hearing. Use this checklist to get your paperwork and key dates in order beforehand.',
    sections: [
      {
        heading: 'Before your filing deadline',
        paragraphs: [
          'Work through your documents in small steps rather than leaving formatting to the night before:',
        ],
        bullets: [
          'Gather key communications, receipts, and orders into one local folder and drop them into CourtReady AU.',
          'Build a plain date-ordered Chronology so your affidavit and oral summary stay consistent.',
          'Check for Harman undertaking / restricted documents (e.g. subpoenaed material or Child Impact Reports) and redact sensitive personal details locally if appropriate.',
          'Run the Portal tab checks for Rule 5.08 limits, forbidden filename characters, and <= 30 MB part splitting.',
        ],
      },
      {
        heading: 'Before you walk into court (or join by video)',
        paragraphs: [
          'Switch to All Tools -> Prep Mode to pin your most important exhibits with short one-line reminders, and check off your hearing-day readiness list.',
        ],
        bullets: [
          'Keep your Index of Annexures and pinned exhibit page numbers handy.',
          'Export an encrypted local backup (.json) or save a copy of your final PDF parts onto your device so you are never relying on an internet connection in court.',
        ],
      },
    ],
  },
  {
    slug: 'legal-aid-vs-self-funding',
    title: 'Legal Aid vs self-funding: tracking costs & fees',
    metaDescription:
      'Overview of Legal Aid, s 102NA cross-examination scheme referrals, court fee exemptions, and tracking outlays locally in CourtReady AU.',
    readTime: '4 min read',
    lastReviewed: '2026-12-22',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'ledger',
    ctaLabel: 'Open Costs Ledger',
    summary:
      'Whether you are applying for Legal Aid, checking fee-exemption eligibility, or self-funding while self-represented, keeping an accurate timeline of filing fees, service costs, and disbursements helps.',
    sections: [
      {
        heading: 'Support options to check early',
        paragraphs: [
          'Before assuming you must fund everything yourself, check whether state/territory Legal Aid, Community Legal Centres, or court fee exemptions apply to your situation:',
        ],
        bullets: [
          'Legal Aid & Duty Lawyers: state/territory Legal Aid commissions assess means and merit; duty lawyers can often assist with urgent mentions.',
          'Section 102NA family violence cross-examination scheme: if final Intervention/Protection Orders or specific family violence circumstances apply, flag them early so s 102NA orders or Legal Aid scheme referrals can be addressed before trial.',
          'Court fee exemptions or reductions: ComCourts allows fee exemption or financial hardship applications for filing fees — check current FCFCOA fee guidelines.',
        ],
      },
      {
        heading: 'Keeping a private local record of costs',
        paragraphs: [
          'In All Tools -> Ledger, you can log filing fees, process server invoices, mediation fees, and time spent — stored 100% locally in your browser with zero uploads.',
        ],
      },
    ],
  },
];
