import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  DollarSign,
  Eraser,
  Eye,
  EyeOff,
  FileArchive,
  FileDown,
  FilePlus,
  FolderOpen,
  FolderPlus,
  FolderSync,
  GripVertical,
  Hash,
  Heart,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Menu,
  MoreHorizontal,
  Moon,
  Phone,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sun,
  Trash2,
  Type,
  Unlink,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { AboutTab } from './AboutTab';
import { parseAnnexuresCsv, serializeAnnexuresCsv } from './annexureCsv';
import { AuthButton } from './auth/AuthButton';
import { ChronologyTab } from './ChronologyTab';
import { ConfirmDialog } from './ConfirmDialog';
import { CrossRefTab } from './CrossRefTab';
import {
  collectBackupLocalData,
  assignNewIds,
  exportEncryptedArchive,
  importEncryptedArchive,
  restoreBackupLocalData,
} from './encryptedBackup';
import {
  canPickFolder,
  readDroppedEntries,
  sortFolderFiles,
  type FolderFile,
  type SortedFolderFile,
} from './folderFiles';
import { FolderReviewDialog } from './FolderReviewDialog';
import { HARMAN_TIP } from './glossary';
import { HelpTip } from './HelpTip';
import { IntegrityModal } from './IntegrityModal';
import { LawLibraryTab } from './LawLibraryTab';
import { LedgerTab } from './LedgerTab';
import { LegalPrivacyModal } from './LegalPrivacyModal';
import { PortalTab } from './PortalTab';
import { PrepModeTab } from './PrepModeTab';
import { PreviewModal } from './PreviewModal';
import { RedactionModal } from './RedactionModal';
import { RemindersTab } from './RemindersTab';
import { SearchTab } from './SearchTab';
import { createDoubleEscDetector, escWillDismissSomething, quickExit } from './site/quickExit';
import { SmartHelper } from './SmartHelper';
import { TroubleshootTab } from './TroubleshootTab';
import { useConfusionTriggers } from './useConfusionTriggers';
import { mergeUndoSnapshot } from './undoRestore';
import {
  addExhibits,
  buildMatterBackupJson,
  clearMatterExhibits,
  createNewMatter,
  DEFAULT_MATTER,
  deleteMatter,
  deleteReminder,
  listMatters,
  loadExhibits,
  loadReminders,
  parseMatterBackupJson,
  removeExhibit,
  resequenceExhibits,
  saveMatter,
  saveReminder,
  saveRemindersBulk,
  updateExhibit,
} from './db';
import {
  checkDirectoryPermission,
  isFileSystemAccessSupported,
  loadExportFolderHandle,
  loadLinkedFolderHandle,
  pickDirectory,
  pickExhibitFilesWithPicker,
  readLinkedFile,
  saveExportFolderHandle,
  saveLinkedFolderHandle,
  saveSingleFileWithPickerOrDownload,
  scanDirectoryFiles,
  writeFilesToDirectory,
  type LinkedFileEntry,
} from './fileSystem';
import { loadPdfBuilder, loadPdfLib, preloadHeavyModules } from './heavyModules';
import { hasForbiddenPortalChars, sanitizePortalFilename } from './portalChecks';
import { computeSha256, findDuplicateHashes, formatExhibitCode, getUnconfirmedRestricted } from './safety';
import { exportChainOfCustodyPdf } from './integrity';
import { loadAllCachedPdfText, type CachedPdfTextRecord } from './searchIndex';
import type {
  BundleProgress,
  ExhibitItem,
  FilingDivision,
  MatterConfig,
  MaxPartMb,
  NumberingStyle,
  PortalPartRecord,
  ReminderItem,
  StampPosition,
} from './types';
import { daysUntil, formatAuDate, localIsoDate } from './auDate';
import { useToday } from './useToday';

type NavTab =
  | 'bundle'
  | 'search'
  | 'chronology'
  | 'crossref'
  | 'prep'
  | 'ledger'
  | 'reminders'
  | 'law'
  | 'portal'
  | 'troubleshoot'
  | 'about';
type FilterTab = 'all' | 'included' | 'excluded' | 'restricted' | 'duplicates';
type ThemeMode = 'light' | 'dark';

interface UndoState {
  label: string;
  previous: ExhibitItem[];
}

const THEME_STORAGE_KEY = 'courtready-theme';
const REMINDER_BANNER_KEY = 'courtready-reminder-banner';
const FONT_STORAGE_KEY = 'courtready-font-size';
const PIN_HASH_KEY = 'courtready-pin-hash';
const ONBOARDING_KEY = 'courtready-onboarding-dismissed';
const UI_MODE_KEY = 'courtready-ui-mode';
const SAMPLE_MODE_KEY = 'courtready-sample-mode';
const MORE_OPTIONS_KEY = 'courtready-more-options';

type UiMode = 'simple' | 'all';
// 'about' opens from the sidebar footer in both views, so it never forces All Tools
const SIMPLE_NAV_IDS: ReadonlySet<NavTab> = new Set(['bundle', 'reminders', 'law', 'portal', 'about']);

async function createSamplePdfFile(
  filename: string,
  heading: string,
  lines: string[],
): Promise<File> {
  const { PDFDocument, StandardFonts } = await loadPdfLib();
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  page.drawText('FICTIONAL SAMPLE DOCUMENT (FOR TESTING ONLY)', {
    x: 52,
    y: 790,
    size: 10,
    font: bold,
  });
  page.drawText(heading, {
    x: 52,
    y: 754,
    size: 16,
    font: bold,
  });
  let y = 720;
  for (const line of lines) {
    page.drawText(line, { x: 52, y, size: 11, font: regular });
    y -= 20;
  }

  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], filename, { type: 'application/pdf' });
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function BrandLogo() {
  return (
    <span className="brand-logo-svg" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
        <rect width="32" height="32" rx="7" fill="#1C2E52" />
        {/* Beam */}
        <line x1="16" y1="6" x2="16" y2="26" stroke="#F8F7F4" strokeWidth="1.5" strokeLinecap="round" />
        {/* Balance bar */}
        <line x1="8" y1="11" x2="24" y2="11" stroke="#F8F7F4" strokeWidth="1.5" strokeLinecap="round" />
        {/* Left pan */}
        <path d="M8 11 Q6 15 8 17 Q10 15 8 11Z" fill="none" stroke="#F8F7F4" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Right pan */}
        <path d="M24 11 Q22 15 24 17 Q26 15 24 11Z" fill="none" stroke="#F8F7F4" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Base */}
        <line x1="12" y1="26" x2="20" y2="26" stroke="#F8F7F4" strokeWidth="1.5" strokeLinecap="round" />
        {/* Accent dot */}
        <circle cx="16" cy="6" r="1.5" fill="#D97736" />
      </svg>
    </span>
  );
}

export interface AppProps {
  initialTab?: NavTab;
  initialSample?: boolean;
  onNavigateHome?: () => void;
  onNavigateSupport?: () => void;
}

const LAST_BACKUP_KEY = 'courtready-last-backup-at';

