/** Największa wartość `Integer` w Javie - typ identyfikatorów w backendzie. */
const MAX_ID = 2_147_483_647;

/** Id z adresu (np. `/clients/:id`); `null` dla wartości, które nie mogą być id (bez zapytania do API). */
export function parseEntityId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return id > 0 && id <= MAX_ID ? id : null;
}
