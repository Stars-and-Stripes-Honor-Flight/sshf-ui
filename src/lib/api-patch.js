/**
 * PATCH a single `{ value }` field. Person seat, apparel, waiver, and mail-call
 * routes share this body shape.
 * @param {{ request: Function }} client
 * @param {string} path
 * @param {*} value
 */
export async function patchValue(client, path, value) {
  const response = await client.request(path, {
    method: 'PATCH',
    body: JSON.stringify({ value }),
  });
  return await response.json();
}
