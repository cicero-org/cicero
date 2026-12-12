import { EB_Garamond, Roboto } from 'next/font/google';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';

/** Titles and headings. Variable face so weight 500 and italic both resolve. */
export const displayFont = EB_Garamond({
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  variable: '--font-eb-garamond',
});

/** UI and body. The `geist` package is already a dependency. */
export const sansFont = GeistSans;

/** Numbers, stats, and prices. */
export const monoFont = GeistMono;

/**
 * Google's sign-in button specifies Roboto. Loaded only on layouts that
 * render that button.
 */
export const robotoFont = Roboto({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto',
});

export const fontVariables = [
  sansFont.variable,
  monoFont.variable,
  displayFont.variable,
].join(' ');

export const bodyFontClassName = sansFont.className;
