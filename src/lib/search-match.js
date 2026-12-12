const normalizeName = (value) => String(value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const getPerson = (row) => row?.value ?? row ?? {};

export function getSearchResultName(row) {
  const person = getPerson(row);
  const fullName = person.full_name ?? person.fullName;
  if (fullName) return String(fullName).trim();

  const firstName = person.name_first ?? person.firstName ?? person.name ?? '';
  const lastName = person.name_last ?? person.lastName ?? person.lastname ?? '';
  const normalizedFirstName = String(firstName).trim();
  const normalizedLastName = String(lastName).trim();

  if (
    normalizedLastName &&
    (normalizeName(normalizedFirstName) === normalizeName(normalizedLastName) ||
      normalizeName(normalizedFirstName).endsWith(` ${normalizeName(normalizedLastName)}`))
  ) {
    return normalizedFirstName;
  }

  return [normalizedFirstName, normalizedLastName].filter(Boolean).join(' ');
}

const matchesName = (row, query) => {
  const person = getPerson(row);
  const normalizedQuery = normalizeName(query);
  const firstName = person.name_first ?? person.firstName ?? person.name ?? '';
  const lastName = person.name_last ?? person.lastName ?? person.lastname ?? '';
  const fullName = getSearchResultName(person);
  const candidates = [firstName, lastName, fullName, person.name, person.full_name, person.fullName];

  return candidates.some((candidate) => normalizeName(candidate).includes(normalizedQuery));
};

const getPhoneNumbers = (row) => {
  const person = getPerson(row);

  return Object.entries(person)
    .filter(([key]) => /phone|mobile|cell/i.test(key))
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value === 'string' || typeof value === 'number')
    .map((value) => String(value).replace(/\D/g, ''))
    .filter(Boolean);
};

const matchesPhone = (row, query) => {
  const normalizedQuery = String(query ?? '').replace(/\D/g, '');
  return normalizedQuery.length > 0 && getPhoneNumbers(row).some((phone) => phone.includes(normalizedQuery));
};

export function classifySearchResults(rows = [], query = '', searchType = 'name') {
  if (!String(query ?? '').trim()) {
    return { exactMatches: rows, similarMatches: [] };
  }

  const isExact = searchType === 'phone' ? matchesPhone : matchesName;
  const exactMatches = [];
  const similarMatches = [];

  rows.forEach((row) => {
    (isExact(row, query) ? exactMatches : similarMatches).push(row);
  });

  return { exactMatches, similarMatches };
}
