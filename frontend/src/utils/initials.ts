/** Inicjały z imienia i nazwiska lub loginu: "Anna Łobejko" -> "AŁ", "anna.lobejko" -> "AL". */
export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/[\s._-]+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('');
  return initials.toLocaleUpperCase('pl-PL') || '?';
}
