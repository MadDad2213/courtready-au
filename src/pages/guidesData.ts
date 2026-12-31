import type { NavTabId } from '../site/navTabs';

export type GuideStageId = 'start' | 'evidence' | 'filing' | 'safety';

export interface GuideStage {
  id: GuideStageId;
  order: number;
  label: string;
  shortLabel: string;
  description: string;
}

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
}

export interface GuideArticle {
  slug: string;
  title: string;
  metaDescription: string;
  lastReviewed: string;
  order: number;
  stage: GuideStageId;
  readTime: string;
  disclaimer: string;
  targetTab: NavTabId;
  ctaLabel: string;
  summary: string;
  relatedSlugs: readonly string[];
  sections: GuideSection[];
}

export const GUIDE_STAGES: readonly GuideStage[] = [
  {
    id: 'start',
    order: 1,
    label: 'Stage 1: Getting Started & Support',
    shortLabel: '1. Getting Started',
    description: 'Check funding, legal support, and your overall preparation checklist before touching files.',
  },
  {
    id: 'evidence',
    order: 2,
    label: 'Stage 2: Organising & Protecting Evidence',
    shortLabel: '2. Evidence & Privacy',
    description: 'Build a date-ordered chronology, flag restricted material, redact personal details, and map references.',
  },
  {
    id: 'filing',
    order: 3,
    label: 'Stage 3: Formatting & Filing on ComCourts',
    shortLabel: '3. Formatting & Filing',
    description: 'Label annexures, generate an index, verify Rule 5.08 caps, and split PDFs under 30 MB.',
  },
  {
    id: 'safety',
    order: 4,
    label: 'Stage 4: Hearing Day & Ongoing Safety',
    shortLabel: '4. Hearing & Safety',
    description: 'Save encrypted offline backups, keep deadlines current, and use Quick Exit safely.',
  },
];

const DEFAULT_GUIDE_DISCLAIMER =
  'Document organisation information only — not legal advice and not affiliated with the FCFCOA or any court.';

