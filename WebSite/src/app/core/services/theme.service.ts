import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';

@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'mis-finanzas-theme';

  readonly isDark = signal(false);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem(this.storageKey);
      const prefersDark =
        savedTheme === 'dark' ||
        (!savedTheme && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

      this.applyTheme(Boolean(prefersDark));
    }
  }

  toggleTheme(): void {
    this.applyTheme(!this.isDark());
  }

  private applyTheme(dark: boolean): void {
    this.isDark.set(dark);
    const body = this.document.body;
    body.classList.toggle('dark-theme', dark);

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.storageKey, dark ? 'dark' : 'light');
    }
  }
}
