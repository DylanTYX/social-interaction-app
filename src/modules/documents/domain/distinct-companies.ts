export function distinctCompanies(
  items: ReadonlyArray<{ company: string | null }>,
): string[] {
  const seen = new Set<string>();
  for (const item of items) {
    const company = item.company?.trim();
    if (company) seen.add(company);
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}