export function App({
  initialTab,
  initialSample = false,
  onNavigateHome,
  onNavigateSupport,
}: AppProps = {}) {
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_BACKUP_KEY);
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>(() => {
    try {
      return localStorage.getItem(FONT_STORAGE_KEY) === 'large' ? 'large' : 'normal';
    } catch {
      return 'normal';
    }
  });
  const [activeNav, setActiveNav] = useState<NavTab>(initialTab ?? 'bundle');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uiMode, setUiMode] = useState<UiMode>(() => {
    if (initialTab && !SIMPLE_NAV_IDS.has(initialTab)) {
      return 'all';
    }
    try {
      return localStorage.getItem(UI_MODE_KEY) === 'all' ? 'all' : 'simple';
    } catch {
      return 'simple';
    }
  });
  const autoSampleTriggered = useRef(false);
  const [isSampleMode, setIsSampleMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SAMPLE_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [moreOptionsOpen, setMoreOptionsOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MORE_OPTIONS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [backupOpen, setBackupOpen] = useState(false);
  useEffect(() => preloadHeavyModules(), []);
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [lastPdfExported, setLastPdfExported] = useState(false);

  const toggleMoreOptions = () => {
    const next = !moreOptionsOpen;
    setMoreOptionsOpen(next);
    try {
      localStorage.setItem(MORE_OPTIONS_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const setSampleFlag = (val: boolean) => {
    setIsSampleMode(val);
    try {
      localStorage.setItem(SAMPLE_MODE_KEY, val ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const toggleUiMode = () => {
    const next: UiMode = uiMode === 'simple' ? 'all' : 'simple';
    setUiMode(next);
    try {
      localStorage.setItem(UI_MODE_KEY, next);
    } catch {
      // ignore
    }
    if (next === 'simple' && !SIMPLE_NAV_IDS.has(activeNav)) {
      setActiveNav('bundle');
    }
  };

  // Quick Hide & PIN Lock
  const [pinHash, setPinHash] = useState<string>(() => {
    try {
      return localStorage.getItem(PIN_HASH_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isHidden, setIsHidden] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(PIN_HASH_KEY));
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isHidden && pinHash && window.matchMedia?.('(pointer: fine)').matches) {
      pinInputRef.current?.focus();
    }
  }, [isHidden, pinHash]);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [spotlight, setSpotlight] = useState<{ selector: string; label: string } | null>(null);
  const [archiveMode, setArchiveMode] = useState<'export' | 'import' | null>(null);
  const [archivePassword, setArchivePassword] = useState('');
  const [pendingArchiveFile, setPendingArchiveFile] = useState<File | null>(null);
  // The password field only exists after the next render
  const focusArchivePassword = () =>
    window.setTimeout(() => document.getElementById('archivePassword')?.focus(), 0);
  const startBackup = () => {
    setPendingArchiveFile(null);
    setArchivePassword('');
    setArchiveMode('export');
    focusArchivePassword();
  };

  const [matters, setMatters] = useState<MatterConfig[]>([DEFAULT_MATTER]);
  const [matter, setMatter] = useState<MatterConfig>(DEFAULT_MATTER);
  const [exhibits, setExhibits] = useState<ExhibitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnMsg, setWarnMsg] = useState<string | null>(null);
  const [pendingExport, setPendingExport] = useState<{
    type: 'pdf' | 'zip';
    saveToFolder: boolean;
  } | null>(null);
  const [topbarMenuOpen, setTopbarMenuOpen] = useState(false);
  const topbarMenuRef = useRef<HTMLDivElement | null>(null);
  const topbarMoreRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!topbarMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (topbarMenuRef.current?.contains(target) || topbarMoreRef.current?.contains(target)) return;
      setTopbarMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setTopbarMenuOpen(false);
      topbarMoreRef.current?.focus();
    };
    // Widening the window hides the dropdown; left open, it would swallow the first Esc of Quick Exit
    const wideLayout = window.matchMedia('(min-width: 961px)');
    const onLayoutChange = () => {
      if (wideLayout.matches) setTopbarMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    wideLayout.addEventListener('change', onLayoutChange);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      wideLayout.removeEventListener('change', onLayoutChange);
    };
  }, [topbarMenuOpen]);

  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const [confirmAction, setConfirmAction] = useState<'delete-matter' | 'clear-all' | null>(null);
  const [previewState, setPreviewState] = useState<{
    title: string;
    bytes: Uint8Array | null;
  }>({ title: '', bytes: null });
  const [progress, setProgress] = useState<BundleProgress>({
    phase: 'idle',
    message: '',
    percent: 0,
  });
  const isBusy = progress.phase === 'building';

  // File System Access API state
  const [linkedFolderHandle, setLinkedFolderHandle] = useState<FileSystemDirectoryHandle | null>(
    null,
  );
  const [linkedFolderPerm, setLinkedFolderPerm] = useState<PermissionState | 'unknown'>('unknown');
  const [linkedFiles, setLinkedFiles] = useState<LinkedFileEntry[]>([]);
  const [linkedPanelOpen, setLinkedPanelOpen] = useState(true);
  const [scanningFolder, setScanningFolder] = useState(false);
  const [folderReview, setFolderReview] = useState<{
    name: string;
    files: SortedFolderFile[];
    adding: { done: number; total: number } | null;
  } | null>(null);
  const [readingFolder, setReadingFolder] = useState(false);
  const stopAdding = useRef(false);
  const [exportFolderHandle, setExportFolderHandle] = useState<FileSystemDirectoryHandle | null>(
    null,
  );
  const [exportFolderPerm, setExportFolderPerm] = useState<PermissionState | 'unknown'>('unknown');

  // Local PDF text search cache
  const [textCache, setTextCache] = useState<Map<string, CachedPdfTextRecord>>(new Map());

  // Reminders, Redaction & Integrity modals
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [reminderBannerEnabled, setReminderBannerEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REMINDER_BANNER_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [reminderStatus, setReminderStatus] = useState<'loading' | 'failed' | 'ready'>('loading');
  // Lets a finished read or write check which matter is on screen now
  const activeMatterId = useRef(matter.id);
  useLayoutEffect(() => {
    activeMatterId.current = matter.id;
  }, [matter.id]);
  const [reminderBannerDismissed, setReminderBannerDismissed] = useState(false);
  const [redactExhibit, setRedactExhibit] = useState<ExhibitItem | null>(null);
  const [integrityExhibit, setIntegrityExhibit] = useState<ExhibitItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const archiveInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const fsSupported = isFileSystemAccessSupported();

  const {
    hintsEnabled,
    setHints,
    activeNudge,
    dismissNudge,
    recordValidationError,
    recordExhibitAdded,
    recordExhibitRemoved,
    recordTroubleshootVisit,
  } = useConfusionTriggers(
    activeNav,
    activeNav === 'bundle' || activeNav === 'portal' || activeNav === 'troubleshoot',
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font', fontSize);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, fontSize);
    } catch {
      // ignore
    }
  }, [fontSize]);

  useEffect(() => {
    let active = true;
    listMatters()
      .then(async (all) => {
        if (!active) return;
        setMatters(all);
        const current = all[0] ?? DEFAULT_MATTER;
        setMatter(current);
        const ex = await loadExhibits(current.id);
        const rems = await loadReminders(current.id);
        if (active) {
          setExhibits(ex);
          setReminders(rems);
          setReminderStatus('ready');
        }
      })
      .catch((err) => {
        if (active) {
          setReminderStatus('failed');
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load local database.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    loadAllCachedPdfText()
      .then((map) => {
        if (active) setTextCache(map);
      })
      .catch(() => {
        // Non-fatal
      });

    if (fsSupported) {
      loadLinkedFolderHandle()
        .then(async (handle) => {
          if (!active || !handle) return;
          setLinkedFolderHandle(handle);
          const perm = await checkDirectoryPermission(handle, 'read', false);
          if (!active) return;
          setLinkedFolderPerm(perm);
          if (perm === 'granted') {
            const files = await scanDirectoryFiles(handle);
            if (active) setLinkedFiles(files);
          }
        })
        .catch(() => {
          // Non-fatal
        });

      loadExportFolderHandle()
        .then(async (handle) => {
          if (!active || !handle) return;
          setExportFolderHandle(handle);
          const perm = await checkDirectoryPermission(handle, 'readwrite', false);
          if (active) setExportFolderPerm(perm);
        })
        .catch(() => {
          // Non-fatal
        });
    }

    return () => {
      active = false;
    };
  }, [fsSupported]);

  useEffect(() => {
    const isDoubleEsc = createDoubleEscDetector();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (activeNav === 'bundle') {
          searchInputRef.current?.focus();
        } else {
          setActiveNav('search');
        }
        return;
      }
      if (e.key === 'Escape') {
        if (e.shiftKey) {
          e.preventDefault();
          quickExit();
          return;
        }
        const dismisses = escWillDismissSomething(e.target);
        if (isDoubleEsc({ repeat: e.repeat, dismisses, at: Date.now() })) quickExit();
      }
    };
    // Capture phase: see open dialogs before their own Esc handlers close them.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeNav]);

  useEffect(() => {
    if (!undoState) return;
    const timer = window.setTimeout(() => setUndoState(null), 10000);
    return () => window.clearTimeout(timer);
  }, [undoState]);

  const duplicateHashes = useMemo(() => findDuplicateHashes(exhibits), [exhibits]);
  const unconfirmedRestricted = useMemo(() => getUnconfirmedRestricted(exhibits), [exhibits]);
  const activeExhibits = useMemo(() => exhibits.filter((e) => !e.excluded), [exhibits]);

  const counts = useMemo(
    () => ({
      all: exhibits.length,
      included: activeExhibits.length,
      excluded: exhibits.length - activeExhibits.length,
      restricted: exhibits.filter((e) => Boolean(e.restrictedReason)).length,
      duplicates: exhibits.filter((e) => duplicateHashes.has(e.sha256)).length,
    }),
    [exhibits, activeExhibits.length, duplicateHashes],
  );

  const filteredExhibits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exhibits
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (filterTab === 'included' && item.excluded) return false;
        if (filterTab === 'excluded' && !item.excluded) return false;
        if (filterTab === 'restricted' && !item.restrictedReason) return false;
        if (filterTab === 'duplicates' && !duplicateHashes.has(item.sha256)) return false;
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.fileName.toLowerCase().includes(q) ||
          item.date.toLowerCase().includes(q)
        );
      });
  }, [exhibits, filterTab, searchQuery, duplicateHashes]);

  const totalSizeBytes = useMemo(
    () => activeExhibits.reduce((sum, item) => sum + item.sizeBytes, 0),
    [activeExhibits],
  );

  const estimatedBundlePages = useMemo(() => {
    const exhibitPages = activeExhibits.reduce(
      (sum, item) => sum + item.pageCount + (matter.includeAnnexureCerts ? 1 : 0),
      0,
    );
    if (activeExhibits.length === 0) return 0;
    const cover = matter.includeCoverPage ? 1 : 0;
    const estIndex = Math.max(1, Math.ceil(activeExhibits.length / 24));
    return cover + estIndex + exhibitPages;
  }, [activeExhibits, matter.includeAnnexureCerts, matter.includeCoverPage]);

  const estimatedParts = useMemo(() => {
    if (activeExhibits.length === 0) return 0;
    if (matter.maxPartMb === 0) return 1;
    const capBytes = matter.maxPartMb * 1024 * 1024;
    return Math.max(1, Math.ceil(totalSizeBytes / Math.max(1, capBytes - 180 * 1024)));
  }, [activeExhibits.length, matter.maxPartMb, totalSizeBytes]);

  const pageRanges = useMemo(() => {
    let cursor = 1;
    return exhibits.map((item) => {
      if (item.excluded) return 'Excluded';
      const pages = item.pageCount + (matter.includeAnnexureCerts ? 1 : 0);
      const start = cursor;
      const end = cursor + pages - 1;
      cursor = end + 1;
      return start === end ? `p. ${start}` : `pp. ${start}-${end}`;
    });
  }, [exhibits, matter.includeAnnexureCerts]);

  const updateMatterState = (next: MatterConfig) => {
    setMatter(next);
    setMatters((prev) => prev.map((m) => (m.id === next.id ? next : m)));
    void saveMatter(next);
  };

  const handleMatterField = <K extends keyof MatterConfig>(field: K, value: MatterConfig[K]) => {
    updateMatterState({ ...matter, [field]: value });
  };

  const refreshReminders = async (matterId: string) => {
    setReminders([]);
    setReminderStatus('loading');
    try {
      const rows = await loadReminders(matterId);
      if (activeMatterId.current !== matterId) return;
      mergeReminders(rows, true);
      setReminderStatus('ready');
    } catch {
      if (activeMatterId.current === matterId) setReminderStatus('failed');
    }
  };

  const handleSwitchMatter = async (id: string) => {
    const found = matters.find((m) => m.id === id);
    if (!found) return;
    setErrorMsg(null);
    setWarnMsg(null);
    setPendingExport(null);
    setUndoState(null);
    setMatter(found);
    await Promise.all([loadExhibits(found.id).then(setExhibits), refreshReminders(found.id)]);
  };

  const handleCreateMatter = async () => {
    const created = await createNewMatter(`Matter ${matters.length + 1}`);
    setMatters((prev) => [created, ...prev]);
    setMatter(created);
    setExhibits([]);
    setReminders([]);
    setReminderStatus('ready');
    setPendingExport(null);
    setWarnMsg(null);
    setUndoState(null);
  };

  const handleDeleteMatter = async () => {
    if (matters.length <= 1) return;
    // A pending undo belongs to this matter; applying it later would overwrite the next one.
    setUndoState(null);
    setPendingExport(null);
    setWarnMsg(null);
    await deleteMatter(matter.id);
    const remaining = matters.filter((m) => m.id !== matter.id);
    setMatters(remaining);
    const next = remaining[0];
    setMatter(next);
    await Promise.all([loadExhibits(next.id).then(setExhibits), refreshReminders(next.id)]);
  };

  const handleAutoRenumber = async () => {
    const renumbered = exhibits.map((ex, idx) => ({
      ...ex,
      order: idx,
      code: formatExhibitCode(matter.exhibitPrefix, idx + 1, matter.numberingStyle),
    }));
    setExhibits(renumbered);
    await resequenceExhibits(renumbered);
  };

  /** Returns how many files were added. Failures are shown in the error banner. */
  const ingestFileArray = async (
    files: File[],
    /** Called before each file. Return false to stop and keep what was read so far. */
    beforeFile?: (index: number) => boolean,
  ): Promise<number> => {
    if (files.length === 0) return 0;
    setErrorMsg(null);
    setWarnMsg(null);

    const existingHashes = new Set(exhibits.map((e) => e.sha256).filter(Boolean));
    const baseOrder = exhibits.length;
    const added: ExhibitItem[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const [index, file] of files.entries()) {
      if (beforeFile && !beforeFile(index)) break;
      try {
        const { inspectFile } = await loadPdfBuilder();
        const info = await inspectFile(file);
        if (existingHashes.has(info.sha256)) {
          warnings.push(`Duplicate content detected: "${info.fileName}" matches an existing file.`);
        }
        existingHashes.add(info.sha256);
        if (info.restrictedReason) {
          warnings.push(
            `Restricted filename flagged: "${info.fileName}" (${info.restrictedReason}).`,
          );
        }

        const indexNum = baseOrder + added.length + 1;
        const cleanDesc = info.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        added.push({
          id: crypto.randomUUID(),
          matterId: matter.id,
          order: baseOrder + added.length,
          code: formatExhibitCode(matter.exhibitPrefix, indexNum, matter.numberingStyle),
          date: '',
          description: cleanDesc,
          fileName: info.fileName,
          mimeType: info.mimeType,
          kind: info.kind,
          pageCount: info.pageCount,
          sizeBytes: info.sizeBytes,
          sha256: info.sha256,
          excluded: Boolean(info.restrictedReason),
          restrictedReason: info.restrictedReason,
          restrictedConfirmed: false,
          data: info.data,
          addedAt: Date.now(),
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to add ${file.name}`);
      }
    }

    if (added.length > 0) {
      try {
        await addExhibits(added);
      } catch {
        setErrorMsg(
          'These files were not added. Your browser may be out of storage space. Try fewer files at a time.',
        );
        return 0;
      }
      setExhibits((prev) => [...prev, ...added]);
      recordExhibitAdded();
    }
    if (warnings.length > 0) setWarnMsg(warnings.join(' '));
    if (errors.length > 0) {
      const joined = [...new Set(errors)].join(' ');
      setErrorMsg(joined);
      recordValidationError(joined);
    }
    return added.length;
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await ingestFileArray(Array.from(fileList));
  };

  const handleAddFilesClick = async () => {
    if (fsSupported) {
      try {
        const picked = await pickExhibitFilesWithPicker();
        if (picked !== null) {
          await ingestFileArray(picked);
          return;
        }
      } catch {
        // Fallback to hidden input
      }
    }
    fileInputRef.current?.click();
  };

  const reviewFolder = async (name: string, load: () => Promise<FolderFile[]>) => {
    setErrorMsg(null);
    setReadingFolder(true);
    try {
      const files = await sortFolderFiles(await load(), exhibits);
      if (files.length === 0) setErrorMsg('There are no files in that folder.');
      else setFolderReview({ name, files, adding: null });
    } catch {
      setErrorMsg('That folder could not be read. Check that you can open it, then try again.');
    } finally {
      setReadingFolder(false);
    }
  };

  const handleFolderInput = (fileList: FileList | null) => {
    const files = Array.from(fileList ?? [], (file) => ({
      file,
      path: file.webkitRelativePath || file.name,
    }));
    if (files.length > 0) void reviewFolder(files[0].path.split('/')[0], async () => files);
  };

  const handleDrop = (data: DataTransfer) => {
    // Entries must be read before the drop event ends
    const entries = Array.from(data.items ?? [])
      .map((item) => item.webkitGetAsEntry?.() ?? null)
      .filter((entry) => entry !== null);
    if (entries.some((entry) => entry.isDirectory)) {
      const name = entries.length === 1 ? entries[0].name : '';
      void reviewFolder(name, () => readDroppedEntries(entries));
    } else {
      void handleFiles(data.files);
    }
  };

  const handleAddFolderFiles = async (files: SortedFolderFile[]) => {
    const total = files.length;
    const showProgress = (done: number) =>
      setFolderReview((prev) => prev && { ...prev, adding: { done, total } });
    stopAdding.current = false;
    showProgress(0);
    const added = await ingestFileArray(
      files.map((f) => f.file),
      (index) => {
        showProgress(index);
        return !stopAdding.current;
      },
    );
    setFolderReview(null);
    if (added > 0) {
      setProgress({
        phase: 'done',
        message: `${stopAdding.current ? 'Stopped. ' : ''}Added ${added} of ${total} file${total === 1 ? '' : 's'}.`,
        percent: 100,
      });
    }
  };

  const handleLinkFolder = async () => {
    try {
      const handle = await pickDirectory('read', 'courtready-linked');
      if (!handle) return;
      setLinkedFolderHandle(handle);
      setLinkedFolderPerm('granted');
      await saveLinkedFolderHandle(handle);
      setScanningFolder(true);
      const scanned = await scanDirectoryFiles(handle);
      setLinkedFiles(scanned);
      setLinkedPanelOpen(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to link local folder.');
    } finally {
      setScanningFolder(false);
    }
  };

  const handleRescanFolder = async () => {
    if (!linkedFolderHandle) return;
    setScanningFolder(true);
    setErrorMsg(null);
    try {
      const perm = await checkDirectoryPermission(linkedFolderHandle, 'read', true);
      setLinkedFolderPerm(perm);
      if (perm !== 'granted') {
        setWarnMsg('Read permission is required to scan the linked folder.');
        return;
      }
      const scanned = await scanDirectoryFiles(linkedFolderHandle);
      setLinkedFiles(scanned);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to rescan linked folder.');
    } finally {
      setScanningFolder(false);
    }
  };

  const handleUnlinkFolder = async () => {
    setLinkedFolderHandle(null);
    setLinkedFolderPerm('unknown');
    setLinkedFiles([]);
    await saveLinkedFolderHandle(null);
  };

  const handleAddLinkedFileToBundle = async (entry: LinkedFileEntry) => {
    const file = await readLinkedFile(entry);
    await ingestFileArray([file]);
  };

  const handlePreviewLinkedFile = async (entry: LinkedFileEntry) => {
    try {
      const file = await readLinkedFile(entry);
      const { buildExhibitPreviewPdf, inspectFile } = await loadPdfBuilder();
      const info = await inspectFile(file);
      const tempExhibit: ExhibitItem = {
        id: 'preview',
        matterId: matter.id,
        order: 0,
        code: 'PREVIEW',
        date: '',
        description: entry.fileName,
        fileName: info.fileName,
        mimeType: info.mimeType,
        kind: info.kind,
        pageCount: info.pageCount,
        sizeBytes: info.sizeBytes,
        sha256: info.sha256,
        excluded: false,
        restrictedReason: info.restrictedReason,
        restrictedConfirmed: true,
        data: info.data,
        addedAt: Date.now(),
      };
      const bytes = await buildExhibitPreviewPdf(matter, tempExhibit);
      setPreviewState({ title: `Preview: ${entry.relativePath} (Page 1)`, bytes });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to preview linked file.');
    }
  };

  const handlePickExportFolder = async () => {
    try {
      const handle = await pickDirectory('readwrite', 'courtready-export');
      if (!handle) return;
      setExportFolderHandle(handle);
      setExportFolderPerm('granted');
      await saveExportFolderHandle(handle);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to select output folder.');
    }
  };

  const handleClearExportFolder = async () => {
    setExportFolderHandle(null);
    setExportFolderPerm('unknown');
    await saveExportFolderHandle(null);
  };

  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportAnnexuresCsv = () => {
    const csv = serializeAnnexuresCsv(
      exhibits.map((ex) => ({
        code: ex.code,
        date: ex.date,
        description: ex.description,
        fileName: ex.fileName,
        excluded: ex.excluded,
      })),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(matter.fileNumber || 'courtready').replace(/[^A-Za-z0-9_-]+/g, '_')}_annexures.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAnnexuresCsv = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseAnnexuresCsv(text);
      if (rows.length === 0) {
        setErrorMsg('CSV file has no annexure rows (expected columns: code, date, description, fileName, excluded).');
        return;
      }
      let updatedCount = 0;
      const updates: Array<Promise<void>> = [];
      setExhibits((prev) =>
        prev.map((item) => {
          const match = rows.find(
            (r) =>
              (r.fileName && r.fileName.toLowerCase() === item.fileName.toLowerCase()) ||
              (r.code && r.code.toLowerCase() === item.code.toLowerCase()),
          );
          if (!match) return item;
          updatedCount += 1;
          const patch = {
            code: match.code || item.code,
            date: match.date,
            description: match.description,
            excluded: match.excluded,
          };
          updates.push(updateExhibit(item.id, patch));
          return { ...item, ...patch };
        }),
      );
      await Promise.all(updates);
      setErrorMsg(null);
      setProgress({
        phase: 'done',
        message: `Updated ${updatedCount} exhibit${updatedCount === 1 ? '' : 's'} from CSV.`,
        percent: 100,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import annexure CSV.');
    }
  };

  const handleEditField = (
    id: string,
    field: 'code' | 'date' | 'description',
    value: string,
  ) => {
    setExhibits((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
    void updateExhibit(id, { [field]: value });
  };

  const handleToggleHarman = (item: ExhibitItem) => {
    const nextVal = !item.harmanProtected;
    setExhibits((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, harmanProtected: nextVal } : it)),
    );
    setIntegrityExhibit((cur) =>
      cur && cur.id === item.id ? { ...cur, harmanProtected: nextVal } : cur,
    );
    void updateExhibit(item.id, { harmanProtected: nextVal });
  };

  // Update the list directly after a write: a failed reload would look like a failed save.
  // `keepListed` is for loads, where a reminder saved meanwhile is newer than the loaded row.
  const mergeReminders = (items: ReminderItem[], keepListed = false) => {
    const incoming = items.filter((r) => r.matterId === activeMatterId.current);
    setReminders((prev) => {
      const [older, newer] = keepListed ? [incoming, prev] : [prev, incoming];
      const newerIds = new Set(newer.map((r) => r.id));
      return [...older.filter((r) => !newerIds.has(r.id)), ...newer].sort(
        (a, b) => a.dueAt - b.dueAt,
      );
    });
  };

  const handleSaveReminder = async (item: ReminderItem) => {
    await saveReminder(item);
    mergeReminders([item]);
  };

  const handleSaveRemindersBulk = async (items: ReminderItem[]) => {
    await saveRemindersBulk(items);
    mergeReminders(items);
  };

  const handleDeleteReminder = async (id: string) => {
    await deleteReminder(id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const handleToggleReminderBanner = (enabled: boolean) => {
    setReminderBannerEnabled(enabled);
    try {
      localStorage.setItem(REMINDER_BANNER_KEY, String(enabled));
    } catch {
      // ignore
    }
  };

  const handleExportChainOfCustody = async () => {
    setErrorMsg(null);
    try {
      const bytes = await exportChainOfCustodyPdf(matter, exhibits);
      downloadBlob(
        new Blob([bytes.slice().buffer], { type: 'application/pdf' }),
        'chain-of-custody-certificate.pdf',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to export the Chain of Custody PDF.');
    }
  };

  const handleToggleExclude = (item: ExhibitItem) => {
    const nextExcluded = !item.excluded;
    const patch = {
      excluded: nextExcluded,
      restrictedConfirmed: item.restrictedReason ? !nextExcluded : item.restrictedConfirmed,
    };
    setExhibits((prev) => prev.map((it) => (it.id === item.id ? { ...it, ...patch } : it)));
    void updateExhibit(item.id, patch);
  };

  const applyReorder = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= exhibits.length) return;
    const next = [...exhibits];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const reordered = next.map((item, idx) => ({ ...item, order: idx }));
    setExhibits(reordered);
    await resequenceExhibits(reordered);
  };

  const handleMoveExhibit = (id: string, fromIdx: number, toIdx: number) => {
    // At either end the pressed button becomes disabled, so keep keyboard focus in the row
    if (toIdx === 0 || toIdx === exhibits.length - 1) {
      document.getElementById(`row-more-btn-${id}`)?.focus();
    }
    void applyReorder(fromIdx, toIdx);
  };

  const handleDelete = async (id: string) => {
    const target = exhibits.find((e) => e.id === id);
    if (!target) return;
    setUndoState({ label: `Removed "${target.code}"`, previous: exhibits });
    const next = exhibits
      .filter((it) => it.id !== id)
      .map((item, idx) => ({ ...item, order: idx }));
    setExhibits(next);
    await removeExhibit(id);
    await resequenceExhibits(next);
    recordExhibitRemoved();
  };

  const handleClearExcluded = async () => {
    const excluded = exhibits.filter((e) => e.excluded);
    if (excluded.length === 0) return;
    setUndoState({
      label: `Cleared ${excluded.length} excluded exhibit(s)`,
      previous: exhibits,
    });
    const kept = exhibits
      .filter((e) => !e.excluded)
      .map((item, idx) => ({ ...item, order: idx }));
    setFilterTab('all'); // the filtered list would now be empty
    setExhibits(kept);
    for (const ex of excluded) {
      await removeExhibit(ex.id);
    }
    await resequenceExhibits(kept);
  };

  const handleRemoveDuplicates = async () => {
    const seen = new Set<string>();
    const kept: ExhibitItem[] = [];
    const removed: ExhibitItem[] = [];

    for (const ex of exhibits) {
      if (ex.sha256 && seen.has(ex.sha256)) {
        removed.push(ex);
      } else {
        if (ex.sha256) seen.add(ex.sha256);
        kept.push(ex);
      }
    }
    if (removed.length === 0) return;

    setUndoState({
      label: `Removed ${removed.length} duplicate(s)`,
      previous: exhibits,
    });
    const resequenced = kept.map((item, idx) => ({ ...item, order: idx }));
    setFilterTab('all'); // the filtered list would now be empty
    setExhibits(resequenced);
    for (const ex of removed) {
      await removeExhibit(ex.id);
    }
    await resequenceExhibits(resequenced);
  };

  const handleExcludeRestricted = async () => {
    const targets = exhibits.filter((e) => e.restrictedReason && !e.excluded);
    if (targets.length === 0) return;
    setExhibits((prev) =>
      prev.map((e) =>
        e.restrictedReason && !e.excluded
          ? { ...e, excluded: true, restrictedConfirmed: false }
          : e,
      ),
    );
    for (const ex of targets) {
      await updateExhibit(ex.id, { excluded: true, restrictedConfirmed: false });
    }
  };

  const handleSortByDate = async () => {
    const sorted = [...exhibits].sort((a, b) => {
      if (!a.date && !b.date) return a.order - b.order;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date.localeCompare(b.date);
    });
    const resequenced = sorted.map((item, idx) => ({ ...item, order: idx }));
    setExhibits(resequenced);
    await resequenceExhibits(resequenced);
  };

  const handleSanitizeFilenames = async () => {
    if (hasForbiddenPortalChars(matter.fileNumber)) {
      handleMatterField('fileNumber', sanitizePortalFilename(matter.fileNumber));
    }
    const updated = exhibits.map((ex) =>
      hasForbiddenPortalChars(ex.fileName)
        ? { ...ex, fileName: sanitizePortalFilename(ex.fileName) }
        : ex,
    );
    setExhibits(updated);
    for (const ex of updated) {
      if (exhibits.find((orig) => orig.id === ex.id)?.fileName !== ex.fileName) {
        await updateExhibit(ex.id, { fileName: ex.fileName });
      }
    }
  };

  const handleUndo = async () => {
    if (!undoState) return;
    const restored = mergeUndoSnapshot(undoState.previous, exhibits, (n) =>
      formatExhibitCode(matter.exhibitPrefix, n, matter.numberingStyle),
    );
    setUndoState(null);
    await clearMatterExhibits(matter.id);
    await addExhibits(restored);
    setExhibits(restored);
  };

  const handleClearAll = async () => {
    if (exhibits.length === 0) return;
    setUndoState({ label: 'Cleared all exhibits', previous: exhibits });
    setExhibits([]);
    setSampleFlag(false);
    await clearMatterExhibits(matter.id);
  };

  const handleLoadSampleBundle = async () => {
    if (isBusy) return;
    setErrorMsg(null);
    try {
      const sampleFiles = await Promise.all([
        createSamplePdfFile('Sample_Email_School_Pickup.pdf', 'Sample Email — School Pickup', [
          'Date: 12 August 2026',
          'From: Parent A (fictional@example.invalid)',
          'To: Parent B (fictional2@example.invalid)',
          'Subject: Friday school pickup confirmation',
          '',
          'Hi, confirming I will collect Sam from Northside Primary at 3:15 PM',
          'this Friday as agreed in our parenting schedule.',
        ]),
        createSamplePdfFile('Sample_Receipt_Childcare_Fees.pdf', 'Sample Receipt — Childcare Gap Fee', [
          'Date: 3 September 2026',
          'Provider: Harbourside Early Learning (Sample Only)',
          'Receipt No: INV-00412',
          'Amount Paid: $184.50 AUD',
          '',
          'Description: Fortnightly out-of-pocket gap fee for care.',
        ]),
        createSamplePdfFile(
          'Sample_Letter_Mediation_Confirm.pdf',
          'Sample Letter — Mediation Booking',
          [
            'Date: 15 October 2026',
            'Service: Community Family Dispute Resolution (Sample Only)',
            '',
            'This fictional letter confirms an intake session was booked for',
            'family dispute resolution.',
          ],
        ),
      ]);
      const addedCount = await ingestFileArray(sampleFiles);
      // Otherwise real exhibits added later would be labelled, and cleared, as examples
      if (addedCount > 0) setSampleFlag(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create example bundle.');
    }
  };

  const handleClearSampleBundle = async () => {
    setExhibits([]);
    setSampleFlag(false);
    setUndoState(null);
    await clearMatterExhibits(matter.id);
  };

  useEffect(() => {
    if (!initialSample || loading || autoSampleTriggered.current) return;
    autoSampleTriggered.current = true;
    if (exhibits.length > 0) return;
    const timer = window.setTimeout(() => {
      void handleLoadSampleBundle();
    }, 0);
    return () => window.clearTimeout(timer);
  });

  const runExport = async (
    type: 'pdf' | 'zip',
    saveToFolder = false,
    bypassRestrictedCheck = false,
  ) => {
    if (activeExhibits.length === 0) {
      setErrorMsg('No included exhibits to export.');
      return;
    }
    if (!bypassRestrictedCheck && unconfirmedRestricted.length > 0) {
      setPendingExport({ type, saveToFolder });
      setWarnMsg(
        `Export paused: ${unconfirmedRestricted.length} restricted-flagged file(s) are included (${unconfirmedRestricted
          .map((e) => e.fileName)
          .join(', ')}). Confirm below or exclude them first.`,
      );
      return;
    }

    setPendingExport(null);
    setErrorMsg(null);
    setProgress({ phase: 'building', message: 'Starting export…', percent: 5 });

    try {
      if (type === 'pdf') {
        const { buildBundleExport } = await loadPdfBuilder();
        const result = await buildBundleExport(matter, exhibits, (percent, message) => {
          setProgress({ phase: 'building', message, percent });
        });

        if (saveToFolder && exportFolderHandle) {
          const written = await writeFilesToDirectory(exportFolderHandle, result.files);
          setExportFolderPerm('granted');
          setProgress({
            phase: 'done',
            message: `Saved ${written.length} PDF file(s) to "${exportFolderHandle.name}".`,
            percent: 100,
          });
        } else if (result.files.length === 1) {
          await saveSingleFileWithPickerOrDownload(
            result.files[0].name,
            result.files[0].bytes,
            'application/pdf',
            downloadBlob,
          );
          setProgress({
            phase: 'done',
            message: `Exported ${result.files[0].name}.`,
            percent: 100,
          });
        } else {
          for (const f of result.files) {
            downloadBlob(new Blob([f.bytes.slice().buffer], { type: 'application/pdf' }), f.name);
          }
          setProgress({
            phase: 'done',
            message: `Downloaded ${result.files.length} PDF file(s).`,
            percent: 100,
          });
        }

        if (result.warnings.length > 0) {
          setWarnMsg(result.warnings.join(' '));
        }
        setLastPdfExported(true);
      } else {
        const { buildBundleZip } = await loadPdfBuilder();
        const { blob, warnings } = await buildBundleZip(matter, exhibits, (percent, message) => {
          setProgress({ phase: 'building', message, percent });
        });
        const baseName = (matter.fileNumber || 'CourtReady_Bundle').replace(/[^a-zA-Z0-9_-]/g, '_');
        const zipName = `${baseName}_Exhibits.zip`;

        if (saveToFolder && exportFolderHandle) {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          await writeFilesToDirectory(exportFolderHandle, [{ name: zipName, bytes }]);
          setExportFolderPerm('granted');
          setProgress({
            phase: 'done',
            message: `Saved ${zipName} to "${exportFolderHandle.name}".`,
            percent: 100,
          });
        } else {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          await saveSingleFileWithPickerOrDownload(
            zipName,
            bytes,
            'application/zip',
            downloadBlob,
          );
          setProgress({ phase: 'done', message: `Exported ${zipName}.`, percent: 100 });
        }

        if (warnings.length > 0) {
          setWarnMsg(warnings.join(' '));
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      setErrorMsg(msg);
      recordValidationError(msg);
      setProgress({ phase: 'error', message: msg, percent: 0 });
    }
  };

  const handleConfirmRestrictedAndExport = async () => {
    for (const ex of unconfirmedRestricted) {
      await updateExhibit(ex.id, { restrictedConfirmed: true });
    }
    setExhibits((prev) =>
      prev.map((ex) =>
        !ex.excluded && ex.restrictedReason ? { ...ex, restrictedConfirmed: true } : ex,
      ),
    );
    if (pendingExport) {
      await runExport(pendingExport.type, pendingExport.saveToFolder, true);
    }
  };

  const handlePreviewIndex = async () => {
    try {
      const { buildIndexPreviewPdf } = await loadPdfBuilder();
      const bytes = await buildIndexPreviewPdf(matter, exhibits);
      setPreviewState({ title: 'Preview: 00_Index.pdf', bytes });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to preview index.');
    }
  };

  const handlePreviewExhibit = async (exhibit: ExhibitItem) => {
    try {
      const { buildExhibitPreviewPdf } = await loadPdfBuilder();
      const bytes = await buildExhibitPreviewPdf(matter, exhibit);
      setPreviewState({
        title: `Preview: ${exhibit.code} — ${exhibit.fileName} (Page 1)`,
        bytes,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to preview exhibit.');
    }
  };

  const handleSetPin = async () => {
    if (pinHash) {
      setPinHash('');
      localStorage.removeItem(PIN_HASH_KEY);
      return;
    }
    const chosen = window.prompt('Enter a 4–6 digit PIN to lock this device locally:');
    if (!chosen) return;
    if (!/^\d{4,6}$/.test(chosen.trim())) {
      setErrorMsg('PIN must be 4 to 6 digits.');
      return;
    }
    const hash = await computeSha256(new TextEncoder().encode(chosen.trim()).buffer);
    setPinHash(hash);
    localStorage.setItem(PIN_HASH_KEY, hash);
  };

  const handleUnlockAttempt = async () => {
    if (!pinHash) {
      setIsHidden(false);
      return;
    }
    const hash = await computeSha256(new TextEncoder().encode(pinInput.trim()).buffer);
    if (hash === pinHash) {
      setPinInput('');
      setPinError(null);
      setIsHidden(false);
    } else {
      setPinError('Incorrect PIN.');
    }
  };

  const handleExportEncryptedArchive = async () => {
    try {
      const localData = collectBackupLocalData();
      const bytes = await exportEncryptedArchive(
        matter,
        exhibits,
        reminders,
        archivePassword,
        localData,
      );
      const base = (matter.fileNumber || matter.bundleTitle || 'matter').replace(
        /[^a-zA-Z0-9_-]/g,
        '_',
      );
      downloadBlob(new Blob([bytes.slice().buffer], { type: 'application/octet-stream' }), `${base}.courtready`);
      const stamped = localIsoDate();
      setLastBackupAt(stamped);
      try {
        localStorage.setItem(LAST_BACKUP_KEY, stamped);
      } catch {
        // Ignore storage errors
      }
      setArchiveMode(null);
      setArchivePassword('');
      setProgress({
        phase: 'done',
        message: 'Encrypted .courtready archive saved (includes exhibits, reminders, chronology, ledger & notes).',
        percent: 100,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Encrypted export failed.');
    }
  };

  const handleImportEncryptedArchive = async () => {
    if (!pendingArchiveFile) return;
    try {
      const restored = assignNewIds(
        await importEncryptedArchive(await pendingArchiveFile.arrayBuffer(), archivePassword),
      );
      const restoredMatter: MatterConfig = { ...restored.matter, updatedAt: Date.now() };
      const { exhibits: restoredExhibits, reminders: restoredReminders } = restored;
      await saveMatter(restoredMatter);
      if (restoredExhibits.length > 0) await addExhibits(restoredExhibits);
      if (restoredReminders.length > 0) await saveRemindersBulk(restoredReminders);
      const localSections = restoreBackupLocalData(restored.localData);
      setMatters((prev) => [restoredMatter, ...prev]);
      setMatter(restoredMatter);
      setUndoState(null);
      setExhibits(restoredExhibits);
      setReminders(restoredReminders);
      setReminderStatus('ready');
      setArchiveMode(null);
      setArchivePassword('');
      setPendingArchiveFile(null);
      setProgress({
        phase: 'done',
        message: `Restored "${restoredMatter.bundleTitle}" (${restoredExhibits.length} exhibits, ${restoredReminders.length} reminders${localSections > 0 ? `, ${localSections} saved tool section${localSections === 1 ? '' : 's'}` : ''}).`,
        percent: 100,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to decrypt .courtready archive.');
    }
  };

  const handleExportJson = () => {
    const backup = buildMatterBackupJson(matter, exhibits);
    const baseName = (matter.fileNumber || matter.bundleTitle || 'matter').replace(
      /[^a-zA-Z0-9_-]/g,
      '_',
    );
    downloadBlob(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      `${baseName}_backup.json`,
    );
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = parseMatterBackupJson(await file.text());
      const nextMatter: MatterConfig = {
        ...matter,
        ...parsed.matter,
        id: matter.id,
        updatedAt: Date.now(),
      };
      updateMatterState(nextMatter);
      setWarnMsg(
        `Imported matter config "${nextMatter.bundleTitle}" (metadata only — ${parsed.exhibits.length} exhibit entries in backup; attach source PDFs/images locally if needed).`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import JSON backup.');
    }
  };

  const totalActiveBytes = useMemo(
    () => activeExhibits.reduce((sum, item) => sum + item.sizeBytes, 0),
    [activeExhibits],
  );
  const totalExhibitPages = useMemo(
    () =>
      activeExhibits.reduce(
        (sum, item) => sum + item.pageCount + (matter.includeAnnexureCerts ? 1 : 0),
        0,
      ),
    [activeExhibits, matter.includeAnnexureCerts],
  );
  const rule508Exceeded =
    (matter.filingDivision === 'div2' &&
      (activeExhibits.length > 5 || totalExhibitPages > 10)) ||
    (matter.filingDivision === 'div1' &&
      (activeExhibits.length > 10 || totalExhibitPages > 25));
  const exceeds30MbUnsplit = totalActiveBytes > 30 * 1024 * 1024 && matter.maxPartMb === 0;
  const missingDeponent = activeExhibits.length > 0 && !matter.deponent.trim();

  const unlabelledExhibits = activeExhibits.filter((e) => !e.code.trim() || !e.description.trim());
  const focusFirstUnlabelled = () => {
    const [first] = unlabelledExhibits;
    if (!first) return;
    setFilterTab('all');
    setSearchQuery('');
    const field = first.code.trim() ? 'description' : 'code';
    window.setTimeout(() => document.getElementById(`exhibit-${field}-${first.id}`)?.focus(), 0);
  };
  // Filters with nothing in them stay hidden, unless one is still selected
  const visibleFilters = (
    [
      ['all', `All (${counts.all})`, true],
      ['included', `Included (${counts.included})`, counts.excluded > 0],
      ['excluded', `Excluded (${counts.excluded})`, counts.excluded > 0],
      ['restricted', `Restricted (${counts.restricted})`, counts.restricted > 0],
      ['duplicates', `Duplicates (${counts.duplicates})`, counts.duplicates > 0],
    ] as Array<[FilterTab, string, boolean]>
  ).filter(([tab, , hasItems]) => hasItems || filterTab === tab);

  const statusFlags: string[] = [];
  if (missingDeponent) statusFlags.push('Missing Deponent name');
  if (unlabelledExhibits.length > 0) {
    statusFlags.push(
      `${unlabelledExhibits.length} exhibit${unlabelledExhibits.length === 1 ? '' : 's'} missing a code or description`,
    );
  }
  if (unconfirmedRestricted.length > 0) {
    statusFlags.push(`${unconfirmedRestricted.length} restricted-filename warning(s)`);
  }
  if (counts.duplicates > 0) {
    statusFlags.push(`${counts.duplicates} possible SHA-256 duplicate(s)`);
  }
  if (rule508Exceeded) {
    statusFlags.push(
      matter.filingDivision === 'div2'
        ? `Exceeds Div 2 Rule 5.08 limit (${activeExhibits.length}/5 annexures, ${totalExhibitPages}/10 pp)`
        : `Exceeds Div 1 Rule 5.08 limit (${activeExhibits.length}/10 annexures, ${totalExhibitPages}/25 pp)`,
    );
  }
  if (exceeds30MbUnsplit) {
    statusFlags.push('Exceeds 30 MB portal cap — enable Split Limit: 30 MB');
  }

  const warningCount =
    unconfirmedRestricted.length +
    (counts.duplicates > 0 ? 1 : 0) +
    (hasForbiddenPortalChars(matter.fileNumber) ||
    activeExhibits.some((e) => hasForbiddenPortalChars(e.fileName))
      ? 1
      : 0);
  const canDragRows = !isBusy && filterTab === 'all' && !searchQuery.trim();
  const bundledFileNames = useMemo(
    () => new Set(exhibits.map((e) => e.fileName.toLowerCase())),
    [exhibits],
  );

  const today = useToday();
  const dueSoonCount = useMemo(() => {
    return reminders.filter((r) => !r.completed && daysUntil(r.dueDate, today) <= 7).length;
  }, [reminders, today]);

  const urgentTodayCount = useMemo(() => {
    return reminders.filter((r) => !r.completed && daysUntil(r.dueDate, today) <= 0).length;
  }, [reminders, today]);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof Layers;
    badge?: string | number;
    badgeTone?: 'default' | 'warn';
  }> = [
    {
      id: 'bundle',
      label: 'Bundle & Exhibits',
      icon: Layers,
      badge: activeExhibits.length,
    },
    {
      id: 'search',
      label: 'File Search',
      icon: Search,
      badge: exhibits.length + linkedFiles.length,
    },
    {
      id: 'chronology',
      label: 'Chronology',
      icon: Calendar,
    },
    {
      id: 'crossref',
      label: 'Affidavit Cross-Ref',
      icon: ClipboardCheck,
    },
    {
      id: 'prep',
      label: 'Prep Mode',
      icon: Pin,
    },
    {
      id: 'ledger',
      label: 'Costs & Trust',
      icon: DollarSign,
    },
    {
      id: 'reminders',
      label: 'Reminders',
      icon: Bell,
      badge: dueSoonCount > 0 ? dueSoonCount : undefined,
      badgeTone: dueSoonCount > 0 ? 'warn' : 'default',
    },
    {
      id: 'law',
      label: 'Law Library',
      icon: BookOpen,
      badge: 9,
    },
    {
      id: 'portal',
      label: 'Portal & Export',
      icon: Send,
      badge: estimatedParts > 0 ? `${estimatedParts}p` : undefined,
    },
    {
      id: 'troubleshoot',
      label: 'Troubleshoot',
      icon: Wrench,
      badge: warningCount > 0 ? warningCount : undefined,
      badgeTone: warningCount > 0 ? 'warn' : 'default',
    },
  ];
  const simpleNavItems = navItems.filter((item) => SIMPLE_NAV_IDS.has(item.id));

  const pageTitleMap: Record<NavTab, string> = {
    bundle: 'Bundle & Exhibits',
    search: 'File Search',
    chronology: 'Visual Chronology Builder',
    crossref: 'Affidavit Cross-Reference Checker',
    prep: 'Hearing & Interview Prep Mode',
    ledger: 'Costs & Trust Ledger',
    reminders: 'Reminders & Deadlines',
    law: 'Australian Law Library',
    portal: 'ComCourts Portal & Export',
    troubleshoot: 'Diagnostics & Troubleshoot',
    about: 'Why I built this',
  };

  return (
    <div className="layout-root">
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-row">
            <BrandLogo />
            <div className="brand-text">
              <span className="brand-wordmark">CourtReady AU</span>
              <span className="brand-sub">Local Evidence Bundler</span>
            </div>
            <button
              type="button"
              className="btn-ghost-nav mobile-close-btn"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>
          <div className="active-matter-pill" title={matter.bundleTitle}>
            <span className="matter-dot" />
            <span className="matter-pill-text">
              {matter.fileNumber || matter.bundleTitle || 'Active Matter'}
            </span>
          </div>
          {onNavigateHome && (
            <button
              type="button"
              className="btn-ghost-nav"
              style={{ marginTop: 8, width: '100%', justifyContent: 'flex-start', fontSize: '0.75rem' }}
              onClick={onNavigateHome}
            >
              ← Home &amp; Guides
            </button>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: onNavigateSupport ? '1fr auto' : '1fr', gap: 6, marginTop: 6 }}>
            {onNavigateSupport && (
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={onNavigateSupport}
                title="Open Crisis & Support Directory"
              >
                <Phone size={12} aria-hidden="true" />
                <span>Support</span>
              </button>
            )}
            <button
              type="button"
              className="app-quick-exit-btn"
              onClick={quickExit}
              title="Leave immediately — click, or press Esc twice quickly (does not clear browser history)"
            >
              <LogOut size={12} aria-hidden="true" />
              <span>Quick Exit</span>
            </button>
          </div>
        </div>

        <div className="sidebar-mode-row">
          <button
            type="button"
            className="sidebar-mode-btn"
            onClick={toggleUiMode}
            title={`Switch between Simple View (${simpleNavItems.length} main tools) and All Tools (${navItems.length})`}
          >
            <span>{uiMode === 'simple' ? 'Simple View' : 'All Tools'}</span>
            <span className="sidebar-mode-pill">
              {uiMode === 'simple' ? `Show All ${navItems.length}` : 'Simplify'}
            </span>
          </button>
        </div>

        <nav className="sidebar-nav">
          {(uiMode === 'simple' ? simpleNavItems : navItems).map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-spotlight={item.id === 'portal' ? 'portal-nav' : undefined}
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileNavOpen(false);
                  if (item.id === 'troubleshoot') recordTroubleshootVisit();
                }}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`nav-badge tabular-nums ${
                      item.badgeTone === 'warn' ? 'nav-badge-warn' : ''
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Light / Dark mode"
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setFontSize((f) => (f === 'normal' ? 'large' : 'normal'))}
              title="Toggle Normal / Large text"
              aria-pressed={fontSize === 'large'}
            >
              <Type size={14} />
              <span>{fontSize === 'large' ? 'Text A+' : 'Text A'}</span>
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => void handleSetPin()}
              title="Set or remove local device PIN lock"
            >
              <KeyRound size={13} />
              <span>{pinHash ? 'PIN On' : 'Set PIN'}</span>
            </button>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setHints(!hintsEnabled)}
              title="Toggle local smart hints"
            >
              <span>{hintsEnabled ? 'Hints On' : 'Hints Off'}</span>
            </button>
          </div>
          <button
            type="button"
            className="theme-toggle-btn"
            aria-current={activeNav === 'about' ? 'page' : undefined}
            onClick={() => {
              setActiveNav('about');
              setMobileNavOpen(false);
            }}
          >
            <Heart size={12} aria-hidden="true" />
            <span>Why I built this</span>
          </button>
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setPrivacyOpen(true)}
          >
            <Lock size={12} />
            <span>Zero-Upload Privacy &amp; Terms</span>
          </button>
        </div>
      </aside>

      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-icon mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="page-heading">{pageTitleMap[activeNav]}</h1>
            </div>
            <button
              type="button"
              className="app-quick-exit-btn topbar-quick-exit"
              onClick={quickExit}
              title="Leave immediately (does not clear browser history)"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Quick Exit</span>
            </button>
          </div>

          <div className="actions topbar-actions">
            <span
              className={`readiness-pill topbar-status tabular-nums ${
                activeExhibits.length === 0 || warningCount > 0
                  ? 'readiness-warn'
                  : 'readiness-ok'
              }`}
            >
              {activeExhibits.length === 0 ? (
                <>
                  <AlertTriangle size={13} /> Empty bundle
                </>
              ) : (
                <>
                  <CheckCircle2 size={13} /> {activeExhibits.length} exhibits · ~
                  {estimatedBundlePages} pp · {estimatedParts} part
                  {estimatedParts === 1 ? '' : 's'} · {warningCount} warning
                  {warningCount === 1 ? '' : 's'}
                </>
              )}
            </span>
            <button
              type="button"
              className="btn"
              onClick={() => setIsHidden(true)}
              title="Quick Hide screen (safety cover)"
            >
              <EyeOff size={14} /> Quick Hide
            </button>
            <button
              ref={topbarMoreRef}
              type="button"
              className="btn topbar-more-btn"
              aria-expanded={topbarMenuOpen}
              aria-controls="topbar-secondary"
              onClick={() => setTopbarMenuOpen((open) => !open)}
            >
              <MoreHorizontal size={16} aria-hidden="true" /> More
            </button>
            {/* Inline on wide screens; a dropdown under "More" on phones */}
            <div
              ref={topbarMenuRef}
              id="topbar-secondary"
              className={`topbar-secondary ${topbarMenuOpen ? 'open' : ''}`}
              onClick={() => {
                setTopbarMenuOpen(false);
                topbarMoreRef.current?.focus(); // before the menu hides the focused action
              }}
            >
              <AuthButton />
              <button
                type="button"
                className="btn"
                onClick={() => void handlePreviewIndex()}
                disabled={activeExhibits.length === 0 || isBusy}
              >
                <Eye size={14} /> Preview Index
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleAddFilesClick()}
                disabled={isBusy}
              >
                <Plus size={14} /> Add Files
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void runExport('zip', Boolean(exportFolderHandle))}
                disabled={activeExhibits.length === 0 || isBusy}
              >
                <FileArchive size={14} /> Export ZIP
              </button>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              data-spotlight="export"
              onClick={() => void runExport('pdf', Boolean(exportFolderHandle))}
              disabled={activeExhibits.length === 0 || isBusy}
            >
              <FileDown size={14} /> Export PDF
              {matter.maxPartMb > 0 && (
                <span className="topbar-part-limit"> (&lt;= {matter.maxPartMb} MB)</span>
              )}
            </button>
          </div>
        </header>

        <main className="workspace-content">
          {reminderBannerEnabled &&
            !reminderBannerDismissed &&
            activeNav !== 'reminders' &&
            urgentTodayCount > 0 && (
            <div className="banner banner-warn" role="status">
              <span>
                <Bell size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                <strong>{urgentTodayCount}</strong>{' '}
                {urgentTodayCount === 1 ? 'reminder is' : 'reminders are'} due today or overdue in{' '}
                <strong>{matter.fileNumber || matter.bundleTitle}</strong>.
              </span>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveNav('reminders')}
                >
                  View Reminders
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setReminderBannerDismissed(true)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {warnMsg && (
            <div className="banner banner-warn" role="alert">
              <span>
                <AlertTriangle
                  size={14}
                  style={{ verticalAlign: 'text-bottom', marginRight: 6 }}
                />
                {warnMsg}
              </span>
              <div className="actions">
                {pendingExport && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void handleConfirmRestrictedAndExport()}
                  >
                    Confirm &amp; Export Anyway
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setWarnMsg(null);
                    setPendingExport(null);
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="banner banner-error" role="alert">
              <span>{errorMsg}</span>
              <button type="button" className="btn" onClick={() => setErrorMsg(null)}>
                Dismiss
              </button>
            </div>
          )}

          {progress.phase === 'building' && (
            <div className="banner banner-progress" role="status">
              <span className="tabular-nums">
                {progress.message} ({progress.percent}%)
              </span>
            </div>
          )}

          {progress.phase === 'done' && progress.message && (
            <div className="banner banner-ok" role="status">
              <span>
                <CheckCircle2 size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                {progress.message}
              </span>
              <button
                type="button"
                className="btn"
                onClick={() => setProgress({ phase: 'idle', message: '', percent: 0 })}
              >
                Dismiss
              </button>
            </div>
          )}

          {activeNav === 'bundle' && (
            <div className="page-stack">
              {exhibits.length === 0 && !onboardingDismissed && (
                <section className="onboarding-card">
                  <div className="panel-header" style={{ marginBottom: 4 }}>
                    <div>
                      <h2 className="panel-title">Start Here — 3 Calm Steps</h2>
                      <p className="panel-subtitle">
                        Everything stays on your device. Follow these 3 steps to prepare your
                        bundle.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setOnboardingDismissed(true);
                        localStorage.setItem(ONBOARDING_KEY, 'true');
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                  <div className="onboarding-steps">
                    <button
                      type="button"
                      className="onboarding-step"
                      style={{ textAlign: 'left', cursor: 'pointer' }}
                      onClick={() =>
                        setSpotlight({
                          selector: '[data-spotlight="dropzone"]',
                          label: 'Add your file here',
                        })
                      }
                    >
                      <span className="onboarding-step-num">1</span>
                      <strong>Add Your First File</strong>
                      <div className="text-muted">PDF, PNG, JPG, WEBP, TXT, MD, CSV or EML.</div>
                    </button>
                    <button
                      type="button"
                      className="onboarding-step"
                      style={{ textAlign: 'left', cursor: 'pointer' }}
                      onClick={() => document.getElementById('fileNumber')?.focus()}
                    >
                      <span className="onboarding-step-num">2</span>
                      <strong>Fill In Case Details</strong>
                      <div className="text-muted">Your court file number and the deponent’s name.</div>
                    </button>
                    <button
                      type="button"
                      className="onboarding-step"
                      style={{ textAlign: 'left', cursor: 'pointer' }}
                      onClick={() =>
                        setSpotlight({
                          selector: '[data-spotlight="division"]',
                          label: 'Choose Div 1 or Div 2 here',
                        })
                      }
                    >
                      <span className="onboarding-step-num">3</span>
                      <strong>Pick Division</strong>
                      <div className="text-muted">Set Div 1, Div 2, or Final Hearing limits.</div>
                    </button>
                  </div>
                </section>
              )}

              {(exhibits.length > 0 || onboardingDismissed) && (
                <section className="status-card" aria-label="Next step">
                  <div className="status-card-bar">
                    <h2 className="panel-title">Next Step</h2>
                    <span
                      className={`badge ${
                        activeExhibits.length === 0 || statusFlags.length > 0
                          ? 'badge-warn'
                          : 'badge-ok'
                      }`}
                    >
                      {activeExhibits.length === 0
                        ? exhibits.length === 0
                          ? 'Waiting for files'
                          : 'Nothing included'
                        : statusFlags.length > 0
                          ? 'Needs attention'
                          : lastPdfExported
                            ? 'Exported'
                            : 'Ready to export'}
                    </span>
                  </div>

                  <div className="status-next-row">
                    <p>
                      {activeExhibits.length === 0
                        ? exhibits.length === 0
                          ? 'Add the documents that support your affidavit.'
                          : 'Every exhibit is excluded. Include at least one, or add more files.'
                        : missingDeponent
                          ? 'Add the name of the person making the affidavit (the deponent).'
                          : unlabelledExhibits.length > 0
                            ? 'Give every exhibit a code and a description that match your affidavit.'
                            : statusFlags.length > 0
                              ? 'Check the warnings here before you export.'
                              : lastPdfExported
                                ? 'PDF exported! Remember: uploading to ComCourts is NOT serving. Wait for the sealed copy, serve the other party (and ICL if appointed), then file an Affidavit of Service.'
                                : 'Your bundle is ready. Export the PDF, then check page 1 and the bookmarks.'}
                    </p>
                    <div className="actions">
                      {activeExhibits.length === 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void handleAddFilesClick()}
                          disabled={isBusy}
                        >
                          <Plus size={14} aria-hidden="true" /> Add Files
                        </button>
                      ) : missingDeponent ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => document.getElementById('deponent')?.focus()}
                        >
                          Add Deponent Name
                        </button>
                      ) : unlabelledExhibits.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={focusFirstUnlabelled}
                        >
                          Add Missing Label
                        </button>
                      ) : exceeds30MbUnsplit ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleMatterField('maxPartMb', 30)}
                        >
                          Enable 30 MB Split
                        </button>
                      ) : unconfirmedRestricted.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setFilterTab('restricted')}
                        >
                          Review Restricted
                        </button>
                      ) : counts.duplicates > 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setFilterTab('duplicates')}
                        >
                          Review Duplicates
                        </button>
                      ) : statusFlags.length > 0 || lastPdfExported ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setActiveNav('portal')}
                        >
                          {statusFlags.length > 0 ? 'Open Portal Checks' : 'Open Portal & Export'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => void runExport('pdf', Boolean(exportFolderHandle))}
                          disabled={isBusy}
                        >
                          <FileDown size={14} aria-hidden="true" /> Export PDF
                        </button>
                      )}
                    </div>
                  </div>

                  {statusFlags.length > 0 && (
                    <div className="status-flags">
                      {statusFlags.map((flag) => (
                        <span key={flag} className="badge badge-warn">
                          <AlertTriangle size={12} aria-hidden="true" /> {flag}
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <section className="panel" aria-label="Matter and backup">
                <div className="matter-bar">
                  <div className="matter-select-group">
                    <span className="panel-title">Matter:</span>
                    <select
                      className="select select-compact"
                      aria-label="Active matter"
                      value={matter.id}
                      onChange={(e) => void handleSwitchMatter(e.target.value)}
                    >
                      {matters.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fileNumber ? `${m.fileNumber} — ` : ''}
                          {m.bundleTitle || 'Untitled Bundle'}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleCreateMatter()}
                    >
                      <FolderPlus size={14} /> New Matter
                    </button>
                  </div>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn"
                      aria-expanded={backupOpen}
                      aria-controls="backup-options"
                      onClick={() => setBackupOpen((open) => !open)}
                    >
                      <Lock size={14} aria-hidden="true" /> Backup
                      <ChevronDown size={14} aria-hidden="true" className="disclosure-icon" />
                    </button>
                    {exhibits.length > 0 && !lastBackupAt && (
                      <span className="badge badge-warn">
                        <AlertTriangle size={12} aria-hidden="true" /> Not backed up
                      </span>
                    )}
                  </div>
                  <input
                    ref={archiveInputRef}
                    type="file"
                    accept=".courtready"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) {
                        setPendingArchiveFile(f);
                        setArchiveMode('import');
                        setArchivePassword('');
                        focusArchivePassword();
                      }
                    }}
                  />
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    hidden
                    onChange={(e) => void handleImportJson(e)}
                  />
                </div>

                <div id="backup-options" className="disclosure-body" hidden={!backupOpen}>
                  <p className="text-muted">
                    {lastBackupAt
                      ? `Last backup on this device: ${formatAuDate(lastBackupAt)}.`
                      : 'No backup saved yet. Your work is only on this device, so keep a copy somewhere safe.'}
                  </p>
                  <div className="actions">
                    <button type="button" className="btn" onClick={startBackup}>
                      <Lock size={14} aria-hidden="true" /> Save Encrypted Backup
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => archiveInputRef.current?.click()}
                    >
                      Restore Backup
                    </button>
                    <button type="button" className="btn" onClick={handleExportJson}>
                      Export Details Only (JSON)
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => jsonInputRef.current?.click()}
                    >
                      Import Details (JSON)
                    </button>
                  </div>
                </div>

                {archiveMode && (
                  <div className="disk-export-bar" style={{ marginTop: 10 }}>
                    <div className="disk-export-info">
                      <Lock size={14} />
                      <span>
                        {archiveMode === 'export'
                          ? 'Set password for full encrypted .courtready archive:'
                          : `Enter password to decrypt "${pendingArchiveFile?.name}":`}
                      </span>
                    </div>
                    <div className="actions">
                      <input
                        id="archivePassword"
                        type="password"
                        className="input"
                        style={{ width: 200 }}
                        aria-label="Archive password"
                        autoComplete={archiveMode === 'export' ? 'new-password' : 'current-password'}
                        placeholder="Password (min 4 chars)…"
                        value={archivePassword}
                        onChange={(e) => setArchivePassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={archivePassword.length < 4}
                        onClick={() =>
                          void (archiveMode === 'export'
                            ? handleExportEncryptedArchive()
                            : handleImportEncryptedArchive())
                        }
                      >
                        {archiveMode === 'export' ? 'Save Archive' : 'Decrypt & Restore'}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setArchiveMode(null);
                          setPendingArchiveFile(null);
                          setArchivePassword('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.eml,application/pdf,image/png,image/jpeg,image/webp,text/plain,text/csv,message/rfc822"
                multiple
                hidden
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <input
                ref={folderInputRef}
                type="file"
                webkitdirectory=""
                multiple
                hidden
                onChange={(e) => {
                  handleFolderInput(e.target.files);
                  e.target.value = '';
                }}
              />

              {/* Clicking anywhere in the box is a mouse shortcut for the Choose files button */}
              <div
                className={`dropzone ${draggingFiles ? 'dragging' : ''}`}
                data-spotlight="dropzone"
                onClick={() => void handleAddFilesClick()}
                onDragOver={(e: DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  setDraggingFiles(true);
                }}
                onDragLeave={() => setDraggingFiles(false)}
                onDrop={(e: DragEvent<HTMLDivElement>) => {
                  e.preventDefault();
                  setDraggingFiles(false);
                  handleDrop(e.dataTransfer);
                }}
              >
                <Upload size={20} aria-hidden="true" />
                <p>
                  <strong>{exhibits.length > 0 ? 'Add more files' : 'Add your files'}</strong>: drop
                  files or a whole folder here, or choose below.
                </p>
                <div className="dropzone-actions" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn" onClick={() => void handleAddFilesClick()}>
                    <FilePlus size={14} aria-hidden="true" /> Choose files
                  </button>
                  {canPickFolder() && (
                    <button
                      type="button"
                      className="btn"
                      disabled={readingFolder}
                      onClick={() => folderInputRef.current?.click()}
                    >
                      <FolderOpen size={14} aria-hidden="true" /> Add a folder
                    </button>
                  )}
                </div>
                {canPickFolder() && (
                  <p>
                    A folder includes all its subfolders. You choose what to add. Your browser may say
                    “upload”, but the files stay on this device.
                  </p>
                )}
                {readingFolder && <p role="status">Looking through the folder…</p>}
                <p>
                  PDF, PNG, JPG, WEBP, TXT, MD, CSV or EML. Text, email and WEBP files become PDFs on
                  this device.
                </p>
              </div>

              {linkedFolderHandle && (
                <section className="panel">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">Linked Folder</h2>
                      <p className="panel-subtitle">
                        {`Linked: ${linkedFolderHandle.name} (${linkedFiles.length} supported files)`}
                      </p>
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void handleRescanFolder()}
                        disabled={scanningFolder}
                      >
                        <FolderSync size={14} />{' '}
                        {linkedFolderPerm !== 'granted'
                          ? 'Reconnect Folder'
                          : scanningFolder
                            ? 'Scanning…'
                            : 'Rescan'}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setLinkedPanelOpen((o) => !o)}
                      >
                        {linkedPanelOpen ? 'Hide Files' : `Show Files (${linkedFiles.length})`}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => void handleUnlinkFolder()}
                      >
                        <Unlink size={14} /> Unlink
                      </button>
                    </div>
                  </div>

                  {linkedFolderPerm !== 'granted' && (
                    <div className="info-note">
                      <AlertTriangle size={14} />
                      <span>
                        Browser security paused folder access on reload. Click{' '}
                        <strong>Reconnect Folder</strong> to re-grant read access to{' '}
                        <code>{linkedFolderHandle.name}</code>.
                      </span>
                    </div>
                  )}

                  {linkedFolderPerm === 'granted' && linkedPanelOpen && (
                    <div className="linked-files-list">
                      {linkedFiles.length === 0 ? (
                        <div className="empty-state" style={{ padding: '14px' }}>
                          No PDF, PNG, or JPG files found in this folder.
                        </div>
                      ) : (
                        linkedFiles.slice(0, 50).map((lf) => {
                          const alreadyInBundle = bundledFileNames.has(lf.fileName.toLowerCase());
                          return (
                            <div key={lf.key} className="linked-file-row">
                              <div className="linked-file-info">
                                <span className="linked-file-name">{lf.relativePath}</span>
                                <span className="linked-file-meta tabular-nums">
                                  {lf.kind.toUpperCase()} · {formatBytes(lf.sizeBytes)}
                                </span>
                              </div>
                              <div className="actions">
                                <button
                                  type="button"
                                  className="btn btn-icon"
                                  aria-label={`Preview ${lf.fileName}`}
                                  title={`Preview ${lf.fileName}`}
                                  onClick={() => void handlePreviewLinkedFile(lf)}
                                >
                                  <Eye size={13} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className={`btn ${alreadyInBundle ? '' : 'btn-primary'}`}
                                  onClick={() => void handleAddLinkedFileToBundle(lf)}
                                >
                                  <Plus size={13} /> {alreadyInBundle ? 'Add Again' : 'Add to Bundle'}
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                      {linkedFiles.length > 50 && (
                        <div className="info-note" style={{ marginTop: 8 }}>
                          Showing first 50 files. Use the <strong>File Search</strong> tab to search
                          all {linkedFiles.length} linked files.
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Exhibits</h2>
                </div>
                {exhibits.length > 0 && (
                  <div className="filter-toolbar">
                    <div className="search-box">
                      <Search size={14} />
                      <input
                        ref={searchInputRef}
                        className="input search-input"
                        placeholder="Filter exhibits (Ctrl+K)…"
                        aria-label="Filter exhibits"
                        data-esc-clears="true"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setSearchQuery('');
                            e.currentTarget.blur();
                          }
                        }}
                      />
                    </div>

                    {visibleFilters.length > 1 && (
                      <div className="chip-group" role="tablist" aria-label="Filter by status">
                        {visibleFilters.map(([tab, label]) => (
                          <button
                            key={tab}
                            type="button"
                            role="tab"
                            aria-selected={filterTab === tab}
                            className={`chip ${filterTab === tab ? 'active' : ''}`}
                            onClick={() => setFilterTab(tab)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {exhibits.length > 0 && (
                  <div className="summary-bar">
                    <div className="summary-stats tabular-nums">
                      <strong>{activeExhibits.length}</strong> in bundle ·{' '}
                      <strong>~{estimatedBundlePages}</strong> pages ·{' '}
                      <strong>{formatBytes(totalActiveBytes)}</strong>
                    </div>

                    <div className="bulk-bar">
                      {counts.restricted > 0 && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => void handleExcludeRestricted()}
                          disabled={isBusy}
                        >
                          Exclude Restricted
                        </button>
                      )}
                      {counts.duplicates > 0 && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => void handleRemoveDuplicates()}
                          disabled={isBusy}
                        >
                          Remove Duplicates
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void handleSortByDate()}
                        disabled={isBusy}
                      >
                        Sort by Date ↑
                      </button>
                      {counts.excluded > 0 && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => void handleClearExcluded()}
                          disabled={isBusy}
                        >
                          Clear Excluded
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {isSampleMode && exhibits.length > 0 && (
                  <div className="banner banner-warn" role="status" style={{ marginBottom: 10 }}>
                    <span>
                      <strong>Example Bundle Active:</strong> These are fictional sample files for
                      testing. Clear them before adding real court documents.
                    </span>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleClearSampleBundle()}
                      disabled={isBusy}
                    >
                      Clear Example
                    </button>
                  </div>
                )}

                {loading ? (
                  <div className="empty-state">Loading local workspace…</div>
                ) : exhibits.length === 0 ? (
                  <div className="empty-state">
                    <p style={{ margin: '0 0 10px' }}>
                      No exhibits in this matter yet. Files you add will appear here.
                    </p>
                    <div className="actions" style={{ justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void handleLoadSampleBundle()}
                        disabled={isBusy}
                      >
                        Try with an Example Bundle
                      </button>
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => setActiveNav('law')}
                      >
                        First time representing yourself? Read the 5-step guide &rarr;
                      </button>
                    </div>
                  </div>
                ) : filteredExhibits.length === 0 ? (
                  <div className="empty-state">No exhibits match the current filter.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="exhibit-table">
                      <thead>
                        <tr>
                          <th style={{ width: '2rem' }} aria-label="Drag to reorder" />
                          <th style={{ width: '6.75rem' }}>Code</th>
                          <th style={{ width: '8.25rem' }}>Date</th>
                          <th>Description &amp; Source File</th>
                          <th style={{ width: '5.75rem' }}>Pages</th>
                          <th style={{ width: '4.625rem' }}>Exclude</th>
                          <th style={{ width: '10rem' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredExhibits.map(({ item, idx }) => {
                          const isDupe = duplicateHashes.has(item.sha256);
                          return (
                            <tr
                              key={item.id}
                              draggable={canDragRows}
                              className={`${item.excluded ? 'row-excluded' : ''} ${
                                dragOverIndex === idx ? 'row-drag-over' : ''
                              }`}
                              onDragStart={() => setDragIndex(idx)}
                              onDragOver={(e) => {
                                if (!canDragRows) return;
                                e.preventDefault();
                                if (dragOverIndex !== idx) setDragOverIndex(idx);
                              }}
                              onDrop={() => {
                                if (canDragRows && dragIndex !== null) {
                                  void applyReorder(dragIndex, idx);
                                }
                                setDragIndex(null);
                                setDragOverIndex(null);
                              }}
                              onDragEnd={() => {
                                setDragIndex(null);
                                setDragOverIndex(null);
                              }}
                            >
                              <td className="cell-order">
                                <div className="row-order">
                                  <span
                                    className="drag-handle"
                                    title={
                                      canDragRows
                                        ? 'Drag to reorder'
                                        : 'Clear filter to drag-reorder'
                                    }
                                  >
                                    <GripVertical size={14} />
                                  </span>
                                </div>
                              </td>
                              <td className="cell-code" data-label="Code">
                                <input
                                  className="input input-mono"
                                  id={`exhibit-code-${item.id}`}
                                  aria-label={`Exhibit code for ${item.fileName}`}
                                  value={item.code}
                                  onChange={(e) => handleEditField(item.id, 'code', e.target.value)}
                                />
                              </td>
                              <td className="cell-date" data-label="Date">
                                <input
                                  className="input input-mono"
                                  placeholder="YYYY-MM-DD…"
                                  aria-label={`Date for ${item.fileName}`}
                                  value={item.date}
                                  onChange={(e) => handleEditField(item.id, 'date', e.target.value)}
                                />
                              </td>
                              <td className="cell-desc" data-label="Description">
                                <input
                                  className="input"
                                  id={`exhibit-description-${item.id}`}
                                  aria-label={`Description for ${item.fileName}`}
                                  value={item.description}
                                  onChange={(e) =>
                                    handleEditField(item.id, 'description', e.target.value)
                                  }
                                />
                                <div className="file-meta tabular-nums">
                                  <span>
                                    {item.fileName} · {item.pageCount} pg
                                    {item.pageCount === 1 ? '' : 's'} ·{' '}
                                    {formatBytes(item.sizeBytes)}
                                  </span>
                                  {isDupe && <span className="badge badge-warn">Duplicate</span>}
                                  {item.harmanProtected && (
                                    <span
                                      className="badge badge-warn"
                                      title="Harman undertaking (Rules 6.04 and 6.36): subpoenaed/disclosed document — do not reuse outside Family Court proceedings without leave."
                                    >
                                      Harman Guard (Rules 6.04, 6.36)
                                      <HelpTip
                                        label="Harman Undertaking"
                                        tip={HARMAN_TIP}
                                      />
                                    </span>
                                  )}
                                  {item.restrictedReason && (
                                    <span
                                      className="badge badge-danger"
                                      title={`${item.restrictedReason} — check FCFCOA Rule 8.11 / Family Law Act s 114Q`}
                                    >
                                      Restricted (Rule 8.11 / s 114Q): {item.restrictedReason}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="cell-pages input-mono tabular-nums" style={{ fontSize: '0.75rem' }}>
                                {pageRanges[idx]}
                              </td>
                              <td className="cell-exclude">
                                <label className="exclude-toggle">
                                  <input
                                    type="checkbox"
                                    aria-label={`Exclude ${item.fileName}`}
                                    checked={item.excluded}
                                    onChange={() => handleToggleExclude(item)}
                                  />
                                  <span className="card-only">Exclude</span>
                                </label>
                              </td>
                              <td className="cell-actions">
                                <div className="row-actions">
                                  <button
                                    type="button"
                                    className="btn btn-icon"
                                    aria-label={`Preview ${item.code}`}
                                    title={`Preview ${item.code}`}
                                    disabled={isBusy}
                                    onClick={() => void handlePreviewExhibit(item)}
                                  >
                                    <Eye size={13} aria-hidden="true" />
                                    <span className="card-only">Preview</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-icon"
                                    aria-label={`Redact ${item.code}`}
                                    title={`Redact ${item.code} (flattened copy)`}
                                    disabled={isBusy}
                                    onClick={() => setRedactExhibit(item)}
                                  >
                                    <Eraser size={13} aria-hidden="true" />
                                    <span className="card-only">Redact</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-icon"
                                    id={`row-more-btn-${item.id}`}
                                    aria-label={`More actions for ${item.code || item.fileName}`}
                                    title="More actions"
                                    aria-expanded={openRowId === item.id}
                                    aria-controls={`row-more-${item.id}`}
                                    onClick={() =>
                                      setOpenRowId((id) => (id === item.id ? null : item.id))
                                    }
                                  >
                                    <MoreHorizontal size={13} aria-hidden="true" />
                                    <span>More</span>
                                  </button>
                                </div>
                                <div
                                  id={`row-more-${item.id}`}
                                  className="row-more"
                                  hidden={openRowId !== item.id}
                                >
                                  <button
                                    type="button"
                                    className="btn"
                                    aria-label={`Move ${item.code || item.fileName} up`}
                                    disabled={idx === 0 || isBusy}
                                    onClick={() => handleMoveExhibit(item.id, idx, idx - 1)}
                                  >
                                    <ArrowUp size={13} aria-hidden="true" /> Move up
                                  </button>
                                  <button
                                    type="button"
                                    className="btn"
                                    aria-label={`Move ${item.code || item.fileName} down`}
                                    disabled={idx === exhibits.length - 1 || isBusy}
                                    onClick={() => handleMoveExhibit(item.id, idx, idx + 1)}
                                  >
                                    <ArrowDown size={13} aria-hidden="true" /> Move down
                                  </button>
                                  <button
                                    type="button"
                                    className="btn"
                                    aria-label={`Integrity and Harman Guard for ${item.code}`}
                                    disabled={isBusy}
                                    onClick={() => setIntegrityExhibit(item)}
                                  >
                                    <ShieldCheck size={13} aria-hidden="true" />
                                    Integrity
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger"
                                    aria-label={`Remove ${item.fileName}`}
                                    disabled={isBusy}
                                    onClick={() => void handleDelete(item.id)}
                                  >
                                    <Trash2 size={13} aria-hidden="true" />
                                    Remove
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Case Details</h2>
                </div>
                <div className="matter-grid case-grid">
                  <div className="field">
                    <label htmlFor="deponent">
                      Deponent
                      <HelpTip
                        label="Deponent"
                        tip="The person whose sworn or affirmed statement (affidavit) these documents support."
                      />
                    </label>
                    <input
                      id="deponent"
                      className="input"
                      placeholder="Full name…"
                      value={matter.deponent}
                      onChange={(e) => handleMatterField('deponent', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="fileNumber">File Number</label>
                    <input
                      id="fileNumber"
                      className="input input-mono"
                      placeholder="e.g. (P)SYC1234/2026…"
                      value={matter.fileNumber}
                      onChange={(e) => handleMatterField('fileNumber', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="parties">Parties</label>
                    <input
                      id="parties"
                      className="input"
                      placeholder="Applicant & Respondent…"
                      value={matter.parties}
                      onChange={(e) => handleMatterField('parties', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="courtName">Court</label>
                    <input
                      id="courtName"
                      className="input"
                      value={matter.courtName}
                      onChange={(e) => handleMatterField('courtName', e.target.value)}
                    />
                  </div>
                  <div className="field" data-spotlight="division">
                    <label htmlFor="filingDivision">
                      Division (Rule 5.08)
                      <HelpTip
                        label="Which Division am I in?"
                        tip="Check your court cover sheet or ComCourts file. Most family law matters start in Division 2 (interim affidavits capped at 10 pages / 5 annexures). Complex matters transferred up are Division 1 (25 pages / 10 annexures). Choose Final / Exempt for trial affidavits or when leave/exemptions apply."
                      />
                    </label>
                    <select
                      id="filingDivision"
                      className="select"
                      value={matter.filingDivision}
                      onChange={(e) =>
                        handleMatterField('filingDivision', e.target.value as FilingDivision)
                      }
                    >
                      <option value="final">Final / Exempt</option>
                      <option value="div1">Div 1 (25 pp / 10 annex.)</option>
                      <option value="div2">Div 2 (10 pp / 5 annex.)</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="panel">
                <h2 className="disclosure-heading">
                  <button
                    type="button"
                    className="disclosure-btn"
                    aria-expanded={moreOptionsOpen}
                    aria-controls="more-options"
                    onClick={toggleMoreOptions}
                  >
                    <span>
                      <span className="panel-title">More Options</span>
                      <span className="disclosure-summary">
                        {matter.includeCoverPage ? 'Cover page on' : 'No cover page'} ·{' '}
                        {matter.includeAnnexureCerts ? 'Certificates on' : 'No certificates'} ·{' '}
                        {matter.maxPartMb > 0
                          ? `Split at ${matter.maxPartMb} MB`
                          : 'No file splitting'}
                      </span>
                    </span>
                    <ChevronDown size={18} aria-hidden="true" className="disclosure-icon" />
                  </button>
                </h2>

                <div id="more-options" className="disclosure-body" hidden={!moreOptionsOpen}>
                  <h3 className="option-heading">Title and numbering</h3>
                  <div className="matter-grid">
                    <div className="field">
                      <label htmlFor="bundleTitle">Bundle Title</label>
                      <input
                        id="bundleTitle"
                        className="input"
                        value={matter.bundleTitle}
                        onChange={(e) => handleMatterField('bundleTitle', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="bundleDate">Bundle Date</label>
                      <input
                        id="bundleDate"
                        className="input input-mono"
                        placeholder="YYYY-MM-DD…"
                        value={matter.bundleDate}
                        onChange={(e) => handleMatterField('bundleDate', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="exhibitPrefix">
                        Exhibit / Annexure Prefix
                        <HelpTip
                          label="Annexure"
                          tip="A supporting document (like an email or receipt) attached to an affidavit and labelled EX-1, EX-2."
                        />
                      </label>
                      <input
                        id="exhibitPrefix"
                        className="input input-mono"
                        placeholder="EX…"
                        value={matter.exhibitPrefix}
                        onChange={(e) => handleMatterField('exhibitPrefix', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="numberingStyle">Numbering Style</label>
                      <select
                        id="numberingStyle"
                        className="select"
                        value={matter.numberingStyle}
                        onChange={(e) =>
                          handleMatterField('numberingStyle', e.target.value as NumberingStyle)
                        }
                      >
                        <option value="numeric">{matter.exhibitPrefix || 'EX'}-1, 2, 3…</option>
                        <option value="alpha">{matter.exhibitPrefix || 'EX'}-A, B, C…</option>
                      </select>
                    </div>
                  </div>

                  <h3 className="option-heading">PDF pages and stamps</h3>
                  <div className="options-row">
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={matter.includeCoverPage}
                        onChange={(e) => handleMatterField('includeCoverPage', e.target.checked)}
                      />
                      FCFCOA Cover Page
                    </label>
                    <label
                      className="check-label"
                      title="FCFCOA (Family Law) Rules 2021 Rule 8.15 witness & deponent certificate"
                    >
                      <input
                        type="checkbox"
                        checked={matter.includeAnnexureCerts}
                        onChange={(e) =>
                          handleMatterField('includeAnnexureCerts', e.target.checked)
                        }
                      />
                      Annexure Certificates (Rule 8.15)
                      <HelpTip
                        label="Annexure"
                        tip="A supporting document (like an email or receipt) attached to an affidavit and labelled EX-1, EX-2."
                      />
                    </label>
                    <label className="inline-control">
                      Split Limit:
                      <select
                        className="select select-compact"
                        value={matter.maxPartMb}
                        onChange={(e) =>
                          handleMatterField('maxPartMb', Number(e.target.value) as MaxPartMb)
                        }
                      >
                        <option value={0}>No limit</option>
                        <option value={10}>10 MB</option>
                        <option value={20}>20 MB</option>
                        <option value={25}>25 MB</option>
                        <option value={30}>30 MB</option>
                      </select>
                    </label>
                    <label className="inline-control">
                      Stamp:
                      <select
                        className="select select-compact"
                        value={matter.stampPosition}
                        onChange={(e) =>
                          handleMatterField('stampPosition', e.target.value as StampPosition)
                        }
                      >
                        <option value="top-right">Top-Right</option>
                        <option value="bottom-right">Bottom-Right</option>
                      </select>
                    </label>
                    <label className="inline-control">
                      Margin (pt):
                      <input
                        type="number"
                        min={8}
                        max={72}
                        className="input input-sm input-mono"
                        value={matter.stampMargin}
                        onChange={(e) =>
                          handleMatterField('stampMargin', Number(e.target.value) || 24)
                        }
                      />
                    </label>
                    <label className="inline-control">
                      Font (pt):
                      <input
                        type="number"
                        min={7}
                        max={14}
                        className="input input-sm input-mono"
                        value={matter.stampFontSize}
                        onChange={(e) =>
                          handleMatterField('stampFontSize', Number(e.target.value) || 9)
                        }
                      />
                    </label>
                  </div>

                  <h3 className="option-heading">Exhibit list tools</h3>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleAutoRenumber()}
                      disabled={exhibits.length === 0 || isBusy}
                    >
                      <Hash size={14} aria-hidden="true" /> Auto-Renumber
                    </button>
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      hidden
                      onChange={(e) => void handleImportAnnexuresCsv(e)}
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={handleExportAnnexuresCsv}
                      disabled={exhibits.length === 0 || isBusy}
                    >
                      <FileDown size={14} aria-hidden="true" /> Export CSV
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => csvInputRef.current?.click()}
                      disabled={exhibits.length === 0 || isBusy}
                    >
                      <Upload size={14} aria-hidden="true" /> Import CSV
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleExportChainOfCustody()}
                      disabled={activeExhibits.length === 0 || isBusy}
                      title="Export SHA-256 Chain of Custody Certificate PDF"
                    >
                      <ShieldCheck size={14} /> Chain of Custody PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => setConfirmAction('clear-all')}
                      disabled={exhibits.length === 0 || isBusy}
                    >
                      <Trash2 size={14} /> Clear All
                    </button>
                  </div>

                  {!linkedFolderHandle && (
                    <>
                      <h3 className="option-heading">Folder on this computer</h3>
                      <div className="actions">
                        {fsSupported ? (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => void handleLinkFolder()}
                          >
                            <FolderOpen size={14} aria-hidden="true" /> Link Local Folder
                          </button>
                        ) : (
                          <span className="text-muted">
                            Linking a folder needs Edge or Chrome on a computer. You can still add
                            files above.
                          </span>
                        )}
                      </div>
                    </>
                  )}

                  {matters.length > 1 && (
                    <>
                      <h3 className="option-heading">This matter</h3>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => setConfirmAction('delete-matter')}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Delete Matter
                      </button>
                    </>
                  )}
                </div>
              </section>
            </div>
          )}

          {activeNav === 'search' && (
            <SearchTab
              exhibits={exhibits}
              linkedFiles={linkedFiles}
              linkedFolderName={linkedFolderHandle?.name ?? null}
              textCache={textCache}
              onUpdateTextCache={setTextCache}
              onPreviewExhibit={handlePreviewExhibit}
              onPreviewLinkedFile={handlePreviewLinkedFile}
              onJumpToExhibit={(ex) => {
                setFilterTab('all');
                setSearchQuery(ex.code || ex.fileName);
                setActiveNav('bundle');
              }}
              onAddLinkedFileToBundle={handleAddLinkedFileToBundle}
            />
          )}

          {activeNav === 'chronology' && (
            <ChronologyTab
              exhibits={exhibits}
              onJumpToExhibit={(ex) => {
                setFilterTab('all');
                setSearchQuery(ex.code || ex.fileName);
                setActiveNav('bundle');
              }}
            />
          )}

          {activeNav === 'crossref' && (
            <CrossRefTab
              matter={matter}
              exhibits={exhibits}
              onJumpToExhibit={(ex) => {
                setFilterTab('all');
                setSearchQuery(ex.code || ex.fileName);
                setActiveNav('bundle');
              }}
            />
          )}

          {activeNav === 'prep' && (
            <PrepModeTab exhibits={exhibits} onPreviewExhibit={handlePreviewExhibit} />
          )}

          {activeNav === 'ledger' && <LedgerTab />}

          {activeNav === 'reminders' && (
            <RemindersTab
              matter={matter}
              exhibits={exhibits}
              reminders={reminders}
              loadStatus={reminderStatus}
              bannerEnabled={reminderBannerEnabled}
              onToggleBanner={handleToggleReminderBanner}
              onSaveReminder={handleSaveReminder}
              onSaveRemindersBulk={handleSaveRemindersBulk}
              onDeleteReminder={handleDeleteReminder}
            />
          )}

          {activeNav === 'law' && <LawLibraryTab />}

          {activeNav === 'portal' && (
            <PortalTab
              matter={matter}
              exhibits={exhibits}
              estimatedParts={estimatedParts}
              isBusy={isBusy}
              exportFolderName={exportFolderHandle?.name ?? null}
              exportFolderPermission={exportFolderPerm}
              onPickExportFolder={handlePickExportFolder}
              onClearExportFolder={handleClearExportFolder}
              onExportPdf={(saveToFolder) => runExport('pdf', saveToFolder)}
              onExportZip={(saveToFolder) => runExport('zip', saveToFolder)}
              onPreviewIndex={handlePreviewIndex}
              onChangeDivision={(div) => handleMatterField('filingDivision', div)}
              onUpdatePortalParts={(parts: PortalPartRecord[]) =>
                handleMatterField('portalParts', parts)
              }
              onSplit30Mb={() => handleMatterField('maxPartMb', 30)}
              onSanitizeFilenames={handleSanitizeFilenames}
            />
          )}

          {activeNav === 'troubleshoot' && (
            <TroubleshootTab
              matter={matter}
              exhibits={exhibits}
              onExcludeRestricted={handleExcludeRestricted}
              onRemoveDuplicates={handleRemoveDuplicates}
              onSanitizeFilenames={handleSanitizeFilenames}
              onSplit30Mb={() => handleMatterField('maxPartMb', 30)}
              onAutoRenumber={handleAutoRenumber}
            />
          )}

          {activeNav === 'about' && <AboutTab />}
        </main>

        <footer className="workspace-footer">
          Document organisation tool only. Not legal advice. Not affiliated with the courts. 100%
          on-device — zero uploads.
        </footer>
      </div>

      <PreviewModal
        title={previewState.title}
        pdfBytes={previewState.bytes}
        onClose={() => setPreviewState({ title: '', bytes: null })}
      />

      {redactExhibit && (
        <RedactionModal
          key={redactExhibit.id}
          exhibit={redactExhibit}
          onClose={() => setRedactExhibit(null)}
          onSaveRedactedToBundle={async (file) => {
            // Throwing keeps the redaction window, and the boxes drawn in it, open
            if ((await ingestFileArray([file])) === 0) {
              throw new Error(
                'The redacted copy was not added to your bundle. Your boxes are still here. Check your connection and try again.',
              );
            }
          }}
        />
      )}

      <IntegrityModal
        key={integrityExhibit?.id ?? 'closed'}
        matter={matter}
        exhibits={exhibits}
        exhibit={integrityExhibit}
        onClose={() => setIntegrityExhibit(null)}
        onToggleHarman={handleToggleHarman}
      />

      {undoState && (
        <div className="toast" role="status">
          <span>{undoState.label}</span>
          <button type="button" className="btn" onClick={() => void handleUndo()}>
            <RotateCcw size={13} /> Undo
          </button>
        </div>
      )}

      <SmartHelper
        nudge={activeNudge}
        spotlight={spotlight}
        onSetSpotlight={setSpotlight}
        onDismiss={dismissNudge}
        onTurnOffHints={() => setHints(false)}
        onOpenLawLibrary={() => {
          dismissNudge();
          setActiveNav('law');
        }}
      />

      {folderReview && (
        <FolderReviewDialog
          name={folderReview.name}
          files={folderReview.files}
          adding={folderReview.adding}
          formatBytes={formatBytes}
          onAdd={(files) => void handleAddFolderFiles(files)}
          onStop={() => {
            stopAdding.current = true;
          }}
          onCancel={() => setFolderReview(null)}
        />
      )}

      {confirmAction && (
        <ConfirmDialog
          title={
            confirmAction === 'delete-matter'
              ? `Delete “${matter.fileNumber || matter.bundleTitle || 'Untitled Bundle'}”?`
              : `Clear all ${exhibits.length} exhibit${exhibits.length === 1 ? '' : 's'}?`
          }
          confirmLabel={confirmAction === 'delete-matter' ? 'Delete permanently' : 'Clear all'}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => {
            setConfirmAction(null);
            void (confirmAction === 'delete-matter' ? handleDeleteMatter() : handleClearAll());
          }}
          alternative={{
            label: 'Save a backup first',
            onClick: () => {
              setConfirmAction(null);
              startBackup();
            },
          }}
        >
          {confirmAction === 'delete-matter' ? (
            <p>
              This removes its details, {exhibits.length} exhibit
              {exhibits.length === 1 ? '' : 's'} and {reminders.length} reminder
              {reminders.length === 1 ? '' : 's'} from this device.{' '}
              <strong>This can’t be undone.</strong>
            </p>
          ) : (
            <p>
              This removes them from this matter. You’ll have 10 seconds to undo. Your original
              files aren’t affected.
            </p>
          )}
        </ConfirmDialog>
      )}

      <LegalPrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
        {(
          (uiMode === 'simple'
            ? [
                ['bundle', 'Bundle', Layers],
                ['reminders', 'Reminders', Bell],
                ['law', 'Law', BookOpen],
                ['portal', 'Portal', Send],
              ]
            : [
                ['bundle', 'Bundle', Layers],
                ['search', 'Search', Search],
                ['prep', 'Prep', Pin],
                ['reminders', 'Reminders', Bell],
                ['portal', 'Portal', Send],
              ]) as Array<[NavTab, string, typeof Layers]>
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={`mobile-bottom-btn ${activeNav === id ? 'active' : ''}`}
            aria-current={activeNav === id ? 'page' : undefined}
            onClick={() => setActiveNav(id)}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {isHidden && (
        <div className="privacy-cover" role="dialog" aria-modal="true" aria-label="Screen hidden">
          <div className="privacy-cover-card">
            <h2 style={{ marginTop: 0 }}>Reading Notes</h2>
            <p className="text-muted">
              Screen masked for privacy. {pinHash ? 'Enter your PIN to resume.' : 'Click below to resume.'}
            </p>
            {pinHash ? (
              <div className="page-stack" style={{ marginTop: 12 }}>
                <input
                  ref={pinInputRef}
                  type="password"
                  className="input input-mono"
                  aria-label="Privacy unlock PIN"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Enter 4–6 digit PIN…"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleUnlockAttempt();
                  }}
                />
                {pinError && <div className="text-muted" style={{ color: 'var(--danger)' }}>{pinError}</div>}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleUnlockAttempt()}
                >
                  Unlock
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 10 }}
                onClick={() => setIsHidden(false)}
              >
                Resume CourtReady AU
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
