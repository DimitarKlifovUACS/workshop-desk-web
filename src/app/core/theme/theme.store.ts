import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

/** Also read by the small script in index.html; keep the two the same. */
export const THEME_STORAGE_KEY = 'wd-theme';

/**
 * The colour theme: dark (default) or light.
 *
 * The theme is one attribute on <html>: data-theme="light". styles.scss gives the --wd-... colour variables
 * other values for it, so every component follows without knowing about themes.
 * The script in index.html sets the attribute before the first paint (otherwise a light-theme user would see
 * a dark flash while the app loads), so here we start from whatever it has set.
 */
@Injectable({ providedIn: 'root' })
export class ThemeStore {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly current = signal<Theme>(this.root.dataset['theme'] === 'light' ? 'light' : 'dark');

  readonly theme = this.current.asReadonly();

  toggle(): void {
    const next: Theme = this.current() === 'dark' ? 'light' : 'dark';
    // The attribute first, then the signal: the chart re-reads the CSS colours when the signal changes
    if (next === 'light') {
      this.root.dataset['theme'] = 'light';
    } else {
      delete this.root.dataset['theme'];
    }
    this.current.set(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked (strict privacy settings): the theme still works, it is just not remembered
    }
  }
}
