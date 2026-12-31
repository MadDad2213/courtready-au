/**
 * General steps for people who have never lodged anything with the court.
 * Every step is taken from the court's own pages, listed in `sources`. When you change one,
 * check it against the source and update `lastReviewed`. It explains the process only: never
 * tell people what orders to ask for.
 * scripts/prerender-seo.mjs reads slug, title, metaDescription and lastReviewed from this
 * file, so keep those in this order and use ’ rather than ' inside them.
 */
const COURT = 'https://www.fcfcoa.gov.au';

export interface StartLink {
  label: string;
  /** A full address opens the official site. A path stays in CourtReady. */
  href: string;
}

export interface StartItem {
  text: string;
  note?: string;
  href?: string;
}

export interface StartStep {
  id: string;
  title: string;
  paragraphs: string[];
  items?: StartItem[];
  callout?: string;
  links?: StartLink[];
}

export interface StartPathway {
  slug: string;
  title: string;
  metaDescription: string;
  lastReviewed: string;
  cardText: string;
  intro: string;
  steps: StartStep[];
  sources: StartLink[];
}

/** From the court's eFiling page: the portal is closed until 9am AEDT on Thursday 7 January 2027. */
export const PORTAL_CLOSED_UNTIL = Date.parse('2027-01-07T09:00:00+11:00');

export function isPortalClosed(now: number = Date.now()): boolean {
  return now < PORTAL_CLOSED_UNTIL;
}

const FORMS = {
  initiating: {
    text: 'Initiating application',
    note: 'The main form. You do not need the paper version if you use the guided form on the portal.',
    href: `${COURT}/fl/forms/initiating-app-kit`,
  },
  response: {
    text: 'Response to initiating application',
    note: 'Says which orders you agree with, and what you ask for instead. You do not need the paper version if you use the guided form on the portal.',
    href: `${COURT}/fl/forms/response-ia-kit`,
  },
  notice: {
    text: 'Notice of child abuse, family violence or risk',
    note: 'Required in every parenting case, even if you have nothing to report.',
    href: `${COURT}/fl/forms/notice-cafvor`,
  },
  genuineSteps: {
    text: 'Genuine steps certificate',
    note: 'Says how you tried to sort things out first, or why you could not.',
    href: `${COURT}/fl/forms/genuine-steps-fl`,
  },
  parentingQuestionnaire: {
    text: 'Parenting questionnaire',
    note: 'Not needed if you file an affidavit.',
    href: `${COURT}/fl/forms/questionnaire-parenting`,
  },
  financialQuestionnaire: {
    text: 'Financial questionnaire',
    note: 'Not needed if you file an affidavit.',
    href: `${COURT}/fl/forms/questionnaire-financial`,
  },
  financialStatement: {
    text: 'Financial statement',
    note: 'Your income, expenses, property and debts.',
    href: `${COURT}/fl/forms/financial-statement-kit`,
  },
  disclosure: {
    text: 'Undertaking as to disclosure',
    note: 'Your promise to share relevant information, even if it does not help you.',
    href: `${COURT}/fl/forms/undertaking-disclosure`,
  },
  affidavit: {
    text: 'Affidavit',
    note: 'Your written evidence. Needed if you ask for interim (temporary) orders or respond to them, or if your Notice says there has been child abuse, family violence or risk.',
    href: `${COURT}/fl/forms/affidavit`,
  },
  proceeding: {
    text: 'Application in a proceeding',
    note: 'If there is already a case.',
    href: `${COURT}/forms/app-proceeding`,
  },
  violenceOrders: { text: 'Copies of any family violence orders' },
} satisfies Record<string, StartItem>;

