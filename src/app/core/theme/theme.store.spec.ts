import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeStore } from './theme.store';

describe('ThemeStore', () => {
  const root = document.documentElement;

  afterEach(() => {
    vi.restoreAllMocks();
    delete root.dataset['theme'];
    localStorage.removeItem(THEME_STORAGE_KEY);
  });

  it('is dark by default', () => {
    expect(TestBed.inject(ThemeStore).theme()).toBe('dark');
  });

  it('starts light when index.html has set the saved light theme', () => {
    root.dataset['theme'] = 'light';
    expect(TestBed.inject(ThemeStore).theme()).toBe('light');
  });

  it('switches the page to light and back, and remembers the choice', () => {
    const store = TestBed.inject(ThemeStore);

    store.toggle();
    expect(store.theme()).toBe('light');
    expect(root.dataset['theme']).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    store.toggle();
    expect(store.theme()).toBe('dark');
    expect(root.dataset['theme']).toBeUndefined();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('still switches when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const store = TestBed.inject(ThemeStore);

    store.toggle();
    expect(store.theme()).toBe('light');
  });
});
