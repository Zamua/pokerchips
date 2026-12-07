/** A file's text, as Vite's `?raw` import gives it (used by tests). */
declare module '*?raw' {
  const text: string;
  export default text;
}