const adviceStep = (extra?: string): StartStep => ({
  id: 'advice',
  title: 'Get free legal advice first',
  paragraphs: [
    'You can do this without a lawyer, but talk to one before you decide what to ask for. The court cannot give you legal advice, and neither can CourtReady.',
    ...(extra ? [extra] : []),
  ],
  items: [
    {
      text: 'Family Relationship Advice Line: 1800 050 321',
      note: 'Ask for legal advice. A lawyer may call you back, so say if it is urgent.',
      href: 'tel:1800050321',
    },
    { text: 'Legal Aid or a community legal centre in your state or territory' },
  ],
  links: [{ label: 'Find Legal Aid and support near you', href: '/support' }],
});

const annexureStep: StartStep = {
  id: 'annexures',
  title: 'Prepare your affidavit and annexures',
  paragraphs: [
    'Only do this step if you are filing an affidavit. Annexures are the documents you attach to it, such as messages, letters or receipts.',
    'CourtReady can label them, make the index, check the page limits, and make the PDF small enough to lodge.',
  ],
  items: [
    { text: 'Write the facts in numbered paragraphs, using the court’s affidavit form' },
    { text: 'Label each annexure so it matches your affidavit' },
    {
      text: 'Sign it in front of a Justice of the Peace or a solicitor',
      note: 'Do not sign it before you see them.',
    },
  ],
  links: [
    { label: 'Build my annexures in CourtReady', href: '/app' },
    { label: 'How to label annexures', href: '/guides/how-to-label-annexures' },
  ],
};

const FEE_ITEM: StartItem = {
  text: 'Pay the filing fee, or ask for an exemption',
  note: 'You may not have to pay if you have a concession card or Legal Aid, or if paying would cause financial hardship. The court says to use the unguided process if you are asking because of hardship.',
  href: `${COURT}/fl/pubs/guidelines-exemption-fees`,
};

const FEE_LINK: StartLink = { label: 'Current court fees', href: `${COURT}/fl/fees/fl-fees` };
const EFILE_LINK: StartLink = { label: 'The court’s eFiling steps', href: `${COURT}/hdi/efile` };
const PORTAL_LINK: StartLink = {
  label: 'Commonwealth Courts Portal',
  href: 'https://www.comcourts.gov.au/',
};
const CANNOT_EFILE =
  'Cannot lodge online? You can file at a court registry instead. Take a copy of everything for each person in the case, including yourself.';

const lodgeStep: StartStep = {
  id: 'lodge',
  title: 'Lodge it on the Commonwealth Courts Portal',
  paragraphs: [
    'The portal is the court’s website for lodging documents. CourtReady is not connected to it, so you upload the files yourself.',
  ],
  items: [
    { text: 'Register for your own portal account' },
    {
      text: 'Choose the guided process if this is your first time',
      note: 'It asks questions and gives help as you go. The unguided process is for people who already know the forms.',
    },
    { text: 'Upload each document as a PDF under 30 MB' },
    { text: 'Choose the court location and a court date' },
    FEE_ITEM,
    { text: 'Submit it, then download the sealed copies from “Documents Filed”' },
  ],
  callout: CANNOT_EFILE,
  links: [PORTAL_LINK, EFILE_LINK, FEE_LINK],
};

const serveStep: StartStep = {
  id: 'serve',
  title: 'Have the sealed copies served',
  paragraphs: [
    'Lodging is not the same as serving. The other person must be given the sealed copies in the way the court requires, and you must prove it.',
  ],
  items: [
    {
      text: 'Ask someone else over 18 to hand them over',
      note: 'You cannot serve an application that starts a case yourself. A process server can do it for a fee.',
    },
    {
      text: 'Include the “Marriage, families and separation” brochure',
      href: `${COURT}/fl/pubs/marriage-families-separation`,
    },
    {
      text: 'Do it as soon as you can',
      note: 'At least 7 days before the hearing of an application, or 3 days before the hearing of an interim one.',
    },
    {
      text: 'File proof of service before the first court date',
      href: `${COURT}/forms/affidavit-service`,
    },
  ],
  callout:
    'If there is any risk to you, do not arrange contact with the other person yourself. Ask a lawyer or a process server about serving safely.',
  links: [{ label: 'The court’s service steps', href: `${COURT}/hdi/serve-fl-documents` }],
};

