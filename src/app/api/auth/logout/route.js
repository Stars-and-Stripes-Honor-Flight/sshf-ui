import { NextResponse } from 'next/server';

import { clearRefreshCookie } from '@/lib/auth/refresh-cookie';
import { isSameOriginAuthRequest } from '@/lib/auth/same-origin-request';

export async function POST(request) {
  if (!isSameOriginAuthRequest(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  clearRefreshCookie(response);
  return response;
}
