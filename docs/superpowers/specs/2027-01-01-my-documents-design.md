# Design: My documents

**Date:** 2027-01-01
**Status:** Waiting for approval. Nothing is built.
**Size:** Project
**Part of:** the wider plan, in this order: My documents (this design), What's next, Get ready, simpler menu. Each later part gets its own design.

## 1. Why

People facing family court are handed papers they cannot make sense of. They need to know what a document is, what to do about it, when, and where to keep it. That is true with or without a lawyer.

Today CourtReady only treats a file as evidence for a court bundle. Nothing explains a court order or a letter, and there is no place to keep one.

**This works if** someone can add a court paper and, without help, answer: What is this? What do I do next? What date matters? Who can I show it to?

## 2. What people will see

### The list

```
My documents                                  [ Add documents ]
Kept only in this browser. Nothing is uploaded.

Needs checking (1)
  Scan_0012.pdf        Is this a court order?         [ Check ]

Court orders (1)
  Orders made 3 Feb    Added 04/02/2027               [ Open ]
Letters (2)
  Letter from my lawyer        Added 01/02/2027       [ Open ]
  Letter from their lawyer     Added 28/01/2027       [ Open ]
```

- **Main action:** Add documents.
- Files are grouped by type. "Needs checking" is always first, in words and not only colour.
- **Empty:** "Add a court paper or a letter. We will help you work out what it is." with the main button and a link to Start here.

### Checking a document (one step)

```
We think this is: Subpoena
Because it says "Subpoena to produce documents" on page 1.

( ) Yes, that is right
( ) No, it is something else   [ choose a type ]
( ) I am not sure

Name  [ Subpoena, school records ]           [ Save ]
```

"I am not sure" is a proper answer. It keeps the document, and shows how to tell what it is and who to ask.

### The document page

In this order, so the urgent part comes first:

1. **What this is**, in one or two sentences
2. **What to do next**, 2 to 5 short steps
3. **Dates we found**, each with the page and the words around it, and "Add reminder" or "Not a date I need"
4. **Who you can show it to**
5. **Keeping it safe**
6. **Questions to ask a lawyer**
7. **Words explained**
8. **Where this comes from**: official links and the date we checked them

Buttons: View document, Save a copy, Add to my bundle, Change type, Rename, Delete.

Every page says it explains this *type* of document, has not checked what this one says, and is not legal advice. Quick Exit stays visible, including inside the document viewer.

## 3. Document types in the first version

| Type | Note |
|---|---|
| Court orders | Includes consent and interim orders |
| Initiating application | Starts a parenting or property case |
| Other application | Divorce, consent orders, application in a proceeding |
| Response | |
| Affidavit | |
| Subpoena | Asks "Is it addressed to you, or is it a copy?" because the steps differ |
| Family violence order | Has a different name in each state and territory |
| Letter from my lawyer | Kept apart because it may be confidential legal advice |
| Letter from the other person's lawyer | |
| Letter or notice from the court | |
| Family report or child impact report | **Added by me.** Sharing one wrongly is a serious risk |
| Something else / not sure | General help only |

### Example of the wording: Subpoena addressed to you

- **What this is:** A legal document from the court. It tells you to give documents to the court, come to court to give evidence, or both.
- **Do next:** Check what it asks for and the date on the cover sheet. Get legal advice if you do not want to provide something. To object, file the Notice of objection with a copy of the subpoena before the production date. Do not ignore it.
- **Ask a lawyer:** Do I have to provide all of this? Does any of it include counselling or health records?
- **Sources:** the court's [subpoena brochure](https://www.fcfcoa.gov.au/fl/pubs/subpoena-named-person-served) and [Notice of objection](https://www.fcfcoa.gov.au/forms/notice-objection-subpoena).

### Wording rules

- Explain the process. Never tell people what to ask the court for, whether an order is fair, or whether they are likely to win.
- Every type needs an official source and a "last checked" date. No source, no claim.
- Western Australia is flagged where the court or forms differ.
- Plain words, short sentences, one idea in each.

## 4. How it recognises a document

It looks for set phrases in the first five pages, such as a form title. The app shows which words it matched.

- A title near the top counts for much more than a word in the body. An affidavit often mentions "orders" and "subpoena".
- If nothing matches clearly, or two types are close, it says it is not sure. **It never guesses to look clever.**
- The file name is a weak hint only.
- Nothing is treated as confirmed until the person confirms it.
- Photos and most scans have no readable text. The app says "We cannot read the words in this file. What does the title at the top say?" and shows the list of types.

## 5. How it handles dates

- Finds dates written like `3 February 2027`, `Feb 3, 2027`, `3/2/2027` and `03.02.27`. Numbers are always read as day first.
- Shows future dates first. Past dates, and dates near words like "born", go under "Other dates".
- Suggests a label from nearby words, such as "Hearing" or "File by". The person can change it.
- **No reminder is made until the person checks the date and saves it.** They can type their own date if one was missed.
- If none are found, it says "We did not find any dates. Check the document yourself", never "There are no dates".
- If the document is too long to read in full, it says "We only read part of this document. Check the rest yourself", even when it found some dates.
- Two things on the same day, such as a hearing and a filing deadline, are shown separately.
- Saving uses the existing Reminders, linked to the document. These show inside the app and can be exported to a phone calendar. They do not send alerts by themselves, and the page says so.

**Periods such as "within 28 days" are shown but not calculated,** with one exception. For an Initiating application, the person can enter the day they were given it. The app shows the date 28 days later as "about", tells them to confirm it with the court or a lawyer, and suggests a reminder a week earlier. The 28 days comes from the court's [Response page](https://www.fcfcoa.gov.au/hdi/file-response).

