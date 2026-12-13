import React from 'react';

export function SearchMatchHighlight({ text, query, searchType = 'name' }) {
  const value = String(text ?? '');
  if (!query || !value) return value;

  if (searchType === 'phone') {
    const queryDigits = String(query).replace(/\D/g, '');
    const digitPositions = Array.from(value.matchAll(/\d/g), (match) => match.index);
    const normalizedValue = digitPositions.map((position) => value[position]).join('');
    const matchStart = normalizedValue.indexOf(queryDigits);

    if (!queryDigits || matchStart < 0) return value;

    const start = digitPositions[matchStart];
    const end = digitPositions[matchStart + queryDigits.length - 1] + 1;
    return (
      <>
        {value.slice(0, start)}
        <strong>{value.slice(start, end)}</strong>
        {value.slice(end)}
      </>
    );
  }

  const normalizedQuery = String(query).trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const matchStart = value.toLocaleLowerCase().indexOf(normalizedQuery);
  if (!normalizedQuery || matchStart < 0) return value;

  const matchEnd = matchStart + normalizedQuery.length;
  return (
    <>
      {value.slice(0, matchStart)}
      <strong>{value.slice(matchStart, matchEnd)}</strong>
      {value.slice(matchEnd)}
    </>
  );
}
