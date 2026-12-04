export function isActivityChangeEmpty(change) {
  const value = change == null ? '' : String(change).trim();
  return value === '' || value === '—';
}