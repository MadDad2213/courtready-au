# My documents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let anyone facing family court add a court paper and learn what it is, what to do next, which dates matter and who they can show it to.

**Architecture:** Documents live in their own IndexedDB table, apart from bundle exhibits. Recognition and date finding are plain functions with no screen code. Explanations are checked data, not generated text.

**Tech Stack:** React 19, TypeScript, Dexie, pdfjs-dist, vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2027-01-01-my-documents-design.md`

## Global Constraints

- No uploads, AI services, analytics or tracking.
- General information, never legal advice. Every explanation needs an official source and a `lastReviewed` date.
- Never name a type or save a reminder without the person confirming it.
- Dates read day first. Shown in `en-AU` format with `.tabular-nums`.
- `design.md` tokens and existing components only. Quick Exit stays visible, including in dialogs.
- Made-up documents only in tests.
- Each task ends with `npm run lint`, `npm test`, `npm run build`. Screens are also checked at 390px and 1440px, light, dark, large text and keyboard only.
- Commit only when the project owner says so. Branch: `feat/my-documents`, from `main` after the Start here guide and Task 1 have merged.

## Review Focus

1. One bad file in a group: the good files are still saved, and the bad one is named with a reason (Task 2).
2. Storage full while saving: nothing half-saved, and the message says what to do (Task 2).
3. An older backup with no documents in it: restores normally (Task 2).
4. A form title with odd spacing or capitals, such as `S U B P O E N A`: still recognised (Task 4).
5. Impossible or ambiguous dates, such as `31/02/2027` or `3/4/27`: the first is ignored, the second is 3 April (Task 5).

---

### Task 1: Corrections (branch `fix/word-list-and-restore`)

**Files:** Create `src/glossary.ts`, `src/encryptedBackup.test.ts`. Modify `src/PrepModeTab.tsx`, `src/IntegrityModal.tsx`, `src/App.tsx`, `src/lawReference.ts`, `src/encryptedBackup.ts`, `src/__tests__/lawReference.test.ts`.

**Produces:** `GLOSSARY_TERMS: { term: string; tip: string }[]`, `HARMAN_TIP: string`, and `assignNewIds(restored: RestoredArchive, newId?: () => string): RestoredArchive`.

- [ ] Test the corrected meanings, the phone label and the rule numbers (6.04 and 6.36 for use, 6.37 for inspection)
- [ ] Test that restoring gives the case, files and reminders new ids, and that reminder, timeline and pinned-file links follow them
- [ ] Run both and see them fail, then implement, then see them pass
- [ ] In the browser: back up a case, restore it, and check the original still has its files and reminders
- [ ] Still open: the timeline and pinned files are saved once for the whole app, so a restore replaces them. Test that after a restore the original case's timeline and pinned files still point to its own files, and check the same in the browser. Saving them per case, or keeping both sets, would each work

### Task 2: Keep documents

**Files:** Modify `src/types.ts`, `src/db.ts`, `src/encryptedBackup.ts`, `src/App.tsx`, `src/site/navTabs.ts`, `src/pages/PrivacyPage.tsx`. Create `src/DocumentsTab.tsx`, `src/documents.test.ts`.

**Consumes:** `assignNewIds`, `inspectFile`, `PreviewModal`, `ConfirmDialog`.

**Produces:**

```ts
type DocumentType =
  | 'orders' | 'initiating' | 'other-application' | 'response' | 'affidavit'
  | 'subpoena' | 'violence-order' | 'my-lawyer' | 'other-lawyer'
  | 'court-letter' | 'court-report' | 'unsure';

interface DocumentItem {
  id: string; matterId: string; title: string;
  type: DocumentType; typeConfirmed: boolean;
  subpoenaRole: 'named' | 'copy' | null;
  dateReceived: string; dismissedDates: string[];
  fileName: string; mimeType: string; kind: ExhibitKind;
  pageCount: number; sizeBytes: number; sha256: string;
  restrictedReason: string | null; data: ArrayBuffer; addedAt: number;
}

