# MaskedField

```tsx
<MaskedField format="cpf" value={v} onChangeText={setV} />
<MaskedField format="iban" value={v} onChangeText={setV} showExample />
```

Nineteen formats with a **real check digit**, not a length test. Brazilian: CPF, CNPJ, CEP, phone,
CNH, PIS/PASEP, voter ID (título de eleitor), RENAVAM, boleto, chave PIX. International: IBAN (mod 97), credit
card and IMEI (Luhn), ISBN-10/13, EAN/GTIN, VIN, MAC, UUID, US SSN. `isValid` is false until the
check digit actually passes, so a typo in the middle of a CPF is caught rather than accepted.

Three formats — IBAN, phone, credit card — have a **variable-length** mask, so `spec.mask` is a
function rather than a string for those. Read the slot count through `maskFor(format, value)`; going
at `spec.mask.match(...)` directly throws on exactly those three, which shipped once and blanked the
whole card.

`onChangeText` gives you the **raw** value, not the masked one — store the raw, render the mask.
Storing what the field displays means every consumer of that data has to strip punctuation, and the
punctuation is presentation.

`showExample` puts a valid specimen in the supporting text. Worth it for the formats nobody types
from memory (IBAN, VIN, RENAVAM); noise for CPF.

The label defaults to the format's own name, so `<MaskedField format="cnpj" />` is already labelled.
Pass `label` only when the field means something more specific than the document it holds — "Billing
CNPJ" rather than "CNPJ".
