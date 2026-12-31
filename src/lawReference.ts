export type JurisdictionCode =
  | 'Cth'
  | 'SA'
  | 'NSW'
  | 'VIC'
  | 'QLD'
  | 'WA'
  | 'TAS'
  | 'NT'
  | 'ACT';

export type LawCategory =
  | 'Family Law Act 1975'
  | 'FCFCOA Rules 2021'
  | 'Evidence Act 1995'
  | 'eFiling Technical Rules'
  | 'Family Violence & Orders'
  | 'Surveillance & Recording'
  | 'Child Protection'
  | 'Legal Profession & Conduct';

export interface JurisdictionMeta {
  code: JurisdictionCode;
  label: string;
  fullName: string;
  officialUrl: string;
  officialLabel: string;
  austliiUrl: string;
}

export interface LawReferenceEntry {
  id: string;
  jurisdiction: JurisdictionCode;
  category: LawCategory;
  citation: string;
  title: string;
  summary: string;
  checklist: string[];
  officialUrl?: string;
  officialLabel?: string;
}

export const JURISDICTIONS: JurisdictionMeta[] = [
  {
    code: 'Cth',
    label: 'Cth (Federal)',
    fullName: 'Commonwealth of Australia (FCFCOA)',
    officialUrl: 'https://www.legislation.gov.au/',
    officialLabel: 'legislation.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/cth/',
  },
  {
    code: 'SA',
    label: 'SA',
    fullName: 'South Australia',
    officialUrl: 'https://www.legislation.sa.gov.au/',
    officialLabel: 'legislation.sa.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/sa/',
  },
  {
    code: 'NSW',
    label: 'NSW',
    fullName: 'New South Wales',
    officialUrl: 'https://legislation.nsw.gov.au/',
    officialLabel: 'legislation.nsw.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/nsw/',
  },
  {
    code: 'VIC',
    label: 'VIC',
    fullName: 'Victoria',
    officialUrl: 'https://www.legislation.vic.gov.au/',
    officialLabel: 'legislation.vic.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/vic/',
  },
  {
    code: 'QLD',
    label: 'QLD',
    fullName: 'Queensland',
    officialUrl: 'https://www.legislation.qld.gov.au/',
    officialLabel: 'legislation.qld.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/qld/',
  },
  {
    code: 'WA',
    label: 'WA',
    fullName: 'Western Australia',
    officialUrl: 'https://www.legislation.wa.gov.au/',
    officialLabel: 'legislation.wa.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/wa/',
  },
  {
    code: 'TAS',
    label: 'TAS',
    fullName: 'Tasmania',
    officialUrl: 'https://www.legislation.tas.gov.au/',
    officialLabel: 'legislation.tas.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/tas/',
  },
  {
    code: 'NT',
    label: 'NT',
    fullName: 'Northern Territory',
    officialUrl: 'https://legislation.nt.gov.au/',
    officialLabel: 'legislation.nt.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/nt/',
  },
  {
    code: 'ACT',
    label: 'ACT',
    fullName: 'Australian Capital Territory',
    officialUrl: 'https://www.legislation.act.gov.au/',
    officialLabel: 'legislation.act.gov.au',
    austliiUrl: 'https://www.austlii.edu.au/au/legis/act/',
  },
];

