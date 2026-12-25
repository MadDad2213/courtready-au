import { useCallback, useEffect, useRef, useState } from 'react';

export type HelperReason = 'idle' | 'repeat-error' | 'quick-delete' | 'troubleshoot-twice';

export interface ActiveNudge {
  screen: string;
  reason: HelperReason;
}

const HINTS_STORAGE_KEY = 'courtready-hints-enabled';
const GLOBAL_COOLDOWN_MS = 2 * 60 * 1000;
const IDLE_MS = 25_000;

export function useConfusionTriggers(activeScreen: string, isWorkflowScreen: boolean) {
  const [hintsEnabled, setHintsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HINTS_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [activeNudge, setActiveNudge] = useState<ActiveNudge | null>(null);

  const nudgedScreensRef = useRef<Set<string>>(new Set());
  const lastNudgeAtRef = useRef<number>(0);
  const lastErrorRef = useRef<{ msg: string; count: number }>({ msg: '', count: 0 });
  const lastAddedAtRef = useRef<number>(0);
  const troubleshootCountRef = useRef<number>(0);

  const tryTriggerNudge = useCallback(
    (screen: string, reason: HelperReason) => {
      if (!hintsEnabled) return;
      if (nudgedScreensRef.current.has(screen)) return;
      const now = Date.now();
      if (lastNudgeAtRef.current > 0 && now - lastNudgeAtRef.current < GLOBAL_COOLDOWN_MS) {
        return;
      }
      nudgedScreensRef.current.add(screen);
      lastNudgeAtRef.current = now;
      setActiveNudge({ screen, reason });
    },
    [hintsEnabled],
  );

  // 25s idle trigger on key workflow screens
  useEffect(() => {
    if (!hintsEnabled || !isWorkflowScreen) return;
    let timer = window.setTimeout(() => {
      tryTriggerNudge(activeScreen, 'idle');
    }, IDLE_MS);

    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        tryTriggerNudge(activeScreen, 'idle');
      }, IDLE_MS);
    };

    window.addEventListener('pointerdown', reset, { passive: true });
    window.addEventListener('keydown', reset, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', reset);
      window.removeEventListener('keydown', reset);
    };
  }, [activeScreen, isWorkflowScreen, hintsEnabled, tryTriggerNudge]);

  const recordValidationError = useCallback(
    (msg: string) => {
      if (!msg) return;
      if (lastErrorRef.current.msg === msg) {
        lastErrorRef.current.count += 1;
      } else {
        lastErrorRef.current = { msg, count: 1 };
      }
      if (lastErrorRef.current.count >= 2) {
        tryTriggerNudge(activeScreen, 'repeat-error');
      }
    },
    [activeScreen, tryTriggerNudge],
  );

  const recordExhibitAdded = useCallback(() => {
    lastAddedAtRef.current = Date.now();
  }, []);

  const recordExhibitRemoved = useCallback(() => {
    if (lastAddedAtRef.current > 0 && Date.now() - lastAddedAtRef.current < 15_000) {
      tryTriggerNudge(activeScreen, 'quick-delete');
    }
  }, [activeScreen, tryTriggerNudge]);

  const recordTroubleshootVisit = useCallback(() => {
    troubleshootCountRef.current += 1;
    if (troubleshootCountRef.current >= 2) {
      tryTriggerNudge('troubleshoot', 'troubleshoot-twice');
    }
  }, [tryTriggerNudge]);

  const dismissNudge = useCallback(() => {
    setActiveNudge(null);
  }, []);

  const setHints = useCallback((enabled: boolean) => {
    setHintsEnabled(enabled);
    if (!enabled) setActiveNudge(null);
    try {
      localStorage.setItem(HINTS_STORAGE_KEY, String(enabled));
    } catch {
      // ignore
    }
  }, []);

  return {
    hintsEnabled,
    setHints,
    activeNudge,
    dismissNudge,
    recordValidationError,
    recordExhibitAdded,
    recordExhibitRemoved,
    recordTroubleshootVisit,
  };
}
