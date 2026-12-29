/** `@Digits(integer = 10, fraction = 2)` i `@DecimalMin("0.00")` z `ContractRequestDTO.contractValue`. */
const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export const INVALID_AMOUNT_MESSAGE =
  'Podaj kwotę nieujemną, do 10 cyfr przed przecinkiem i 2 po przecinku.';

/** Kwota z pola tekstowego: przecinek lub kropka, spacje dozwolone (`12 500,50`). `null`, gdy niepoprawna. */
export function parseAmount(value: string): number | null {
  const normalized = value.replace(/\s/g, '').replace(',', '.');
  return AMOUNT_PATTERN.test(normalized) ? Number(normalized) : null;
}

/** Kwota z API -> wartość pola tekstowego, np. `12500,50`. */
export function toAmountInput(amount: number): string {
  return amount.toFixed(2).replace('.', ',');
}