export const LAW_REFERENCE_ENTRIES: LawReferenceEntry[] = [
  // =========================================================================
  // COMMONWEALTH — FAMILY LAW ACT 1975 (CTH)
  // =========================================================================
  {
    id: 'fla-s60cc',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 60CC',
    title: 'Determining What Is in a Child’s Best Interests',
    summary:
      'Sets out the core matters the Court must consider in parenting proceedings, with primary focus on safety and developmental, psychological, emotional, and cultural needs.',
    checklist: [
      'What arrangements promote the safety of the child and each person who has care of the child (including family violence, abuse, or neglect history).',
      'Any views expressed by the child, plus developmental, psychological, emotional, and cultural needs.',
      'Capacity of each proposed carer to provide for the child’s needs and benefit from relationships with parents/significant people where safe.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s60cc.html',
    officialLabel: 'View s 60CC on AustLII',
  },
  {
    id: 'fla-s60i',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 60I',
    title: 'Family Dispute Resolution (FDR) Certificate Requirement',
    summary:
      'Generally requires parties to attempt Family Dispute Resolution and obtain a s 60I certificate before filing a parenting application, unless an exception applies.',
    checklist: [
      'Include the valid s 60I certificate in your filing unless claiming an exception (e.g. urgency, family violence, child abuse, or inability to participate).',
      'If relying on an exception, ensure the supporting affidavit clearly addresses the statutory ground.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s60i.html',
    officialLabel: 'View s 60I on AustLII',
  },
  {
    id: 'fla-s61c-s61d',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 61C & s 61D',
    title: 'Parental Responsibility & Parenting Orders (Decision-Making)',
    summary:
      'Each parent retains parental responsibility under s 61C unless displaced by a parenting order (s 61D), including sole or joint decision-making for major long-term issues.',
    checklist: [
      'Under the 2023/2024 parenting reforms, there is no longer a presumption of "equal shared parental responsibility" (former s 61DA was repealed).',
      'Specify clearly whether orders sought are for joint or sole decision-making on major long-term issues (health, education, religion, name, living arrangements).',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s61c.html',
    officialLabel: 'View s 61C on AustLII',
  },
  {
    id: 'fla-s65daa',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 65DAA (Repealed Note)',
    title: 'Repeal of Mandatory Equal / Substantial & Significant Time Pathway',
    summary:
      'Note on current parenting framework: s 65DAA (and s 61DA) were repealed by the Family Law Amendment Act 2023 (commenced 6 May 2024). Time arrangements are now determined directly by s 60CC best-interests factors.',
    checklist: [
      'Do not rely on outdated templates citing a mandatory "equal time" or "substantial and significant time" statutory pathway under s 65DAA.',
      'Frame time proposals directly around child safety and s 60CC best-interests considerations.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s65daa.html',
    officialLabel: 'View s 65DAA on AustLII',
  },
  {
    id: 'fla-s67z',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 67Z',
    title: 'Notice of Child Abuse, Family Violence or Risk',
    summary:
      'Requires filing a prescribed Notice of Child Abuse, Family Violence or Risk where a party alleges abuse, family violence, or risk to a child.',
    checklist: [
      'Ensure any exhibits referenced in a Notice of Risk are accurately dated, labelled, and cross-referenced in the accompanying affidavit.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s67z.html',
    officialLabel: 'View s 67Z on AustLII',
  },
  {
    id: 'fla-s68r',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 68R',
    title: 'Power to Vary/Suspend State Family Violence Orders',
    summary:
      'Authorises a court exercising family law jurisdiction to revive, vary, discharge, or suspend a state/territory family violence order to the extent of inconsistency with a parenting order.',
    checklist: [
      'Annex a current copy of any state/territory Intervention or Apprehended Violence Order if inconsistency with proposed parenting orders is in issue.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s68r.html',
    officialLabel: 'View s 68R on AustLII',
  },
  {
    id: 'fla-s114q',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 114Q',
    title: 'Restriction on Publication of Proceedings (formerly s 121)',
    summary:
      'Prohibits communicating or publishing accounts of family law proceedings that identify a party, child, or witness (replaced former s 121).',
    checklist: [
      'Never publish, upload to third-party cloud tools, or share identifying court bundles outside authorised legal/court channels.',
      'Check filenames and exhibits for s 114Q / s 121 sensitivity before exporting.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s114q.html',
    officialLabel: 'View s 114Q on AustLII',
  },
  {
    id: 'fla-s102na',
    jurisdiction: 'Cth',
    category: 'Family Law Act 1975',
    citation: 'Family Law Act 1975 (Cth) s 102NA',
    title: 'Ban on Personal Cross-Examination in Family Violence Cases',
    summary:
      'Prohibits personal cross-examination between parties where specified family violence circumstances exist (e.g. convictions, final protection orders, or court direction), requiring legal representation (including via the s 102NA scheme).',
    checklist: [
      'Flag any final Intervention/Protection Orders or criminal family violence charges early so s 102NA orders or Legal Aid scheme referrals can be addressed before trial.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s102na.html',
    officialLabel: 'View s 102NA on AustLII',
  },

  // =========================================================================
  // COMMONWEALTH — FCFCOA (FAMILY LAW) RULES 2021
  // =========================================================================
  {
    id: 'rule-5-08',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 r 5.08',
    title: 'Interlocutory Affidavit & Annexure Limits',
    summary:
      'Limits the length of affidavits and number of annexures filed for interim/interlocutory applications unless leave is granted or an exemption applies.',
    checklist: [
      'Division 1: max 25 pages for the affidavit body and max 10 annexures.',
      'Division 2: max 10 pages for the affidavit body and max 5 annexures.',
      'Final hearings / trials or court-ordered exemptions: standard interlocutory caps do not apply.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    // Saved pins use these ids, so they stay the same when a citation is corrected
    id: 'rule-6-27',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 rr 6.04, 6.36',
    title: 'Use of Documents Obtained Under Subpoena / Disclosure',
    summary:
      'Unless the court gives permission, documents you get through disclosure or a subpoena can only be used for that case, and must not be shown to anyone else. You can share them with your lawyer (Harman undertaking).',
    checklist: [
      'Do not use subpoenaed or disclosed documents for collateral purposes (e.g. external complaints or media) without leave of the Court.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'rule-6-28',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 rr 6.37, 6.38',
    title: 'Inspection & Copying of Subpoenaed Material',
    summary:
      'Sets out when parties can inspect and copy subpoenaed documents, and how to object. An objection must be made in writing before the production date on the subpoena.',
    checklist: [
      'Child welfare, criminal, medical and police records can be inspected but not copied under this rule. Check before annexing one.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'rule-8-11',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 r 8.11',
    title: 'Restricted Reports & Confidential Documents',
    summary:
      'Covers family consultant reports, including child impact reports and family reports. The court decides who is given a copy.',
    checklist: [
      'Do not annex or redistribute restricted reports without court leave or express entitlement.',
      'Verify whether a document is marked restricted, sealed, or 16520048 before bundling.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'rule-8-15',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 r 8.15',
    title: 'Affidavit & Annexure Formatting',
    summary:
      'Sets formal requirements for annexures referred to in an affidavit so they can be identified unambiguously by the Court and parties.',
    checklist: [
      'Each annexure must be clearly labelled (e.g. "EX-1" or "JKL-A") and paginated consecutively.',
      'Include an Annexure Certificate signed by the witness (JP or Australian Legal Practitioner) identifying the annexure and deponent.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'rule-8-18',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'FCFCOA (Family Law) Rules 2021 r 8.18',
    title: 'Material That May Be Struck Out',
    summary:
      'Allows the court to strike out affidavit material that is inadmissible, unnecessary, irrelevant, too long, scandalous or argumentative, or gives opinions the person is not qualified to give.',
    checklist: [
      'Include only relevant, primary documents referred to in the affidavit.',
      'Avoid duplicating identical exhibits or padding bundles with commentary.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'rule-10-12',
    jurisdiction: 'Cth',
    category: 'FCFCOA Rules 2021',
    citation: 'Central Practice Direction: Family Law Case Management',
    title: 'Tender Bundles & Trial Books',
    summary:
      'The court’s standard trial directions ask each party to prepare a bundle of documents that are not annexed to an affidavit, in date order, with page numbers and an index. Follow the orders made in your own case.',
    checklist: [
      'Ensure your Index of Annexures / Tender Bundle matches exact page ranges and includes PDF bookmarks for navigation.',
    ],
    officialUrl: 'https://www.fcfcoa.gov.au/fl/pd/fam-cpd',
    officialLabel: 'View on fcfcoa.gov.au',
  },

  // =========================================================================
  // COMMONWEALTH — EVIDENCE ACT 1995 (CTH)
  // =========================================================================
  {
    id: 'ev-s55-s56',
    jurisdiction: 'Cth',
    category: 'Evidence Act 1995',
    citation: 'Evidence Act 1995 (Cth) ss 55–56',
    title: 'Relevance Threshold',
    summary:
      'Evidence is relevant if it could rationally affect (directly or indirectly) the assessment of the probability of the existence of a fact in issue. Irrelevant evidence is not admissible.',
    checklist: [
      'Every exhibit should tie directly to a fact in issue in your affidavit or orders sought.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/evd1995106/s55.html',
    officialLabel: 'View s 55 on AustLII',
  },
  {
    id: 'ev-s59-s69',
    jurisdiction: 'Cth',
    category: 'Evidence Act 1995',
    citation: 'Evidence Act 1995 (Cth) ss 59, 60 & 69',
    title: 'Hearsay Rule & Business Records Exception',
    summary:
      'Out-of-court representations are generally inadmissible to prove the truth of the asserted fact (s 59), subject to exceptions such as contemporaneous business records (s 69) or non-hearsay purpose (s 60).',
    checklist: [
      'Note that in Division 12A child-related proceedings (FLA s 69ZT), strict hearsay rules do not automatically apply unless the Court orders otherwise, though weight still matters.',
      'For financial/property or commercial exhibits, authentic business records (invoices, bank statements, school/medical records) fall under s 69.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/evd1995106/s59.html',
    officialLabel: 'View s 59 on AustLII',
  },
  {
    id: 'ev-s135-s138',
    jurisdiction: 'Cth',
    category: 'Evidence Act 1995',
    citation: 'Evidence Act 1995 (Cth) ss 135 & 138',
    title: 'Discretion to Exclude & Improperly Obtained Evidence',
    summary:
      'Section 135 allows exclusion where probative value is substantially outweighed by unfair prejudice or waste of time. Section 138 bars improperly/illegally obtained evidence (such as unlawful covert recordings) unless desirability outweighs impropriety.',
    checklist: [
      'Before annexing any audio/video recording or transcript, check the applicable state Surveillance/Listening Devices Act.',
      'Do not assume covert recordings will be admitted automatically.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/evd1995106/s135.html',
    officialLabel: 'View s 135 on AustLII',
  },

  // =========================================================================
  // COMMONWEALTH — EFILING TECHNICAL RULES
  // =========================================================================
  {
    id: 'efiling-size',
    jurisdiction: 'Cth',
    category: 'eFiling Technical Rules',
    citation: 'ComCourts Portal Cap',
    title: '30 MB File Size Limit',
    summary: 'The Commonwealth Courts Portal rejects individual PDF uploads larger than 30 MB.',
    checklist: [
      'Set Split Limit to 30 MB (or 20–25 MB for safety margin) before exporting multi-part bundles.',
      'Upload 00_Index.pdf plus Part_1.pdf, Part_2.pdf, etc. in sequence.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'efiling-names',
    jurisdiction: 'Cth',
    category: 'eFiling Technical Rules',
    citation: 'ComCourts Naming Rule',
    title: "Filename Restrictions (& and ')",
    summary:
      "Filenames containing ampersands (&) or apostrophes (') can cause Portal upload errors or rejections.",
    checklist: [
      'Remove apostrophes (\') and replace "&" with "and" in both File Number and exhibit filenames.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'efiling-portfolio',
    jurisdiction: 'Cth',
    category: 'eFiling Technical Rules',
    citation: 'ComCourts PDF Standard',
    title: 'No PDF Portfolios or Embedded Attachments',
    summary:
      'PDF Portfolios (/Collection) and PDFs with embedded file attachments are rejected by eFiling.',
    checklist: [
      'Flatten or export individual PDFs rather than wrapping them inside a PDF Portfolio.',
      'Prefer searchable/OCR text PDFs over unsearchable image-only scans where possible.',
    ],
    officialUrl: 'https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_reg/fcfcour2021130/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // SOUTH AUSTRALIA (SA)
  // =========================================================================
  {
    id: 'sa-fv',
    jurisdiction: 'SA',
    category: 'Family Violence & Orders',
    citation: 'Intervention Orders (Prevention of Abuse) Act 2009 (SA)',
    title: 'Intervention Orders & Breaches',
    summary:
      'Governs interim and final Intervention Orders in South Australia, police-issued orders, and variation/revocation applications.',
    checklist: [
      'Check for any interaction with FCFCOA parenting orders under Family Law Act s 68R.',
      'Annex certified copies of current orders and any SAPOL variation notices accurately.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/sa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'sa-surv',
    jurisdiction: 'SA',
    category: 'Surveillance & Recording',
    citation: 'Surveillance Devices Act 2016 (SA)',
    title: 'Listening, Optical & Tracking Device Restrictions',
    summary:
      'Prohibits recording private conversations or activities without consent of all principal parties, subject to narrow statutory exceptions (e.g. lawful interest).',
    checklist: [
      'Assess admissibility risk under Evidence Act s 138 before annexing any covert recording or transcript in SA.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/sa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'sa-cp',
    jurisdiction: 'SA',
    category: 'Child Protection',
    citation: 'Children and Young People (Safety) Act 2017 (SA)',
    title: 'Child Protection, DCP Notifications & Confidentiality',
    summary:
      'Governs Department for Child Protection (DCP) interventions, care and protection orders, and strict confidentiality around notifier identities.',
    checklist: [
      'Check whether DCP/subpoenaed files are subject to statutory non-disclosure or notifier-protection redactions.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/sa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'sa-lp',
    jurisdiction: 'SA',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Practitioners Act 1981 (SA) & Conduct Rules',
    title: 'Legal Profession Regulation, Costs & LPCC Complaints',
    summary:
      'Regulates South Australian legal practitioners, trust accounting, costs disclosure/adjudication, and professional conduct oversight via the Legal Profession Conduct Commissioner (LPCC).',
    checklist: [
      'Keep trust account statements, costs agreements, and itemised tax invoices indexed separately if costs or conduct issues arise.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/sa/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // NEW SOUTH WALES (NSW)
  // =========================================================================
  {
    id: 'nsw-fv',
    jurisdiction: 'NSW',
    category: 'Family Violence & Orders',
    citation: 'Crimes (Domestic and Personal Violence) Act 2007 (NSW)',
    title: 'Apprehended Domestic Violence Orders (ADVOs)',
    summary:
      'Governs provisional, interim, and final ADVOs/APVOs in NSW, mandatory orders, and variations.',
    checklist: [
      'Cross-check ADVO conditions against proposed FCFCOA parenting handover/communication orders (FLA s 68R).',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nsw/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nsw-surv',
    jurisdiction: 'NSW',
    category: 'Surveillance & Recording',
    citation: 'Surveillance Devices Act 2007 (NSW)',
    title: 'Prohibition on Recording Private Conversations',
    summary:
      'Makes it an offence to record a private conversation without consent of all principal parties unless a specific statutory exception (e.g. reasonably necessary to protect lawful interests) applies.',
    checklist: [
      'Verify consent and lawful-interest exceptions before relying on audio/video recordings.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nsw/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nsw-cp',
    jurisdiction: 'NSW',
    category: 'Child Protection',
    citation: 'Children and Young Persons (Care and Protection) Act 1998 (NSW)',
    title: 'DCJ Child Protection & Care Proceedings',
    summary:
      'Governs Department of Communities and Justice (DCJ) child protection powers, mandatory reporting, and Children’s Court care orders.',
    checklist: [
      'Note s 29 protection of mandatory reporter identity and Children’s Court non-publication rules.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nsw/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nsw-lp',
    jurisdiction: 'NSW',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Uniform Law (NSW) & Application Act 2014',
    title: 'Costs Disclosure, Billing & OLSC Oversight',
    summary:
      'Applies the Legal Profession Uniform Law in NSW covering costs disclosure, billing disputes, trust money, and complaints to the Office of the Legal Services Commissioner.',
    checklist: [
      'Retain costs agreements, itemised bills, and trust ledgers in chronological order.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nsw/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // VICTORIA (VIC)
  // =========================================================================
  {
    id: 'vic-fv',
    jurisdiction: 'VIC',
    category: 'Family Violence & Orders',
    citation: 'Family Violence Protection Act 2008 (VIC)',
    title: 'Family Violence Intervention Orders (FVIOs)',
    summary:
      'Governs Family Violence Safety Notices and interim/final FVIOs in Victoria, including children as affected family members.',
    checklist: [
      'Ensure FVIO exceptions (e.g. permitting contact pursuant to a Family Law Act order) are accurately reflected.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/vic/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'vic-surv',
    jurisdiction: 'VIC',
    category: 'Surveillance & Recording',
    citation: 'Surveillance Devices Act 1999 (VIC)',
    title: 'Participant Recording & Publication Limits',
    summary:
      'Victoria permits a party to a private conversation to record it in limited circumstances, but strictly restricts communicating or publishing that recording to others.',
    checklist: [
      'Distinguish between recording a conversation you are a party to and publishing/annexing it in proceedings.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/vic/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'vic-cp',
    jurisdiction: 'VIC',
    category: 'Child Protection',
    citation: 'Children, Youth and Families Act 2005 (VIC)',
    title: 'Child Protection & Children’s Court Orders',
    summary:
      'Governs Victorian DFFH Child Protection investigations, protection applications, and confidentiality of reports.',
    checklist: [
      'Check inspection/copying limits on DFFH subpoenaed records before bundling.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/vic/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'vic-lp',
    jurisdiction: 'VIC',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Uniform Law Application Act 2014 (VIC)',
    title: 'Uniform Law Costs & VLSB+C Regulation',
    summary:
      'Implements the Legal Profession Uniform Law in Victoria, overseen by the Victorian Legal Services Board and Commissioner.',
    checklist: [
      'Keep signed costs disclosures, invoices, and trust statements clearly dated.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/vic/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // QUEENSLAND (QLD)
  // =========================================================================
  {
    id: 'qld-fv',
    jurisdiction: 'QLD',
    category: 'Family Violence & Orders',
    citation: 'Domestic and Family Violence Protection Act 2012 (QLD)',
    title: 'Domestic Violence Orders (DVOs)',
    summary:
      'Governs Police Protection Notices, temporary protection orders, and final DVOs in Queensland.',
    checklist: [
      'Check s 78 interaction with Family Law Act orders and standard exceptions.',
    ],
    officialUrl: 'https://www.legislation.qld.gov.au/view/html/inforce/current/act-2012-005',
  },
  {
    id: 'qld-surv',
    jurisdiction: 'QLD',
    category: 'Surveillance & Recording',
    citation: 'Invasion of Privacy Act 1971 (QLD)',
    title: 'Listening Devices & Party Recording Rules',
    summary:
      'Governs use of listening devices in Queensland; generally permits a party to a conversation to record it, while restricting communication/publication in certain circumstances.',
    checklist: [
      'Review communication/publication restrictions (s 44–45) before distributing recordings.',
    ],
    officialUrl: 'https://www.legislation.qld.gov.au/view/html/inforce/current/act-1971-050',
  },
  {
    id: 'qld-cp',
    jurisdiction: 'QLD',
    category: 'Child Protection',
    citation: 'Child Protection Act 1999 (QLD)',
    title: 'Child Safety Orders & Notifier Confidentiality',
    summary:
      'Governs Queensland Child Safety investigations, assessment/protection orders, and strict confidentiality of notifier details.',
    checklist: [
      'Do not annex restricted Child Safety documents without leave or redaction compliance.',
    ],
    officialUrl: 'https://www.legislation.qld.gov.au/view/html/inforce/current/act-1999-010',
  },
  {
    id: 'qld-lp',
    jurisdiction: 'QLD',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Act 2007 (QLD)',
    title: 'Legal Costs, Trust Accounts & LSC',
    summary:
      'Regulates Queensland solicitors/barristers, itemised bills, costs assessments, and Legal Services Commission complaints.',
    checklist: [
      'Maintain itemised fee bills and trust account receipts in chronological order.',
    ],
    officialUrl: 'https://www.legislation.qld.gov.au/view/html/inforce/current/act-2007-024',
  },

  // =========================================================================
  // WESTERN AUSTRALIA (WA)
  // =========================================================================
  {
    id: 'wa-fv',
    jurisdiction: 'WA',
    category: 'Family Violence & Orders',
    citation: 'Restraining Orders Act 1997 (WA)',
    title: 'Family Violence Restraining Orders (FVROs)',
    summary:
      'Governs FVROs, VROs, and police orders in Western Australia (note WA also has its own Family Court of Western Australia).',
    checklist: [
      'Check whether proceedings are in the Family Court of WA (State/Federal parallel) and attach current FVRO terms.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/wa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'wa-surv',
    jurisdiction: 'WA',
    category: 'Surveillance & Recording',
    citation: 'Surveillance Devices Act 1998 (WA)',
    title: 'Listening & Optical Surveillance Restrictions',
    summary:
      'Prohibits recording private conversations or activities without consent unless a narrow statutory exception (e.g. lawful interest) applies.',
    checklist: [
      'Check s 5/s 6 consent and lawful-interest rules before relying on covert recordings.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/wa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'wa-cp',
    jurisdiction: 'WA',
    category: 'Child Protection',
    citation: 'Children and Community Services Act 2004 (WA)',
    title: 'Protection & Care Orders (WA)',
    summary:
      'Governs WA Department of Communities child protection interventions and confidentiality of reports.',
    checklist: [
      'Ensure any protection/care records are annexed only where permitted by Court order.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/wa/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'wa-lp',
    jurisdiction: 'WA',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Uniform Law Application Act 2022 (WA)',
    title: 'Uniform Law Costs & LPCC (WA)',
    summary:
      'Implements the Legal Profession Uniform Law in WA, covering costs disclosure, billing, and Legal Practice Board / LPCC oversight.',
    checklist: [
      'Preserve costs agreements, trust statements, and itemised invoices.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/wa/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // TASMANIA (TAS)
  // =========================================================================
  {
    id: 'tas-fv',
    jurisdiction: 'TAS',
    category: 'Family Violence & Orders',
    citation: 'Family Violence Act 2004 (TAS)',
    title: 'Police & Court Family Violence Orders (FVOs)',
    summary:
      'Governs Police Family Violence Orders (PFVOs) and Court FVOs in Tasmania.',
    checklist: [
      'Include current PFVO/FVO copies if relevant to parenting or s 102NA cross-examination.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/tas/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'tas-surv',
    jurisdiction: 'TAS',
    category: 'Surveillance & Recording',
    citation: 'Listening Devices Act 1991 (TAS)',
    title: 'Listening Device Restrictions',
    summary:
      'Prohibits recording private conversations without consent of all principal parties, subject to narrow statutory exceptions.',
    checklist: [
      'Verify consent and admissibility before annexing audio recordings or transcripts.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/tas/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'tas-cp',
    jurisdiction: 'TAS',
    category: 'Child Protection',
    citation: 'Children, Young Persons and Their Families Act 1997 (TAS)',
    title: 'Care & Protection Orders (TAS)',
    summary:
      'Governs child safety assessments, care and protection orders, and notifier confidentiality in Tasmania.',
    checklist: [
      'Check statutory restrictions on publishing or redistributing child safety records.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/tas/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'tas-lp',
    jurisdiction: 'TAS',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Act 2007 (TAS)',
    title: 'Costs, Trust Money & Legal Profession Board',
    summary:
      'Regulates Tasmanian legal practitioners, costs disclosure, and complaints to the Legal Profession Board of Tasmania.',
    checklist: [
      'Index costs disclosures, bills, and trust ledgers cleanly.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/tas/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // NORTHERN TERRITORY (NT)
  // =========================================================================
  {
    id: 'nt-fv',
    jurisdiction: 'NT',
    category: 'Family Violence & Orders',
    citation: 'Domestic and Family Violence Act 2007 (NT)',
    title: 'Domestic Violence Orders (DVOs)',
    summary:
      'Governs police and court DVOs in the Northern Territory, including national recognition.',
    checklist: [
      'Attach current DVO terms and note any inconsistency with proposed parenting orders.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nt/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nt-surv',
    jurisdiction: 'NT',
    category: 'Surveillance & Recording',
    citation: 'Surveillance Devices Act 2007 (NT)',
    title: 'Listening & Optical Device Restrictions',
    summary:
      'Restricts recording private conversations or activities without consent unless an exception applies.',
    checklist: [
      'Check consent and Evidence Act s 138 admissibility before bundling recordings.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nt/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nt-cp',
    jurisdiction: 'NT',
    category: 'Child Protection',
    citation: 'Care and Protection of Children Act 2007 (NT)',
    title: 'Child Protection & Mandatory Reporting (NT)',
    summary:
      'Governs Territory Families child protection orders, mandatory reporting, and confidentiality.',
    checklist: [
      'Protect reporter identities and verify subpoena inspection/copying rules.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nt/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'nt-lp',
    jurisdiction: 'NT',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Act 2006 (NT)',
    title: 'Costs, Trust Accounts & Law Society NT',
    summary:
      'Regulates NT legal practitioners, costs assessment, and disciplinary complaints.',
    checklist: [
      'Keep costs agreements and itemised tax invoices indexed.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/nt/consol_act/',
    officialLabel: 'View on AustLII',
  },

  // =========================================================================
  // AUSTRALIAN CAPITAL TERRITORY (ACT)
  // =========================================================================
  {
    id: 'act-fv',
    jurisdiction: 'ACT',
    category: 'Family Violence & Orders',
    citation: 'Family Violence Act 2016 (ACT)',
    title: 'Family Violence Orders (FVOs)',
    summary:
      'Governs after-hours, interim, and final Family Violence Orders in the ACT.',
    checklist: [
      'Ensure FVO terms and any FCFCOA parenting orders are reconciled.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/act/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'act-surv',
    jurisdiction: 'ACT',
    category: 'Surveillance & Recording',
    citation: 'Listening Devices Act 1992 (ACT)',
    title: 'Listening Device Restrictions',
    summary:
      'Prohibits recording private conversations without consent of all principal parties, subject to narrow statutory exceptions.',
    checklist: [
      'Check consent and Evidence Act s 138 discretion before relying on covert recordings.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/act/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'act-cp',
    jurisdiction: 'ACT',
    category: 'Child Protection',
    citation: 'Children and Young People Act 2008 (ACT)',
    title: 'Care & Protection Orders (ACT)',
    summary:
      'Governs ACT Child and Youth Protection Services, care and protection orders, and protected information.',
    checklist: [
      'Observe strict non-disclosure rules for protected child welfare information.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/act/consol_act/',
    officialLabel: 'View on AustLII',
  },
  {
    id: 'act-lp',
    jurisdiction: 'ACT',
    category: 'Legal Profession & Conduct',
    citation: 'Legal Profession Act 2006 (ACT)',
    title: 'Costs Disclosure, Trust Money & ACT Law Society',
    summary:
      'Regulates ACT legal practitioners, costs disclosure/assessment, and complaints.',
    checklist: [
      'Keep costs agreements, itemised bills, and trust statements clearly labelled.',
    ],
    officialUrl: 'https://www.austlii.edu.au/au/legis/act/consol_act/',
    officialLabel: 'View on AustLII',
  },
];

export const lawEntries = LAW_REFERENCE_ENTRIES;