export const GUIDE_ARTICLES: readonly GuideArticle[] = [
  {
    slug: 'legal-aid-vs-self-funding',
    title: 'Legal Aid vs self-funding: tracking costs & fees',
    metaDescription:
      'Overview of Legal Aid, s 102NA cross-examination scheme referrals, court fee exemptions, and tracking outlays locally in CourtReady AU.',
    lastReviewed: '2026-12-26',
    order: 1,
    stage: 'start',
    readTime: '4 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'ledger',
    ctaLabel: 'Open Costs Ledger',
    summary:
      'Whether you are applying for Legal Aid, checking fee-exemption eligibility, or self-funding while self-represented, keeping an accurate timeline of filing fees, service costs, and disbursements helps from day one.',
    relatedSlugs: ['first-time-self-representing-checklist', 'encrypted-backups-quick-exit-safety'],
    sections: [
      {
        id: 'support-options',
        heading: 'Support options to check early',
        paragraphs: [
          'Before assuming you must fund everything yourself, check whether state/territory Legal Aid, Community Legal Centres, or court fee exemptions apply to your situation.',
        ],
        bullets: [
          'Legal Aid & Duty Lawyers: state/territory Legal Aid commissions assess means and merit; duty lawyers can often assist with urgent mentions.',
          'Section 102NA family violence cross-examination scheme: if final Intervention/Protection Orders or specific family violence circumstances apply, flag them early so s 102NA orders or Legal Aid scheme referrals can be addressed before trial.',
          'Court fee exemptions or reductions: ComCourts allows fee exemption or financial hardship applications for filing fees — check current FCFCOA fee guidelines.',
        ],
      },
      {
        id: 'local-record',
        heading: 'Keeping a private local record of costs',
        paragraphs: [
          'In All Tools -> Ledger, you can log filing fees, process server invoices, mediation fees, and time spent — stored 100% locally in your browser with zero uploads.',
        ],
        bullets: [
          'Record the date, payee, AUD amount, and linked exhibit or receipt reference for every outlay.',
          'Separate court filing fees from legal advice invoices and out-of-pocket disbursements so totals stay clear.',
          'Export a clean CSV or encrypted backup before clearing your browser data or switching devices.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Tracking costs after the fact makes it easy to miss receipts or fee-exemption deadlines.',
        ],
        bullets: [
          'Waiting until the week of a hearing to request a fee exemption or s 102NA referral.',
          'Uploading invoices containing bank details or personal addresses to cloud spreadsheets on shared devices.',
        ],
      },
    ],
  },
  {
    slug: 'first-time-self-representing-checklist',
    title: 'First-time representing yourself checklist',
    metaDescription:
      'A calm, practical checklist for self-represented litigants preparing documents, a chronology, and hearing notes for Australian family court.',
    lastReviewed: '2026-12-26',
    order: 2,
    stage: 'start',
    readTime: '5 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'prep',
    ctaLabel: 'Open Hearing Prep Mode',
    summary:
      'Representing yourself is stressful enough without hunting through folders during a mention or interim hearing. Follow this sequence to get your paperwork, key dates, and hearing notes in order calmly.',
    relatedSlugs: ['legal-aid-vs-self-funding', 'build-a-court-chronology', 'encrypted-backups-quick-exit-safety'],
    sections: [
      {
        id: 'before-deadline',
        heading: 'Before your filing deadline',
        paragraphs: [
          'Work through your documents in small steps rather than leaving formatting to the night before.',
        ],
        bullets: [
          'Gather key communications, receipts, and orders into one local folder and drop them into CourtReady AU.',
          'Build a plain date-ordered Chronology so your affidavit and oral summary stay consistent.',
          'Check for Harman undertaking / restricted documents (e.g. subpoenaed material or Child Impact Reports) and redact sensitive personal details locally if appropriate.',
          'Run the Portal tab checks for Rule 5.08 limits, forbidden filename characters, and <= 30 MB part splitting.',
        ],
      },
      {
        id: 'hearing-day',
        heading: 'Before you walk into court (or join by video)',
        paragraphs: [
          'Switch to All Tools -> Prep Mode to pin your most important exhibits with short one-line reminders, and check off your hearing-day readiness list.',
        ],
        bullets: [
          'Keep your Index of Annexures and pinned exhibit page numbers handy.',
          'Export an encrypted local backup (.json) or save a copy of your final PDF parts onto your device so you are never relying on an internet connection in court.',
          'Check your state/territory crisis and duty lawyer contacts on the Support page if you need urgent help on the day.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'A clear, short bundle is always easier for a Registrar or Judge to read than a massive unsorted dump.',
        ],
        bullets: [
          'Leaving PDF merging and ComCourts size checks until the filing cut-off hour.',
          'Including emotional commentary in your index or annexure titles instead of plain document descriptions.',
        ],
      },
    ],
  },
  {
    slug: 'build-a-court-chronology',
    title: 'How to build a clear, date-ordered chronology',
    metaDescription:
      'Step-by-step guide to creating a neutral, date-ordered family law chronology linked to your exhibits in CourtReady AU.',
    lastReviewed: '2026-12-26',
    order: 3,
    stage: 'evidence',
    readTime: '4 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'chronology',
    ctaLabel: 'Open Chronology Builder',
    summary:
      'A chronology turns months or years of emails, orders, and events into a single date-ordered timeline. Keeping it factual and linked to exhibit codes helps you draft a consistent affidavit and answer questions cleanly in court.',
    relatedSlugs: ['first-time-self-representing-checklist', 'cross-reference-affidavit-annexures'],
    sections: [
      {
        id: 'what-belongs',
        heading: 'What to include in each entry',
        paragraphs: [
          'Every row should capture one verifiable event in neutral, plain English.',
        ],
        bullets: [
          'Exact date (or clearly marked approximate date when unknown) formatted consistently.',
          'Short factual summary stating what happened, who was involved, and any order or agreement affected.',
          'Direct link to the supporting exhibit code or document filename so you can prove the event immediately.',
        ],
      },
      {
        id: 'using-chronology-tab',
        heading: 'Building it locally in CourtReady AU',
        paragraphs: [
          'Open All Tools -> Chronology to add, sort, and tag events right inside your browser with zero uploads.',
        ],
        bullets: [
          'Start with court orders, filing dates, and key parenting or financial milestones to form the backbone.',
          'Add supporting communications, invoices, or reports next, keeping dates in chronological order.',
          'Filter by category or search keywords when drafting specific paragraphs of your affidavit.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Treat your chronology as a quick-reference map, not a second affidavit.',
        ],
        bullets: [
          'Adding long arguments, opinions, or speculation instead of short verifiable facts.',
          'Copying dates from memory instead of checking the underlying PDF or message timestamp.',
        ],
      },
    ],
  },
  {
    slug: 'harman-undertaking-restricted-documents',
    title: 'Harman undertaking & restricted documents',
    metaDescription:
      'Plain-English guide to identifying restricted family court records, subpoenaed material, Child Impact Reports, and Harman undertaking risks before bundling.',
    lastReviewed: '2026-12-26',
    order: 4,
    stage: 'evidence',
    readTime: '4 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'law',
    ctaLabel: 'Open Law Reference',
    summary:
      'Not every document in your folder can be freely attached, shared, or reused. Subpoenaed records, Child Impact Reports, and certain protection/agency documents carry strict confidentiality and Harman undertaking rules.',
    relatedSlugs: ['redact-sensitive-details-locally', 'fcfcoa-rule-5-08-limits'],
    sections: [
      {
        id: 'what-to-flag',
        heading: 'Common restricted documents to check before bundling',
        paragraphs: [
          'CourtReady AU automatically scans filenames for common restricted terms and asks you to confirm before exporting a bundle.',
        ],
        bullets: [
          'Subpoenaed material and documents produced under compulsion or disclosure (subject to the implied Harman undertaking).',
          'Child Impact Reports, Family Reports, and Section 67Z / child protection notifications.',
          'Records subject to publication restrictions under Part XIVB of the Family Law Act (formerly s 121).',
          'Private audio or video recordings captured without consent — check state/territory surveillance device laws before relying on them.',
        ],
      },
      {
        id: 'how-to-handle',
        heading: 'What to do if a document is flagged',
        paragraphs: [
          'Pause before exporting and verify how the document may lawfully be used in your proceeding.',
        ],
        bullets: [
          'Keep flagged items out of general annexure packs unless court rules or leave expressly permit attachment.',
          'Confirm the warning prompt in CourtReady AU only after you have checked the restriction.',
          'Review the relevant statutory summary in All Tools -> Law Library or ask a duty lawyer / Legal Aid.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Breaching confidentiality or publication restrictions can have serious legal consequences.',
        ],
        bullets: [
          'Assuming you can email, publish, or annex subpoenaed records from another case without leave of the Court.',
          'Sharing identifying details of proceedings online or on social media.',
        ],
        callout:
          'When in doubt about whether a document is restricted or confidential, leave it out of your draft bundle and seek independent legal advice.',
      },
    ],
  },
  {
    slug: 'redact-sensitive-details-locally',
    title: 'How to redact sensitive personal details locally',
    metaDescription:
      'Learn how to detect and redact phone numbers, emails, bank details, and addresses on-device without uploading family law PDFs.',
    lastReviewed: '2026-12-26',
    order: 5,
    stage: 'evidence',
    readTime: '3 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'bundle',
    ctaLabel: 'Open Bundle Builder',
    summary:
      'Before exporting exhibits, you may need to mask sensitive personal information such as bank account numbers, Medicare/TFN numbers, or private contact details. Redacting locally keeps the original unredacted file off the internet.',
    relatedSlugs: ['harman-undertaking-restricted-documents', 'how-to-label-annexures'],
    sections: [
      {
        id: 'when-to-redact',
        heading: 'What to check before redacting',
        paragraphs: [
          'Only redact details that are genuinely sensitive and not required to prove a fact in issue.',
        ],
        bullets: [
          'Keep dates, amounts, sender/recipient names, and context visible where they matter to your case.',
          'Look out for private phone numbers, home addresses, bank BSB/account numbers, TFNs, and Medicare numbers.',
          'Check whether court orders or rules require an unredacted copy to be provided to the Court or other party.',
        ],
      },
      {
        id: 'redacting-on-device',
        heading: 'How to redact safely inside CourtReady AU',
        paragraphs: [
          'CourtReady AU runs PII detection and visual redaction entirely inside your browser so nothing leaves your device.',
        ],
        bullets: [
          'Open your exhibit in Bundle Builder and launch the Redaction tool.',
          'Review any flagged sensitive details and draw redaction boxes over the exact areas to cover.',
          'Save the redacted copy and preview the exported PDF to confirm the hidden text cannot still be read or copied underneath.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Drawing a black rectangle in a basic PDF viewer does not always remove the underlying text.',
        ],
        bullets: [
          'Leaving selectable text underneath a dark highlight or annotation layer.',
          'Overwriting your only original copy — keep your unredacted originals safely backed up separately.',
        ],
      },
    ],
  },
  {
    slug: 'cross-reference-affidavit-annexures',
    title: 'Cross-referencing affidavit paragraphs to annexures',
    metaDescription:
      'Keep your affidavit paragraphs, annexure codes, and bundle page numbers aligned using the local Cross-Reference tool in CourtReady AU.',
    lastReviewed: '2026-12-26',
    order: 6,
    stage: 'evidence',
    readTime: '3 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'crossref',
    ctaLabel: 'Open Cross-Reference',
    summary:
      'If your affidavit mentions "Annexure EX-4" but the exhibit moved to EX-5 after you reordered files, the reader loses the trail. Cross-referencing catches mismatches before you file.',
    relatedSlugs: ['build-a-court-chronology', 'how-to-label-annexures'],
    sections: [
      {
        id: 'why-crossref-matters',
        heading: 'Why mismatched references slow down hearings',
        paragraphs: [
          'Registrars and Judges read dozens of files a week. Every paragraph that cites an annexure should point cleanly to the exact label and page range in your bundle.',
        ],
        bullets: [
          'Catch orphan exhibits that are attached in your bundle but never mentioned in your affidavit.',
          'Catch broken references where your affidavit cites an annexure code you later renamed or excluded.',
          'Spot duplicate citations or missing page ranges after splitting a bundle into parts.',
        ],
      },
      {
        id: 'how-to-check',
        heading: 'Checking links in All Tools -> Cross-Ref',
        paragraphs: [
          'Use the Cross-Reference tab once your draft exhibit order is stable, and re-check after any reordering.',
        ],
        bullets: [
          'Link each key claim or affidavit paragraph to its supporting annexure code.',
          'Confirm every included annexure serves a clear purpose — remove or exclude unused items to stay under Rule 5.08 limits.',
          'Update references whenever you split, remove, or reorder exhibits.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-label-annexures',
    title: 'How to label annexures & build an index',
    metaDescription:
      'How to label family law annexures clearly, add an Index of Annexures, paginate consecutively, and include PDF bookmarks for FCFCOA filings.',
    lastReviewed: '2026-12-26',
    order: 7,
    stage: 'filing',
    readTime: '3 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'bundle',
    ctaLabel: 'Open Bundle Builder',
    summary:
      'Clear labelling makes it easy for a Registrar or Judge to find the exact page you refer to in your affidavit. Every annexure should have a consistent code, sequential page numbers, and an index entry.',
    relatedSlugs: ['cross-reference-affidavit-annexures', 'fcfcoa-rule-5-08-limits'],
    sections: [
      {
        id: 'labelling-basics',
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
        id: 'automatic-index',
        heading: 'Generating cover page, index & bookmarks automatically',
        paragraphs: [
          'In the Bundle tab, enter your Court Name, File Number, Parties, and Deponent once. CourtReady AU stamps each page, generates a formatted Index of Annexures, and embeds clickable PDF bookmarks for every exhibit.',
        ],
        bullets: [
          'Use plain descriptive titles like "Email from School — 14 Mar 2026" instead of vague names like "IMG_4821".',
          'Export the annexure index as CSV if you also want to paste a clean table into your draft documents.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Inconsistent numbering is one of the fastest ways to confuse a hearing bench.',
        ],
        bullets: [
          'Using "&" or apostrophes in exhibit filenames before uploading to ComCourts.',
          'Resetting page numbers to 1 inside each annexure instead of numbering consecutively across the bundle.',
        ],
      },
    ],
  },
  {
    slug: 'fcfcoa-rule-5-08-limits',
    title: 'FCFCOA Rule 5.08 page & annexure limits',
    metaDescription:
      'Plain-English guide to FCFCOA (Family Law) Rules 2021 r 5.08 affidavit page limits and annexure caps for Division 1 and Division 2 interim applications.',
    lastReviewed: '2026-12-26',
    order: 8,
    stage: 'filing',
    readTime: '4 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'portal',
    ctaLabel: 'Run Rule 5.08 Checks',
    summary:
      'Under rule 5.08 of the Federal Circuit and Family Court of Australia (Family Law) Rules 2021, interim and interlocutory affidavits have strict page and annexure limits unless the Court grants leave or an exemption applies.',
    relatedSlugs: ['how-to-label-annexures', 'split-pdf-30mb-comcourts', 'harman-undertaking-restricted-documents'],
    sections: [
      {
        id: 'division-limits',
        heading: 'Division 1 vs Division 2 limits at a glance',
        paragraphs: [
          'Always check which Division your matter is in before finalising your interim affidavit and bundle.',
        ],
        bullets: [
          'Division 1: maximum 25 pages for the affidavit body and maximum 10 annexures.',
          'Division 2: maximum 10 pages for the affidavit body and maximum 5 annexures.',
          'Needlessly repetitive, scandalous, or oppressive annexures can also be struck out under the rules — keep every annexure directly tied to a fact in your affidavit.',
        ],
      },
      {
        id: 'checking-before-filing',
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
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Check whether your Division or current court orders set a different limit before assuming the defaults apply.',
        ],
        bullets: [
          'Exceeding the annexure cap without leave from the Court.',
          'Attaching entire multi-year message exports when only a few relevant pages are cited.',
        ],
      },
    ],
  },
  {
    slug: 'split-pdf-30mb-comcourts',
    title: 'How to split a PDF under 30MB for ComCourts',
    metaDescription:
      'Step-by-step guide to splitting oversized family law PDF bundles under 30 MB for the Commonwealth Courts Portal (ComCourts) without uploading private files.',
    lastReviewed: '2026-12-26',
    order: 9,
    stage: 'filing',
    readTime: '3 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'portal',
    ctaLabel: 'Open Portal & 30MB Splitter',
    summary:
      'The Commonwealth Courts Portal (ComCourts) rejects individual PDF uploads larger than 30 MB, as well as filenames with "&" or apostrophes and PDF Portfolios. Here is how to prepare and split your bundle cleanly on your own device.',
    relatedSlugs: ['fcfcoa-rule-5-08-limits', 'encrypted-backups-quick-exit-safety'],
    sections: [
      {
        id: 'why-rejected',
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
        id: 'split-locally',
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
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Always open every exported part before uploading it to ComCourts.',
        ],
        bullets: [
          'Using free online PDF compressors or splitters that upload private family court files to third-party servers.',
          'Forgetting to check that the final part is readable and under 30 MB after page stamping and bookmarks are added.',
        ],
      },
    ],
  },
  {
    slug: 'encrypted-backups-quick-exit-safety',
    title: 'Encrypted backups, offline copies & Quick Exit safety',
    metaDescription:
      'Protect your family law bundle with password-encrypted local backups, offline PWA access, and Quick Exit safety features in CourtReady AU.',
    lastReviewed: '2026-12-26',
    order: 10,
    stage: 'safety',
    readTime: '3 min read',
    disclaimer: DEFAULT_GUIDE_DISCLAIMER,
    targetTab: 'reminders',
    ctaLabel: 'Open Reminders & Backups',
    summary:
      'Because CourtReady AU stores everything locally in your browser with zero cloud sync, saving an encrypted backup protects your work if you clear browser data or change devices — and Quick Exit helps you leave sensitive pages quickly.',
    relatedSlugs: ['first-time-self-representing-checklist', 'legal-aid-vs-self-funding'],
    sections: [
      {
        id: 'encrypted-backups',
        heading: 'Creating password-encrypted local backups',
        paragraphs: [
          'An encrypted backup saves your matter details, chronology, ledger entries, hearing prep pins, and saved law references into a single local file protected with your passphrase.',
        ],
        bullets: [
          'Use a strong passphrase you will remember — CourtReady AU cannot reset or recover it because nothing is stored on a server.',
          'Save your backup file in a private location such as an encrypted USB drive or personal folder.',
          'Make a fresh backup after major milestones, like finalising a chronology or exporting a filed bundle.',
        ],
      },
      {
        id: 'offline-and-quick-exit',
        heading: 'Offline use and Quick Exit safety',
        paragraphs: [
          'CourtReady AU is an installable offline PWA, so you can keep working and reviewing your final PDF parts even with Wi-Fi off.',
        ],
        bullets: [
          'Install CourtReady AU from your browser menu if you want quick access without opening a search tab.',
          'Use the Quick Exit button at the top of any page to navigate away immediately. In the app you can also press Esc twice quickly.',
          'Note that Quick Exit cannot erase your browser history or prevent device monitoring — check the eSafety / safety tips on the Support page if you are concerned about a shared device.',
        ],
      },
      {
        id: 'common-mistakes',
        heading: 'Common mistakes to avoid',
        paragraphs: [
          'Local-first privacy means you control your data, including keeping a copy safe.',
        ],
        bullets: [
          'Clearing site data or using private/incognito browsing without exporting a backup first.',
          'Storing an unencrypted copy of sensitive files on a shared computer or cloud account.',
        ],
      },
    ],
  },
];

export function getGuidesInOrder(): readonly GuideArticle[] {
  return [...GUIDE_ARTICLES].sort((a, b) => a.order - b.order);
}

export function getGuideNeighbors(slug: string): {
  prev?: GuideArticle;
  next?: GuideArticle;
} {
  const ordered = getGuidesInOrder();
  const index = ordered.findIndex((g) => g.slug === slug);
  if (index === -1) return {};
  return {
    prev: index > 0 ? ordered[index - 1] : undefined,
    next: index < ordered.length - 1 ? ordered[index + 1] : undefined,
  };
}

export function filterGuides(
  stage: GuideStageId | 'all',
  query: string,
): readonly GuideArticle[] {
  const ordered = getGuidesInOrder();
  const trimmed = query.trim().toLowerCase();
  return ordered.filter((guide) => {
    if (stage !== 'all' && guide.stage !== stage) return false;
    if (!trimmed) return true;
    const haystack = [
      guide.title,
      guide.summary,
      guide.metaDescription,
      ...guide.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])]),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(trimmed);
  });
}