## 6. Keeping documents safe

- Everything stays in this browser. No upload, no AI service, no tracking.
- The text of a document is read when needed and not saved.
- The page says plainly that clearing browser data deletes the documents, that anyone who can use the browser may see them, and to keep the original paper.
- After the first document is added, it suggests an encrypted backup.
- **Add to my bundle** makes a separate copy. For a letter from my lawyer or a court report, it first asks: "This may be confidential or restricted. Get legal advice before you include it in anything you file or share." It starts on Cancel.

## 7. Approaches

### Explaining documents (you chose the first)

| Approach | Trade-off |
|---|---|
| **Built-in rules** (chosen) | Private, offline and can be checked. Explains the type, not every sentence |
| AI on the device | More flexible, but a large download and can be confidently wrong |
| Online AI | Best at detail, but sends private court files away |

### Storing documents (my call)

| Approach | Trade-off |
|---|---|
| **A separate store** (my pick) | Uses extra space when a file is also in the bundle. A private letter cannot end up in a court bundle by accident |
| Mark existing bundle files as "not in the bundle" | Less space, but every export, check and count must remember to skip them. One miss could file a private letter with the court |

## 8. How it gets built

- **Database:** version 5 adds `documents` (`id, matterId, type, addedAt`). Existing tables are not changed. Fields: id, matterId, title, type, typeConfirmed, subpoenaRole, dateReceived, fileName, mimeType, kind, pageCount, sizeBytes, sha256, restrictedReason, dismissedDates, data, addedAt.
- **Reminders:** gain an optional `linkedDocumentId`. Old reminders keep working.
- **New files:** `src/documentGuides.ts` (wording), `src/documentReader.ts` (recognition and dates, no screen code, fully tested), `src/DocumentsTab.tsx` (screens), `src/glossary.ts` (one shared word list).
- **Reused:** `inspectFile` (file checks and conversion), `extractPdfText`, `PreviewModal`, `ConfirmDialog`, `saveReminder`, `HelpTip`, existing panels, buttons and badges.
- **Menu:** "My documents" goes first in both menus. On phones it replaces Law in Simple View and Search in All Tools; both stay in the main menu. Address: `/app?tab=documents`. The Bundle stays the opening screen until What's next is built.
- **Backups:** encrypted backups include documents. Restoring always gives documents new ids, and updates the reminders linked to them. The plain JSON backup leaves them out and says so.
- **Deleting a case** also deletes its documents, and the message says how many.
- **Deleting a document** asks first and offers Undo. Its reminders stay, without the link.
- **Start here** links "I've been given court papers" to My documents. The privacy page mentions documents.

### States to design

Loading, empty, reading a file, cannot read, not sure, no dates found, storage full, unsupported or password-protected file, same file added twice, very long names, 100 documents, one bad file in a group (the good ones are still added).

### Smaller decisions (my calls)

- The list shows the documents for the case that is open, like the Bundle does.
- Adding the same file twice shows a notice and asks before keeping a second copy.
- One PDF holding several documents is explained by its first one. The page says so and suggests adding the others separately.
- Files the app already flags as restricted can be kept here. Their words are read on screen only, never saved, and they stay out of File Search.
- Changing the type keeps saved reminders and updates the explanation.
- This is built on its own branch, after the Start here guide has been merged.

## 9. Fix first

These are live or already known, and this feature would build on them.

1. **Wrong explanations in the word list.** In `src/PrepModeTab.tsx`:

   | Term | It says | It should say |
   |---|---|---|
   | Harman undertaking | A promise to stop abusive filings | Documents you got because the court process required it can only be used for that case, unless the court allows it |
   | Conduct money | Paid to the court for serving documents | Paid to a person told by subpoena to come to court, to cover travel. At least $25 |
   | Jurat | A statement that the affidavit is true | The part at the end saying when, where and in front of whom it was signed |
   | ICL | Independent Child Lawyer | Independent Children's Lawyer |

   The same screen labels 1800 050 321 "Legal Aid (national)". It is the Family Relationship Advice Line.
2. **Rule number to check.** The app links the Harman undertaking to Rule 6.27, but a Legal Aid NSW paper describes this rule as 6.04. Check the current Rules before changing it.
3. **Restoring a backup over an existing case can empty the original.** This must be fixed before backups carry more documents.

## 10. Not in this version

- Reading words in photos and scans
- Word files (.docx). The app asks people to save them as PDF first
- Explaining individual sentences or orders
- Comparing documents, or searching inside My documents
- The lawyer and hearing packs, and saving everything into folders (Get ready)
- Alerts when the app is closed, accounts, sharing or syncing
- Paid features. The site promises "Free Forever"

**This would be a failure if** it named a document wrongly with confidence, made up or missed a deadline without warning, put a private letter into a bundle, or sounded like legal advice.

## 11. Testing

- **Automatic:** every type recognised from made-up text; tricky mixes (an affidavit that quotes orders); no match; every date format; impossible dates; birthdays; backup and restore over an existing case; deleting a case; private documents never in a bundle export; every guide has a source and a review date.
- **By hand:** 390px and 1440px, light and dark, large text, keyboard only.
- **Made-up documents only.** No real court documents in the project.
- **Before promoting it:** a family lawyer or community legal centre reads all the wording, and 3 to 5 people who have not used it try to work out a sample document.

## 12. Build order

Each step is checked and can be published by itself.

1. Fix the word list, the phone label and the backup problem
2. Store, list, add, view, rename, delete, and backups
3. Wording for every type, with sources
4. Recognition and the checking step
5. Dates and reminders

People choose the type themselves until step 4, so the feature is useful early.