loadDocuments(matterId: string): Promise<DocumentItem[]>   // newest first
addDocument(item: DocumentItem): Promise<void>
updateDocument(id: string, patch: Partial<DocumentItem>): Promise<void>
removeDocument(id: string): Promise<void>
```

- [ ] Test: documents stay in their own case; deleting a case deletes its documents; a document is never returned by `loadExhibits`
- [ ] Test: a backup round trip keeps documents with new ids; a backup without `documents` restores with an empty list
- [ ] Test: given one good and one bad file, `{ added: 1, failed: [{ name, reason }] }`; a failed save adds nothing
- [ ] Add database version 5: `documents: 'id, matterId, type, addedAt'`
- [ ] Add `documents` to encrypted backups (manifest version 3), restore, and case deletion with a count in the message
- [ ] Build the list, empty state, add, view, rename, save a copy, delete with Undo, and choosing a type by hand. A duplicate asks before a second copy is kept
- [ ] Add to my bundle copies the file. `my-lawyer` and `court-report` ask first, with focus on Cancel
- [ ] Add the menu entry, phone menu changes, `/app?tab=documents` and the privacy wording

### Task 3: Explain each type

**Files:** Create `src/documentGuides.ts`, `src/documentGuides.test.ts`. Modify `src/DocumentsTab.tsx`, `src/pages/startData.ts`.

**Produces:**

```ts
interface DocumentGuide {
  type: DocumentType; name: string; whatItIs: string;
  nextSteps: string[]; sharing: string[]; keeping: string[];
  lawyerQuestions: string[]; terms: string[];  // terms match GLOSSARY_TERMS
  sources: { label: string; href: string }[]; lastReviewed: string;
  waNote?: string;
}
getDocumentGuide(type: DocumentType, subpoenaRole?: 'named' | 'copy' | null): DocumentGuide
```

- [ ] Test: every type has a guide, 2 to 5 next steps, an official source, a review date, and terms that exist in the word list
- [ ] Read the court's page for each type before writing it. No source, no claim
- [ ] Build the document page in the order in spec section 2, with the "explains this type, not what this one says" note
- [ ] Link "I've been given court papers" in Start here to `/app?tab=documents`
- [ ] Check every source link opens

### Task 4: Suggest the type

**Files:** Create `src/documentReader.ts`, `src/documentReader.test.ts`. Modify `src/DocumentsTab.tsx`.

**Consumes:** `extractPdfText`, which returns text as lines of `[p.1] ...`. It stops after 400 pages or 450,000 characters without saying so. Change it to also report when it stopped early.

**Produces:**

```ts
suggestType(text: string, fileName: string): {
  types: DocumentType[];               // [] = not sure
  matched: { phrase: string; page: number } | null;
}
```

A letter returns both `my-lawyer` and `other-lawyer`, because the words alone cannot say whose lawyer wrote it. The screen then asks "Who is it from?"

- [ ] Test each type from made-up text
- [ ] Test: an affidavit quoting "orders" and "subpoena" is an affidavit; two close matches give `[]`; no text gives `[]`; `S U B P O E N A` is a subpoena; a file name alone never gives a type
- [ ] Score only the first 5 pages. A title in the first 600 characters of page 1 beats any number of mentions in the body
- [ ] Build the checking step, with "I am not sure" and the message for files whose words cannot be read. Nothing read is saved

### Task 5: Find dates and add reminders

**Files:** Modify `src/documentReader.ts`, `src/documentReader.test.ts`, `src/DocumentsTab.tsx`, `src/types.ts`, `src/RemindersTab.tsx`, `src/encryptedBackup.ts`.

**Produces:**

```ts
interface FoundDate {
  iso: string; time: string; page: number; context: string;
  label: 'Hearing' | 'File by' | 'Produce by' | 'Date';
  group: 'upcoming' | 'other';
}
findDates(text: string, today: string): FoundDate[]   // soonest first; two things on one day stay separate
responseDueDate(receivedIso: string): string          // 28 days later
```

`ReminderItem` gains `linkedDocumentId?: string`.

- [ ] Test `3 February 2027`, `Feb 3, 2027`, `3/2/2027` and `03.02.27`, all 2027-02-03
- [ ] Test: `31/02/2027` is ignored; `3/4/27` is 3 April; past dates and dates near "born" or "date of birth" go in `other`; a file or phone number is not a date
- [ ] Test: `3 February 2027` as both "Hearing" and "File by" gives two entries, each with its own label, time and context. Only exact repeats (same date, time and label) are merged
- [ ] Test: when reading stopped early, a deadline past that point is missed, and the page says "We only read part of this document. Check the rest yourself", even if other dates were found
- [ ] Test `responseDueDate('2027-01-01')` is `2027-01-29`
- [ ] Test: restoring a backup keeps the link between a reminder and its document; deleting the document keeps the reminder and clears the link
- [ ] Build the dates section: Add reminder, Not a date I need, and Add my own date. No reminder is saved without a click
- [ ] Show the 28-day date only for `initiating`, worded "about", with the advice to confirm it

## After Task 5

- [ ] Ask a family lawyer or community legal centre to read all the wording
- [ ] Try it with 3 to 5 people who have not used it, using a sample document
