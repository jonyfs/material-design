/**
 * Document and code formats — masks plus real validators.
 *
 * Not a component (no `.d.ts`), so this stays a plain module the field imports.
 *
 * WHY VALIDATORS AND NOT JUST MASKS. A mask makes a field look right; it says nothing about whether the
 * number is real. Every format here that HAS a check digit gets its check digit verified, because the
 * whole reason those digits exist is to catch the transposition a person makes while typing — and a
 * field that accepts `111.111.111-11` has taken the cost of the mask without the benefit. Formats with
 * no check digit (CEP, ZIP) validate shape only, and say so.
 *
 * ONE MASK ENGINE. `#` is any digit, `A` any letter, `*` either; everything else is a literal that the
 * mask inserts. Digits-only storage: the field keeps the raw value and formats for display, so a caller
 * never has to strip punctuation before sending it anywhere.
 */

const digits = (s) => String(s || '').replace(/\D+/g, '');
const alnum = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]+/g, '');

/**
 * Apply a mask to a raw string, stopping when either runs out.
 *
 * `mask` may be a FUNCTION of the raw value. Three of these formats are not fixed-length, and a fixed
 * mask was wrong for each in a different way: a 10-digit landline came out as `(11) 23456-789` because
 * the mobile mask puts five digits before the hyphen; a Mercosul plate came out as `ABC-1D23` when that
 * format has no hyphen at all; and an IBAN longer than 28 characters was TRUNCATED and then failed its
 * own mod-97 check — a valid Maltese IBAN rejected by the field meant to accept it.
 */
export function applyMask(raw, mask) {
  if (typeof mask === 'function') mask = mask(raw);
  if (!mask) return raw;
  let out = '', ri = 0;
  for (let i = 0; i < mask.length && ri < raw.length; i++) {
    const m = mask[i], c = raw[ri];
    if (m === '#') { if (/\d/.test(c)) { out += c; ri++; } else { ri++; i--; } }
    else if (m === 'A') { if (/[A-Za-z]/.test(c)) { out += c.toUpperCase(); ri++; } else { ri++; i--; } }
    else if (m === '*') { out += c.toUpperCase(); ri++; }
    else { out += m; if (c === m) ri++; }
  }
  return out;
}

/* ── Check-digit algorithms ─────────────────────────────────────────────────────────────────────── */

/** Luhn — cards, IMEI. */
function luhn(s) {
  const d = digits(s);
  if (d.length < 2) return false;
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
}

/** Brazilian mod-11, the shared core of CPF, CNPJ, PIS and título. */
function mod11(nums, weights) {
  const sum = nums.reduce((s, n, i) => s + n * weights[i], 0);
  const r = sum % 11;
  return r < 2 ? 0 : 11 - r;
}

