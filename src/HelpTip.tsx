import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';

interface HelpTipProps {
  label: string;
  tip: string;
  side?: 'top' | 'bottom';
}

export function HelpTip({ label, tip, side = 'top' }: HelpTipProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const offset = 8;
    setCoords({
      top: side === 'top' ? rect.top - offset : rect.bottom + offset,
      left: rect.left + rect.width / 2,
    });
  }, [side]);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onClick = (event: MouseEvent) => {
      if (btnRef.current?.contains(event.target as Node)) return;
      if (tipRef.current?.contains(event.target as Node)) return;
      close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  const isCoarse =
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches;

  const handleTrigger = () => {
    if (isCoarse) setOpen((prev) => !prev);
  };

  const tipId = `tip-${label.replace(/\s+/g, '-').toLowerCase()}`;
  const baseTransform =
    side === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="helptip-btn"
        aria-label={`Explanation for ${label}`}
        aria-expanded={open}
        aria-controls={tipId}
        onMouseEnter={() => {
          if (!isCoarse) setOpen(true);
        }}
        onMouseLeave={() => {
          if (!isCoarse) setOpen(false);
        }}
        onFocus={() => {
          if (!isCoarse) setOpen(true);
        }}
        onBlur={() => {
          if (!isCoarse) setOpen(false);
        }}
        onClick={handleTrigger}
      >
        ?
      </button>
      {open &&
        createPortal(
          <div
            ref={tipRef}
            id={tipId}
            role="tooltip"
            className="helptip-popover"
            style={{
              top: coords.top,
              left: coords.left,
              '--helptip-base-transform': baseTransform,
            } as CSSProperties}
          >
            <p>{tip}</p>
            <span
              className="helptip-caret"
              style={
                side === 'top'
                  ? { bottom: '-6px' }
                  : { top: '-6px', transform: 'rotate(180deg)' }
              }
            />
          </div>,
          document.body,
        )}
    </>
  );
}
