import type { Viewport } from 'next';

/**
 * Shared root viewport for every html-root layout.
 * `viewportFit: 'cover'` unlocks env(safe-area-inset-*) on notched phones.
 * themeColor matches Paper & Ink `--background` light / dark.
 */
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'oklch(0.985 0.003 245)' },
    { media: '(prefers-color-scheme: dark)', color: 'oklch(0.15 0.008 250)' },
  ],
};
