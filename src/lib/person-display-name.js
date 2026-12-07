export function formatPersonDisplayName(name) {
  if (!name) {
    return '';
  }

  return `${name.first || ''} ${name.last || ''}`.trim();
}