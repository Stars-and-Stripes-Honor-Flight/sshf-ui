import { paths } from '@/paths';
import { authClient } from '@/lib/auth/domain/client';

/** Clear the session and send the user to sign-in. Shared by the account menu and AccessDenied. */
export async function signOutAndRedirect() {
  await authClient.signOut();
  window.location.href = paths.auth.domain.signIn;
}
