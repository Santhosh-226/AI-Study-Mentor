/**
 * Conditional className combiner — a minimal clsx replacement.
 * Accepts strings, arrays, and objects; falsy values are skipped.
 * @param  {...any} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  const out = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === 'string') {
      out.push(input);
    } else if (Array.isArray(input)) {
      const inner = cn(...input);
      if (inner) out.push(inner);
    } else if (typeof input === 'object') {
      for (const [cls, on] of Object.entries(input)) {
        if (on) out.push(cls);
      }
    }
  }
  return out.join(' ');
}
