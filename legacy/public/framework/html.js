const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class SafeHtml {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

function toHtml(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (value == null || value === false) return '';
  return String(value).replace(/[&<>"']/g, (c) => escapes[c]);
}

// Tagged template. Interpolated values are escaped unless they are html`` too.
// Always quote attributes; escaping does not make untrusted URLs safe in href.
export function html(strings, ...values) {
  return new SafeHtml(
    strings.reduce((out, s, i) => out + toHtml(values[i - 1]) + s),
  );
}
