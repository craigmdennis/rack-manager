const LOCAL_URL = /url\(\s*#[\w-]+\s*\)/gi;
const ALLOWED_FUNCTIONS = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'translate', 'rotate', 'scale', 'matrix', 'skewx', 'skewy']);

/**
 * Whether an attribute of stored SVG markup may stay. A drawing may refer only to its own parts:
 * a link must be a #fragment, and a value may hold only url(#id), colour and transform functions.
 * An allowlist, because CSS escapes (a backslash) let a denylist of `url(` be bypassed.
 */
// A value check only. DOMPurify runs first in SVG/generator.tsx and removes unknown attribute names,
// event handlers and script; never use this as the only filter.
export function isSafeSvgAttr(name: string, value: string): boolean {
  if (name === 'style' || value.includes('\\')) return false;
  // Any prefix, so a link attribute cannot pass under another namespace prefix.
  if (/(^|:)href$/i.test(name)) return value.trim().startsWith('#');
  const rest = value.replace(LOCAL_URL, '');
  if (/@import/i.test(rest)) return false;
  return [...rest.matchAll(/([a-z-]+)\s*\(/gi)].every((m) => ALLOWED_FUNCTIONS.has(m[1].toLowerCase()));
}
