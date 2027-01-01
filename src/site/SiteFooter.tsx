import { useState } from 'react';
import { Moon, Sun, Type } from 'lucide-react';
import { SiteLink } from './SiteLink';

const THEME_KEY = 'courtready-theme';
const FONT_KEY = 'courtready-font-size';

export function SiteFooter() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') {
      return 'dark';
    }
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [fontSize, setFontSize] = useState<'normal' | 'large'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.dataset.font === 'large') {
      return 'large';
    }
    try {
      return localStorage.getItem(FONT_KEY) === 'large' ? 'large' : 'normal';
    } catch {
      return 'normal';
    }
  });

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  function toggleFont() {
    const next = fontSize === 'normal' ? 'large' : 'normal';
    setFontSize(next);
    document.documentElement.dataset.font = next;
    try {
      localStorage.setItem(FONT_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <span>CourtReady AU — 100% local-first, zero uploads.</span>
        <nav className="site-footer-links" aria-label="Footer navigation">
          <SiteLink to="/app">Open App</SiteLink>
          <SiteLink to="/app?sample=1">Example Bundle</SiteLink>
          <SiteLink to="/start">Start Here</SiteLink>
          <SiteLink to="/guides">Guides</SiteLink>
          <SiteLink to="/programs">Programs</SiteLink>
          <SiteLink to="/support">Crisis &amp; Support</SiteLink>
          <SiteLink to="/privacy">Privacy</SiteLink>
        </nav>
        <div className="site-footer-prefs" role="group" aria-label="Display preferences">
          <button
            type="button"
            className="site-footer-pref-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? (
              <Moon size={14} aria-hidden="true" />
            ) : (
              <Sun size={14} aria-hidden="true" />
            )}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
          <button
            type="button"
            className="site-footer-pref-btn"
            onClick={toggleFont}
            aria-pressed={fontSize === 'large'}
            aria-label="Toggle larger text size"
          >
            <Type size={14} aria-hidden="true" />
            <span>{fontSize === 'large' ? 'Text A+' : 'Text A'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
