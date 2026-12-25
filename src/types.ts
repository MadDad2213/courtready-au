export type NumberingStyle = 'numeric' | 'alpha';
export type StampPosition = 'top-right' | 'bottom-right';
export type MaxPartMb = 0 | 10 | 20 | 25 | 30;
export type FilingDivision = 'div1' | 'div2' | 'final';

export interface PortalPartRecord {
  partName: string;
  uploaded: boolean;
  receiptNumber: string;
  uploadedAt: string;
}

export interface MatterConfig {
  id: string;
  courtName: string;
  fileNumber: string;
  parties: string;
  bundleTitle: string;
  bundleDate: string;
  deponent: string;
  exhibitPrefix: string;
  numberingStyle: NumberingStyle;
  includeCoverPage: boolean;
  includeAnnexureCerts: boolean;
  maxPartMb: MaxPartMb;
  stampPosition: StampPosition;
  stampMargin: number;
  stampFontSize: number;
  filingDivision: FilingDivision;
  portalParts: PortalPartRecord[];
  updatedAt: number;
}

export type ExhibitKind = 'pdf' | 'image';

export interface ExhibitItem {
  id: string;
  matterId: string;
  order: number;
  code: string;
  date: string;
  description: string;
  fileName: string;
  mimeType: string;
  kind: ExhibitKind;
  pageCount: number;
  sizeBytes: number;
  sha256: string;
  excluded: boolean;
  restrictedReason: string | null;
  restrictedConfirmed: boolean;
  harmanProtected?: boolean;
  data: ArrayBuffer;
  addedAt: number;
}

export type ReminderCategory =
  | 'Court Filing'
  | 'Hearing / Interview'
  | 'Service'
  | 'Subpoena'
  | 'Lawyer / Agency'
  | 'Personal';

export type ReminderPriority = 'High' | 'Normal';

export interface ReminderItem {
  id: string;
  matterId: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm or ''
  dueAt: number; // epoch ms for sorting
  category: ReminderCategory;
  priority: ReminderPriority;
  linkedExhibitId: string;
  notes: string;
  completed: boolean;
  createdAt: number;
}

export interface BundleProgress {
  phase: 'idle' | 'building' | 'done' | 'error';
  message: string;
  percent: number;
}

export interface MatterBackupJson {
  schemaVersion: 1;
  exportedAt: string;
  note: string;
  matter: Omit<MatterConfig, 'id' | 'updatedAt'>;
  exhibits: Array<{
    order: number;
    code: string;
    date: string;
    description: string;
    fileName: string;
    pageCount: number;
    sizeBytes: number;
    sha256: string;
    excluded: boolean;
    restrictedReason: string | null;
  }>;
}