const firstCourtStep: StartStep = {
  id: 'first-court-date',
  title: 'Get ready for the first court date',
  paragraphs: [
    'The first court event is usually about what happens next, not a final decision. Unless it is urgent, it is usually 1 to 2 months after filing.',
    'A Judicial Registrar will ask what needs to be done, and may order dispute resolution, reports or more documents.',
  ],
  items: [
    { text: 'Check the date, time, and whether it is in person or online' },
    { text: 'Write down what you agree on and what you do not' },
    { text: 'Tell the court before the day if you are worried about safety or need an interpreter' },
    { text: 'Ask about the duty lawyer when you arrive' },
  ],
  links: [
    { label: 'Add the date to my reminders', href: '/app?tab=reminders' },
    { label: 'Open Hearing Prep', href: '/app?tab=prep' },
    { label: 'Types of court dates', href: `${COURT}/fl/attending-court/family-law-hearing-types` },
  ],
};

export const START_PATHWAYS: readonly StartPathway[] = [
  {
    slug: 'agree',
    title: 'We agree and want it made official',
    metaDescription:
      'Plain-English steps to apply for consent orders in Australia when you both agree about children, property or money.',
    lastReviewed: '2027-01-01',
    cardText: 'You have both agreed about children, property or money.',
    intro:
      'You can ask the court to turn your agreement into consent orders. These are legally binding, and you usually do not need to go to a hearing.',
    steps: [
      adviceStep(
        'Get your own advice about what the orders would mean for you, even though you both agree.',
      ),
      {
        id: 'time-limits',
        title: 'Check the time limits for property and money',
        paragraphs: [
          'Agreements about property or money should be filed within 12 months of a divorce, or within 2 years of a de facto relationship ending. After that you need the court’s permission.',
          'You can file at any time after you separate. You do not have to be divorced first.',
        ],
      },
      {
        id: 'super-notice',
        title: 'If you want to split super, write to the fund first',
        paragraphs: [
          'Skip this step if your orders do not split superannuation. If they do, the trustee of the super fund must be told in writing at least 28 days before you file.',
        ],
        items: [
          {
            text: 'Send the trustee the terms of the orders you want',
            note: 'Say that they can object in writing within 28 days of getting your notice.',
          },
          {
            text: 'Wait for the 28 days to pass',
            note: 'If the trustee objects, get legal advice before you file.',
          },
          {
            text: 'Keep the trustee’s letter or email saying it does not object',
            note: 'You must file it with your application. Without it, the court cannot make the orders.',
          },
          { text: 'Get proof of what the super is worth now' },
        ],
        links: [
          { label: 'The court’s rules for super orders', href: `${COURT}/hdi/apply-consent-orders` },
        ],
      },
      {
        id: 'forms',
        title: 'Fill in the forms',
        paragraphs: ['You both sign and date every page of the proposed orders.'],
        items: [
          { text: 'Application for consent orders', href: `${COURT}/fl/forms/app-consent-kit` },
          {
            text: 'Proposed orders, signed',
            note: 'Use the court’s template. Number each order.',
            href: `${COURT}/fl/forms/app-consent-orders-template`,
          },
          {
            text: 'The same proposed orders as an unsigned Word file (.docx)',
            note: 'No locked editing, tracked changes, images or macros.',
          },
          { ...FORMS.notice, note: 'Only if your orders are about children. You do not need an affidavit with it.' },
          {
            text: 'Proof of what the super is worth, and the trustee’s reply',
            note: 'Only if you are asking to split super. See the step before.',
          },
        ],
      },
      {
        id: 'lodge',
        title: 'Lodge it on the Commonwealth Courts Portal',
        paragraphs: [
          'One of you lodges the application and pays the fee. That person is listed as the applicant.',
        ],
        items: [
          { text: 'Register for a portal account' },
          { text: 'Choose “Start a new file” and complete the online form' },
          { text: 'Upload each document as a PDF under 30 MB, plus the Word file' },
          FEE_ITEM,
        ],
        callout: CANNOT_EFILE,
        links: [PORTAL_LINK, EFILE_LINK, FEE_LINK],
      },
      {
        id: 'decision',
        title: 'Wait for the court’s decision',
        paragraphs: [
          'The court does not approve every agreement. Parenting orders must be in the child’s best interests, and property orders must be just and equitable.',
          'The court may ask for more information. Watch your email and the portal, and follow any current orders until new ones are made.',
        ],
      },
    ],
    sources: [
      { label: 'How do I apply for consent orders?', href: `${COURT}/hdi/apply-consent-orders` },
    ],
  },
  {
    slug: 'children',
    title: 'We can’t agree about the children',
    metaDescription:
      'Plain-English steps to apply for parenting orders in Australia: family dispute resolution, the forms, lodging, serving and the first court date.',
    lastReviewed: '2027-01-01',
    cardText: 'You need the court to decide where children live or who they spend time with.',
    intro:
      'You can ask the court for parenting orders by filing an Initiating Application. The court treats this as a last resort, after you have tried to agree, unless that is not safe.',
    steps: [
      adviceStep(),
      {
        id: 'dispute-resolution',
        title: 'Try family dispute resolution, if it is safe',
        paragraphs: [
          'Family dispute resolution is a type of mediation. You usually have to try it before the court will accept a parenting application.',
          'If it does not work, or it is not suitable, the practitioner can give you a section 60I certificate. It lasts 12 months.',
        ],
        items: [
          { text: 'Read the court’s “Before you file” brochure', href: `${COURT}/fl/pubs/pre-action-parenting` },
          { text: 'Get a section 60I certificate' },
          {
            text: 'Or ask for an exemption, using the non-filing affidavit',
            note: 'For example, because of family violence, child abuse, risk or urgency.',
            href: `${COURT}/fl/forms/affidavit-non-filing`,
          },
        ],
        callout:
          'You do not have to do this if it is not safe. If you have no certificate and no exemption, the court will reject a parenting application.',
        links: [
          { label: 'Find mediation services', href: '/programs' },
          { label: 'When a certificate is needed', href: `${COURT}/fl/pubs/comp-fdr` },
        ],
      },
      {
        id: 'forms',
        title: 'Fill in the forms',
        paragraphs: ['Tick these off on paper or here as you go. Each link opens the court’s own form.'],
        items: [
          FORMS.initiating,
          {
            text: 'Section 60I certificate, or the non-filing affidavit',
            note: 'From the step before.',
          },
          FORMS.notice,
          FORMS.genuineSteps,
          FORMS.parentingQuestionnaire,
          FORMS.affidavit,
          FORMS.disclosure,
          FORMS.violenceOrders,
        ],
        callout:
          'Asking for property or money orders as well? You can use the same application, but you need extra forms. See the property steps.',
        links: [{ label: 'Property and money steps', href: '/start/property' }],
      },
      annexureStep,
      lodgeStep,
      serveStep,
      firstCourtStep,
    ],
    sources: [
      { label: 'How do I apply for parenting orders?', href: `${COURT}/fl/hdi/apply-parenting-orders` },
      { label: 'Practice Direction: Parenting proceedings', href: `${COURT}/fl/pd/fam-parenting` },
      { label: 'Compulsory family dispute resolution', href: `${COURT}/fl/pubs/comp-fdr` },
    ],
  },
  {
    slug: 'property',
    title: 'We can’t agree about property or money',
    metaDescription:
      'Plain-English steps to apply for property and financial orders in Australia after separation: time limits, forms, lodging and serving.',
    lastReviewed: '2027-01-01',
    cardText: 'You need the court to decide about a house, savings, super, debts or maintenance.',
    intro:
      'You can ask the court for property or financial orders by filing an Initiating Application, after you have made a genuine effort to agree, unless that is not safe.',
    steps: [
      {
        id: 'time-limits',
        title: 'Check the time limits now',
        paragraphs: [
          'If you were married, the limit is 12 months after your divorce becomes final. If you were in a de facto relationship, it is 2 years after it ended.',
          'After that you need the court’s permission. If you are close to the limit, get legal advice straight away.',
        ],
      },
      adviceStep(),
      {
        id: 'before-you-file',
        title: 'Try to agree, and share financial information',
        paragraphs: [
          'You must follow the court’s pre-action steps first, unless it is not safe. You could have to pay costs if you skip them without a good reason.',
        ],
        items: [
          { text: 'Read the court’s “Before you file” brochure', href: `${COURT}/fl/pubs/pre-action-financial` },
          { text: 'Gather bank, super, loan, tax and property records' },
          {
            text: 'Check if yours is a smaller property case',
            note: 'The court calls these Priority Property Pool cases. They use fewer forms.',
            href: `${COURT}/fl/forms/ppp-financial-summary`,
          },
        ],
        links: [{ label: 'Track costs in CourtReady', href: '/app?tab=ledger' }],
      },
      {
        id: 'forms',
        title: 'Fill in the forms',
        paragraphs: ['Each link opens the court’s own form.'],
        items: [
          FORMS.initiating,
          FORMS.financialStatement,
          FORMS.genuineSteps,
          FORMS.financialQuestionnaire,
          FORMS.affidavit,
          FORMS.disclosure,
          {
            text: 'Superannuation information kit',
            note: 'Only if you are asking to split or flag super.',
            href: `${COURT}/fl/forms/superannuation-kit`,
          },
          FORMS.violenceOrders,
        ],
        callout: 'Asking for parenting orders as well? You also need the parenting forms and a section 60I certificate or exemption.',
        links: [{ label: 'Parenting steps', href: '/start/children' }],
      },
      annexureStep,
      lodgeStep,
      serveStep,
      firstCourtStep,
    ],
    sources: [
      {
        label: 'How do I apply for financial or property orders?',
        href: `${COURT}/fl/fp/hdi/apply-property-and-financial-orders`,
      },
    ],
  },
  {
    slug: 'served',
    title: 'I’ve been given court papers',
    metaDescription:
      'Plain-English steps if you have been served with family court papers in Australia: the 28-day limit, the response forms, lodging and serving.',
    lastReviewed: '2027-01-01',
    cardText: 'Someone has served you with an application and you need to respond.',
    intro:
      'You are called the respondent. The court says you are not at a disadvantage because the other person started first, but there is a time limit.',
    steps: [
      {
        id: 'dates',
        title: 'Write down the dates',
        paragraphs: [
          'You have 28 days from the day you were served to file a response and serve it on the other person. Read the papers today and check for an earlier court date.',
        ],
        items: [
          { text: 'The day you were given the papers' },
          { text: 'The court date and location printed on the application' },
          { text: 'The file number' },
        ],
        callout:
          'Do not ignore the papers. The court may make orders without hearing from you. If the 28 days have passed, get legal advice straight away.',
        links: [{ label: 'Add the dates to my reminders', href: '/app?tab=reminders' }],
      },
      {
        id: 'which-papers',
        title: 'Check which papers you have',
        paragraphs: ['Look at the title on the first page.'],
        items: [
          { text: 'Initiating application', note: 'Follow the steps on this page.' },
          {
            text: 'Application for divorce',
            note: 'The forms are different. Use the court’s divorce page instead.',
            href: `${COURT}/fl/divorce/served`,
          },
          {
            text: 'Subpoena',
            note: 'This asks for documents or for you to give evidence. Use the court’s subpoena page instead.',
            href: `${COURT}/fl/pubs/subpoena-named-person-served`,
          },
        ],
      },
      adviceStep('Show them the papers and tell them the court date.'),
      {
        id: 'forms',
        title: 'Fill in the response forms',
        paragraphs: [
          'You can agree to some orders, ask for different ones, or ask the court to dismiss the application.',
        ],
        items: [
          FORMS.response,
          FORMS.genuineSteps,
          { ...FORMS.notice, note: 'If the case is about children, or you are asking for parenting orders.' },
          {
            text: 'Section 60I certificate, or the non-filing affidavit',
            note: 'Only if the application is about property or money and you are now asking for parenting orders too.',
            href: `${COURT}/fl/forms/affidavit-non-filing`,
          },
          { ...FORMS.parentingQuestionnaire, note: 'If the case is about children, or you are asking for parenting orders. Not needed if you file an affidavit.' },
          { ...FORMS.financialStatement, note: 'If the case is about property or money.' },
          { ...FORMS.financialQuestionnaire, note: 'If the case is about property or money. Not needed if you file an affidavit.' },
          FORMS.affidavit,
          {
            ...FORMS.proceeding,
            note: 'Only if you are asking for interim (temporary) orders and the other person did not.',
          },
        ],
        callout:
          'If you do not want to contest any of the orders, you may be able to file a Submitting notice instead. Get legal advice first.',
        links: [{ label: 'Submitting notice', href: `${COURT}/fl/forms/submitting-notice` }],
      },
      annexureStep,
      {
        id: 'lodge',
        title: 'Lodge your response on the portal',
        paragraphs: ['You join the case that already exists. Do not start a new file.'],
        items: [
          { text: 'Register for your own portal account' },
          {
            text: 'Choose “Request access to your file”',
            note: 'You need the file number and client number. Call the court on 1300 352 000 if you do not have them.',
          },
          { text: 'Open the file and choose “File a Response”' },
          { text: 'Upload each document as a PDF under 30 MB' },
          FEE_ITEM,
          { text: 'Submit it, then download the sealed copies from “Documents Filed”' },
        ],
        callout: CANNOT_EFILE,
        links: [PORTAL_LINK, EFILE_LINK, FEE_LINK],
      },
      {
        id: 'serve',
        title: 'Serve your response',
        paragraphs: [
          'Do this within the same 28 days. Lodging it in time is not enough.',
          'Send the sealed copies to the other person. A response can go to the address for service on their application, by post, or by email if they listed one.',
          'You must prove to the court that you served it.',
        ],
        callout:
          'If there is a family violence order, check that it lets you send documents before you contact the other person. Ask a lawyer if you are not sure.',
        links: [{ label: 'The court’s service steps', href: `${COURT}/hdi/serve-fl-documents` }],
      },
      firstCourtStep,
    ],
    sources: [
      { label: 'How do I file a response?', href: `${COURT}/hdi/file-response` },
      { label: 'Children: I have been served', href: `${COURT}/fl/children/served` },
      { label: 'Financial or property: I have been served', href: `${COURT}/fl/fp/served` },
    ],
  },
  {
    slug: 'divorce',
    title: 'I want a divorce',
    metaDescription:
      'Plain-English steps to apply for a divorce in Australia: the 12-month separation rule, documents, lodging online and serving.',
    lastReviewed: '2027-01-01',
    cardText: 'You have been separated for more than 12 months and want to end the marriage.',
    intro:
      'You can apply on your own or together. A divorce only ends the marriage. It does not settle property, money or parenting.',
    steps: [
      {
        id: 'eligible',
        title: 'Check that you can apply',
        paragraphs: ['You need to be able to say yes to all of these.'],
        items: [
          {
            text: 'You have been separated for at least 12 months and 1 day',
            note: 'Time separated in the same home can count, but you need an affidavit to show it.',
          },
          { text: 'There is no reasonable chance you will get back together' },
          {
            text: 'You or your spouse has the required link to Australia',
            note: 'For example, one of you is an Australian citizen, or has lived here for the last 12 months and plans to stay.',
          },
        ],
        callout:
          'Older guides may say you need counselling first if you were married for less than 2 years. That rule ended on 10 June 2025.',
        links: [
          {
            label: 'The court’s notice about that change',
            href: `${COURT}/news-and-media-centre/updates-profession/june2025-fla-forms`,
          },
        ],
      },
      adviceStep(
        'Ask about property time limits. You usually have 12 months after the divorce becomes final to apply for property orders.',
      ),
      {
        id: 'documents',
        title: 'Get your documents ready',
        paragraphs: ['The application itself is filled in on the portal.'],
        items: [
          {
            text: 'Marriage certificate',
            note: 'If it is not in English, you need a translation and an affidavit from the translator.',
          },
          { text: 'Proof of citizenship or visa, if it applies to you' },
          { text: 'Details about the care of any children under 18' },
          { text: 'Proof for a reduced fee, if you can get one' },
        ],
      },
      {
        id: 'lodge',
        title: 'Lodge it on the Commonwealth Courts Portal',
        paragraphs: ['The same online form is used whether you apply alone or together.'],
        items: [
          { text: 'Register for a portal account' },
          {
            text: 'Choose a sole or joint application',
            note: 'You both sign a joint application, and nobody has to be served.',
          },
          {
            text: 'Pay the fee, or ask for the reduced fee',
            note: 'For a joint application, you must both qualify for the reduced fee.',
            href: `${COURT}/fl/pubs/guidelines-reduced-fee-divorce-nullity`,
          },
        ],
        links: [PORTAL_LINK, { label: 'The court’s divorce steps', href: `${COURT}/fl/divorce/apply` }, FEE_LINK],
      },
      {
        id: 'serve',
        title: 'Serve your spouse, if you applied alone',
        paragraphs: [
          'Your spouse must be served at least 28 days before the hearing, or 42 days if they are overseas.',
        ],
        items: [
          { text: 'Get the forms you need', href: `${COURT}/fl/forms/divorce-service-kit` },
          {
            text: 'Ask someone else over 18 to hand them over',
            note: 'You cannot do it yourself. Post only works if your spouse will sign and return the acknowledgment.',
          },
        ],
        links: [{ label: 'How to serve a divorce', href: `${COURT}/fl/divorce/serve-divorce` }],
      },
      {
        id: 'hearing',
        title: 'Check if you need to attend the hearing',
        paragraphs: [
          'Not everyone has to attend. Check your hearing details on the portal and the court’s hearing page.',
        ],
        links: [
          { label: 'Divorce hearings', href: `${COURT}/fl/divorce/hearings` },
          { label: 'Add the date to my reminders', href: '/app?tab=reminders' },
        ],
      },
    ],
    sources: [
      { label: 'How do I apply for divorce?', href: `${COURT}/fl/divorce/apply` },
      { label: 'Serving a divorce', href: `${COURT}/fl/divorce/serve-divorce` },
    ],
  },
  {
    slug: 'urgent',
    title: 'It’s urgent, or I’m not safe',
    metaDescription:
      'What to do if you or a child are at risk, and how to ask the Australian family court for an urgent parenting hearing.',
    lastReviewed: '2027-01-01',
    cardText: 'You or a child are at risk, or a child may be taken away.',
    intro: 'If anyone is in danger now, call 000. Do that before anything on this page.',
    steps: [
      {
        id: 'safe-now',
        title: 'Get safe first',
        paragraphs: ['Use a phone or computer that the other person cannot check, if you can.'],
        items: [
          { text: 'Emergency: 000', href: 'tel:000' },
          { text: '1800RESPECT, day or night: 1800 737 732', href: 'tel:1800737732' },
          {
            text: 'Ask the police or your local court about a protection order',
            note: 'These are made by state and territory courts, not by the family court. The name is different in each state.',
          },
        ],
        links: [{ label: 'Crisis and support services', href: '/support' }],
      },
      {
        id: 'child-taken',
        title: 'If a child may be taken overseas or has been taken',
        paragraphs: [
          'Call the court on 1300 352 000. If a child may be taken out of Australia before the next working day, call that number after hours too. You will be given the emergency number.',
        ],
        links: [
          { label: 'Recovery orders', href: `${COURT}/fl/children/recovery-orders` },
          { label: 'Travel and the Watchlist', href: `${COURT}/fl/children/relocation-travel` },
        ],
      },
      adviceStep(
        'Say that it is urgent. Family Advocacy and Support Services at many courts can also help if there is family violence.',
      ),
      {
        id: 'forms',
        title: 'Prepare the urgent application',
        paragraphs: [
          'If there is no case yet, ask for the urgent hearing in the interim orders part of an Initiating Application. If there is already a case, use an Application in a proceeding.',
        ],
        items: [
          { ...FORMS.initiating, note: 'If there is no case yet.' },
          FORMS.proceeding,
          { ...FORMS.affidavit, note: 'The facts, and why it cannot wait.' },
          { text: 'A copy of the latest family violence order, if there is one' },
          { ...FORMS.notice, note: 'If you have not filed one in this case.' },
          {
            text: 'A cover letter about the urgency',
            note: 'Say what you are asking for and why it is urgent, and point to the paragraphs in your affidavit.',
          },
        ],
        callout:
          'You can ask for an exemption from family dispute resolution because of urgency, violence or risk.',
        links: [{ label: 'The court’s urgent application page', href: `${COURT}/fl/children/urgent-app` }],
      },
      {
        id: 'lodge',
        title: 'Lodge it and watch for a reply',
        paragraphs: [
          'A registrar looks at requests for urgent hearings as a priority. The court will tell you if the date changes or if you need to do more.',
        ],
        items: [
          { text: 'Lodge it on the portal, or call the court if you cannot' },
          { text: 'Check your phone, email and the portal often' },
        ],
        links: [PORTAL_LINK, { label: 'Court locations', href: `${COURT}/court-locations` }],
      },
      {
        id: 'serve',
        title: 'Have the other person served',
        paragraphs: [
          'Lodging is not the same as serving. The other person must be given the sealed copies as soon as possible, unless a court order says otherwise.',
        ],
        items: [
          {
            text: 'If this starts a new case, ask someone else over 18 to hand them over',
            note: 'You cannot do it yourself. A process server can do it for a fee.',
          },
          {
            text: 'For a new case, include the “Marriage, families and separation” brochure',
            href: `${COURT}/fl/pubs/marriage-families-separation`,
          },
          {
            text: 'If there is already a case, use their address for service',
            note: 'You can post it, or email it if they listed an email address.',
          },
          {
            text: 'File proof of service before the court date',
            href: `${COURT}/forms/affidavit-service`,
          },
        ],
        callout:
          'If there is any risk to you, do not arrange contact with the other person yourself. If there is a family violence order, check that it lets you send documents. Ask a lawyer about serving safely, or about asking the court to change how it is done.',
        links: [{ label: 'The court’s service steps', href: `${COURT}/hdi/serve-fl-documents` }],
      },
    ],
    sources: [
      { label: 'How do I serve family law documents?', href: `${COURT}/hdi/serve-fl-documents` },
      { label: 'Children: My application is urgent', href: `${COURT}/fl/children/urgent-app` },
      { label: 'How do I apply for parenting orders?', href: `${COURT}/fl/hdi/apply-parenting-orders` },
    ],
  },
];

export const START_PROGRESS_KEY = 'courtready-start-progress';

export function stepKey(slug: string, stepId: string): string {
  return `${slug}/${stepId}`;
}

/** Reads saved ticks, ignoring damaged data and steps that no longer exist. */
export function parseProgress(raw: string | null): Set<string> {
  const known = new Set(START_PATHWAYS.flatMap((p) => p.steps.map((s) => stepKey(p.slug, s.id))));
  try {
    const saved: unknown = JSON.parse(raw ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((key) => known.has(key)) : []);
  } catch {
    return new Set();
  }
}
