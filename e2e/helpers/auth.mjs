const TOKEN_KEYS = {
  access: 'google-access-token',
  expiry: 'google-token-expiry',
  refreshSession: 'google-has-refresh-session',
};

/** Seed a valid access token before the app hydrates (no real OAuth). */
export async function seedAuthenticatedSession(page) {
  await page.addInitScript(() => {
    const expiry = Date.now() + 60 * 60 * 1000;
    localStorage.setItem('google-access-token', 'e2e-access-token');
    localStorage.setItem('google-token-expiry', String(expiry));
    localStorage.setItem('google-has-refresh-session', '1');
    localStorage.setItem(
      'flights-list',
      JSON.stringify([
        {
          _id: 'flight-e2e-214',
          name: 'May 2026',
          flight_date: '2026-05-01',
        },
      ])
    );
  });
}

export async function clearAuthenticatedSession(page) {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

export { TOKEN_KEYS };