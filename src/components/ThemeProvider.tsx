import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'system';
export const THEME_STORAGE_KEY = 'agg-theme';
// This inline script runs before the page paints; it contains no user input.
export const THEME_BOOTSTRAP = `(function(){try{var t=localStorage.getItem('agg-theme');var p=t==='light'||t==='dark'?t:'system';var d=p==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p;document.documentElement.dataset.theme=d;}catch(e){}})();`;

const ThemeContext = createContext<{ choice: ThemeChoice; setChoice: (choice: ThemeChoice) => void }>({ choice: 'system', setChoice: () => {} });

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [choice, setState] = useState<ThemeChoice>('system');
  useEffect(() => {
    setState(readChoice());
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const preference = readChoice();
      document.documentElement.dataset.theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
      setState(preference);
    };
    apply();
    media.addEventListener('change', apply);
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) apply();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', apply);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const setChoice = (next: ThemeChoice) => {
    setState(next);
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
    document.documentElement.dataset.theme = next === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : next;
  };
  return <ThemeContext.Provider value={{ choice, setChoice }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
