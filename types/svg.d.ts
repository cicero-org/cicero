declare module '*.svg' {
  /**
   * Same shape as `next/image-types/global` so this stays compatible once
   * `next-env.d.ts` (gitignored) references those image types.
   * Imported SVGs are passed to `next/image` as `src`.
   */
  const content: any;

  export default content;
}
