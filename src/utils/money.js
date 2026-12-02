const MAX_DIGITS = 18;

export function toMinor(text, exponent) {
  const pattern =
    exponent === 0 ? /^(\d{1,15})$/ : new RegExp(`^(\\d{1,15})(?:\\.(\\d{1,${exponent}}))?$`);
  const m = pattern.exec(String(text).trim());
  if (!m) return null;
  const digits = `${m[1]}${(m[2] || '').padEnd(exponent, '0')}`.replace(/^0+(?=\d)/, '');
  return digits.length <= MAX_DIGITS ? digits : null;
}

export function formatMinor(minor, exponent) {
  const text = BigInt(minor)
    .toString()
    .padStart(exponent + 1, '0');
  return exponent === 0 ? text : `${text.slice(0, -exponent)}.${text.slice(-exponent)}`;
}

export function formatPrice(minor, exponent, currencyCode) {
  const [whole, fraction] = formatMinor(minor, exponent).split('.');
  const grouped = new Intl.NumberFormat('en-u-nu-latn').format(BigInt(whole));
  return `${currencyCode} ${grouped}${fraction ? `.${fraction}` : ''}`;
}
