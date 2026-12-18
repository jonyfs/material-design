/**
 * The accessible name of a text field's input.
 *
 * React Native has no label association, no aria-invalid and no aria-required, so on device the name carries
 * what the web says with attributes: "required" (#234), then the error or supporting message while in error.
 * On the web the name is the label alone: aria-required and aria-invalid are set, and the message is linked
 * with aria-describedby, so repeating them in the name would read them twice.
 */
export function fieldName({label, accessibilityLabel, required, requiredLabel = 'required', error, errorText, supporting, web}: {
  label?: string | undefined; accessibilityLabel?: string | undefined; required?: boolean | undefined; requiredLabel?: string | undefined;
  error?: boolean | undefined; errorText?: string | undefined; supporting?: string | undefined; web: boolean;
}): string | undefined {
  const base = accessibilityLabel ?? label;
  if (web) return base;
  const parts = [base];
  if (required) parts.push(requiredLabel);
  if (error && (errorText || supporting)) parts.push(errorText || supporting);
  return parts.filter(Boolean).join(', ') || undefined;
}