function cpfValid(v) {
  const d = digits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;   // 111.111.111-11 passes mod 11 and is not a CPF
  const n = d.split('').map(Number);
  const d1 = mod11(n.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = mod11(n.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === n[9] && d2 === n[10];
}

function cnpjValid(v) {
  const d = digits(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const n = d.split('').map(Number);
  const d1 = mod11(n.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = mod11(n.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === n[12] && d2 === n[13];
}

/** PIS/PASEP/NIT — weights 3..2, and the remainder maps differently from CPF. */
function pisValid(v) {
  const d = digits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const w = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const sum = w.reduce((s, wi, i) => s + wi * +d[i], 0);
  const r = 11 - (sum % 11);
  return (r >= 10 ? 0 : r) === +d[10];
}

/** CNH — two check digits, and the second carries a documented offset when the first overflows. */
function cnhValid(v) {
  const d = digits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  let s1 = 0, s2 = 0;
  for (let i = 0, j = 9; i < 9; i++, j--) { s1 += +d[i] * j; s2 += +d[i] * (i + 1); }
  let dv1 = s1 % 11;
  const offset = dv1 >= 10 ? 2 : 0;
  dv1 = dv1 >= 10 ? 0 : dv1;
  let dv2 = (s2 % 11) - offset;
  if (dv2 < 0) dv2 += 11;
  dv2 = dv2 >= 10 ? 0 : dv2;
  return dv1 === +d[9] && dv2 === +d[10];
}

/** Título de eleitor — the first check digit uses the sequential part, the second adds the UF pair. */
function tituloValid(v) {
  const d = digits(v);
  if (d.length !== 12) return false;
  const uf = +d.slice(8, 10);
  if (uf < 1 || uf > 28) return false;                            // 01..28 are the assigned units
  let s1 = 0;
  for (let i = 0; i < 8; i++) s1 += +d[i] * (i + 2);
  let dv1 = s1 % 11; if (dv1 === 10) dv1 = 0;
  let s2 = +d[8] * 7 + +d[9] * 8 + dv1 * 9;
  let dv2 = s2 % 11; if (dv2 === 10) dv2 = 0;
  return dv1 === +d[10] && dv2 === +d[11];
}

/** CNJ court case number — the whole 20 digits reduce mod 97 to 1. */
function cnjValid(v) {
  const d = digits(v);
  if (d.length !== 20) return false;
  const rearranged = d.slice(0, 7) + d.slice(9) + d.slice(7, 9);
  let rem = 0;
  for (const ch of rearranged) rem = (rem * 10 + +ch) % 97;
  return rem === 1;
}

/** IBAN — move the first four characters to the end, letters become numbers, mod 97 must be 1. */
function ibanValid(v) {
  const s = alnum(v);
  if (s.length < 15 || s.length > 34 || !/^[A-Z]{2}\d{2}/.test(s)) return false;
  const moved = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const part = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const p of part) rem = (rem * 10 + +p) % 97;
  }
  return rem === 1;
}

/**
 * EAN-8 / EAN-13 / GTIN-14 — alternating 1/3 weights.
 *
 * Known and unavoidable limit: the 1/3 scheme cannot detect a transposition of two adjacent digits that
 * differ by 5 (…38… vs …83…), because both orders contribute the same weighted sum. ISBN-13 inherits it,
 * since ISBN-13 IS an EAN. Verified against real barcodes here rather than assumed — it is a property of
 * the standard, not of this implementation, and a caller relying on the check digit to catch every typo
 * should know the one case it misses. ISBN-10's mod 11 does not have this gap.
 */
function gtinValid(v) {
  const d = digits(v);
  if (![8, 12, 13, 14].includes(d.length)) return false;
  const body = d.slice(0, -1).split('').map(Number).reverse();
  const sum = body.reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return ((10 - (sum % 10)) % 10) === +d[d.length - 1];
}

/** ISBN-10 (mod 11, X allowed) and ISBN-13 (GTIN rules). */
function isbnValid(v) {
  const s = alnum(v).replace(/[^0-9X]/g, '');
  if (s.length === 13) return gtinValid(s);
  if (s.length !== 10) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += (10 - i) * +s[i];
  sum += s[9] === 'X' ? 10 : +s[9];
  return sum % 11 === 0;
}

/** Boleto linha digitável — 47 digits, each of the first three fields carrying its own mod-10. */
function boletoValid(v) {
  const d = digits(v);
  if (d.length !== 47) return false;
  const mod10 = (block) => {
    let sum = 0, w = 2;
    for (let i = block.length - 2; i >= 0; i--) {
      let n = +block[i] * w; if (n > 9) n -= 9;
      sum += n; w = w === 2 ? 1 : 2;
    }
    return ((10 - (sum % 10)) % 10) === +block[block.length - 1];
  };
  return mod10(d.slice(0, 10)) && mod10(d.slice(10, 21)) && mod10(d.slice(21, 32));
}

/* ── Format table ───────────────────────────────────────────────────────────────────────────────── */

const shape = (re) => (v) => re.test(String(v || '').trim());

/**
 * Every format the field knows. `mask` drives display, `validate` decides correctness, `hint` is what
 * the user is told when it fails — phrased as what to do, not as "invalid", which tells them nothing.
 */
export const FORMATS = {
  // ── Brasil
  cpf:      {mask: '###.###.###-##', keyboard: 'numeric', validate: cpfValid, label: 'CPF (Brazilian taxpayer ID)', hint: 'A CPF has 11 digits and valid check digits.', example: '123.456.789-09'},
  cnpj:     {mask: '##.###.###/####-##', keyboard: 'numeric', validate: cnpjValid, label: 'CNPJ (Brazilian company ID)', hint: 'A CNPJ has 14 digits and valid check digits.', example: '11.222.333/0001-81'},
  cep:      {mask: '#####-###', keyboard: 'numeric', validate: (v) => digits(v).length === 8, label: 'CEP (Brazilian postal code)', hint: 'A CEP has 8 digits.', example: '01310-100', checkDigit: false},
  phoneBR:  {mask: (raw) => (String(raw).length > 10 ? '(##) #####-####' : '(##) ####-####'), keyboard: 'phone-pad', validate: (v) => [10, 11].includes(digits(v).length), label: 'Phone number (Brazil)', hint: 'Enter the area code plus 8 or 9 digits.', example: '(11) 98765-4321', checkDigit: false},
  cnh:      {mask: '###########', keyboard: 'numeric', validate: cnhValid, label: 'CNH (Brazilian driver licence)', hint: 'Check the CNH number: it has 11 digits and valid check digits.', example: '02650306461'},
  pis:      {mask: '###.#####.##-#', keyboard: 'numeric', validate: pisValid, label: 'PIS/PASEP (Brazilian worker ID)', hint: 'Check the PIS/PASEP number: it has 11 digits and valid check digits.', example: '120.12345.67-2'},
  tituloEleitor: {mask: '#### #### ####', keyboard: 'numeric', validate: tituloValid, label: 'Voter registration number (Brazil)', hint: 'Check the voter registration number: it has 12 digits and valid check digits.', example: '1234 5678 0191'},
  placa:    {mask: (raw) => (/^[A-Z]{3}\d[A-Z]/i.test(String(raw)) ? '*******' : '***-****'), keyboard: 'default', label: 'Licence plate (Brazil)', example: 'ABC1D23', checkDigit: false,
             validate: (v) => /^[A-Z]{3}-?\d{4}$/.test(alnum(v).replace(/^([A-Z]{3})/, '$1')) || /^[A-Z]{3}\d[A-Z]\d{2}$/.test(alnum(v)),
             hint: 'Use the old format (ABC-1234) or the Mercosur format (ABC1D23).'},
  processoCNJ: {mask: '#######-##.####.#.##.####', keyboard: 'numeric', validate: cnjValid, label: 'Court case number (CNJ, Brazil)', hint: 'Check the CNJ case number: its check digits do not match.', example: '0001327-64.2018.8.26.0158'},
  boleto:   {mask: '#####.##### #####.###### #####.###### # ##############', keyboard: 'numeric', validate: boletoValid, label: 'Boleto payment line (Brazil)', hint: 'Check the payment line: its check digits do not match.', example: ''},

  // ── International
  iban:     {mask: (raw) => Array.from({length: Math.ceil(Math.min(34, Math.max(4, String(raw).length)) / 4)}, () => '****').join(' '), keyboard: 'default', validate: ibanValid, label: 'IBAN', hint: 'IBAN fails its mod-97 check.', example: 'DE89 3704 0044 0532 0130 00'},
  card:     {mask: '#### #### #### ####', keyboard: 'numeric', validate: luhn, label: 'Card number', hint: 'Card number fails its Luhn check.', example: '4111 1111 1111 1111'},
  imei:     {mask: '###############', keyboard: 'numeric', validate: (v) => digits(v).length === 15 && luhn(v), label: 'IMEI', hint: 'IMEI must be 15 digits and pass its Luhn check.', example: '490154203237518'},
  isbn:     {mask: '*************', keyboard: 'default', validate: isbnValid, label: 'ISBN', hint: 'ISBN-10 or ISBN-13 with a valid check digit.', example: '9780262033848'},
  gtin:     {mask: '##############', keyboard: 'numeric', validate: gtinValid, label: 'EAN / GTIN', hint: 'Barcode check digit does not match.', example: '4006381333931'},
  zipUS:    {mask: '#####-####', keyboard: 'numeric', validate: shape(/^\d{5}(-\d{4})?$/), label: 'ZIP code', hint: 'Five digits, or ZIP+4.', example: '94103', checkDigit: false},
  ssnUS:    {mask: '###-##-####', keyboard: 'numeric', label: 'SSN', example: '123-45-6789', checkDigit: false,
             validate: (v) => { const d2 = digits(v); return d2.length === 9 && !/^000|^666|^9/.test(d2) && d2.slice(3, 5) !== '00' && d2.slice(5) !== '0000'; },
             hint: 'Not an issuable SSN — area, group and serial cannot be zero.'},
  postcodeUK: {mask: (raw) => { const r = String(raw); const n = Math.min(7, Math.max(r.length, 1)); /* The inward code is always 3 characters, so the space goes 3 from the end, but only once the value is a complete postcode: spacing a partial one moves characters under the cursor. */ return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/i.test(r) ? '*'.repeat(n - 3) + ' ***' : '*'.repeat(n); }, keyboard: 'default', validate: shape(/^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i), label: 'Postcode', hint: 'UK postcode, e.g. SW1A 1AA.', example: 'SW1A 1AA', checkDigit: false},
};

/** Raw characters for a format — digits for numeric masks, alphanumerics otherwise. */
export const maskFor = (f, raw) => (typeof f.mask === 'function' ? f.mask(raw) : f.mask);

export const rawFor = (formatKey, text) => {
  const f = FORMATS[formatKey];
  if (!f) return String(text || '');
  // Probe the mask with the stripped text so a dynamic mask can decide on the real characters.
  const probe = maskFor(f, String(text || '').toUpperCase().replace(/[^0-9A-Z]+/g, ''));
  return /[A*]/.test(probe) ? alnum(text) : digits(text);
};

export const format = (formatKey, text) => {
  const f = FORMATS[formatKey];
  if (!f) return String(text || '');
  const raw = rawFor(formatKey, text);
  return applyMask(raw, maskFor(f, raw));
};
export const validate = (formatKey, text) => {
  const f = FORMATS[formatKey];
  if (!f) return true;
  return !!f.validate(text);
};

export default {FORMATS, applyMask, format, validate, rawFor, maskFor};
