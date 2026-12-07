'use client';

import { api } from '@/lib/api';
import { clearLastHomeSearch } from '@/lib/home-search-last-search';
import { clearHomeSearchResults } from '@/lib/home-search-results-cache';
import { SAME_ORIGIN_AUTH_HEADERS } from '@/lib/auth/same-origin-request';
import { tokenManager } from './tokenManager';
import { accessFromPermissionsProbe } from './permissions-probe';

/** End-user sign-in scopes. Directory group lookup stays on the API. */
export const GOOGLE_SIGN_IN_SCOPE = 'email profile';

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

function generateToken() {
  const arr = new Uint8Array(12);
  window.crypto.getRandomValues(arr);
  return Array.from(arr, (v) => v.toString(16).padStart(2, '0')).join('');
}

class AuthClient {
  constructor() {
    this.googleAuthInitialized = false;
    this.tokenClient = null;
    this.getUserPromise = null; // Cache for in-flight getUser requests
  }

  async initializeGoogleAuth() {
    if (typeof window === 'undefined' || this.googleAuthInitialized) return;
    
    await new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.onload = resolve;
      document.head.appendChild(script);
    });

    this.tokenClient = window.google.accounts.oauth2.initCodeClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SIGN_IN_SCOPE,
      callback: (response) => {
        if (response.code) {
          this.exchangeCodeForTokens(response.code);
        }
      },
      ux_mode: 'popup',
      access_type: 'offline',
      prompt: 'consent',
    });

    this.googleAuthInitialized = true;
  }

  // Exchange authorization code for tokens
  async exchangeCodeForTokens(code) {
    try {
      const response = await fetch('/api/auth/token', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...SAME_ORIGIN_AUTH_HEADERS,
        },
        body: JSON.stringify({ code }),
      });

      if (!response.ok) {
        throw new Error('Failed to exchange code for tokens');
      }

      const { accessToken, expiresIn, hasRefreshSession } = await response.json();

      tokenManager.storeTokenData(accessToken, expiresIn, {
        hasRefreshSession: Boolean(hasRefreshSession),
      });
      
      if (this.authCallback) {
        this.authCallback();
      }
    } catch (error) {
      console.error('Token exchange error:', error);
      if (this.authCallback) {
        this.authCallback(error);
      }
    }
  }

  async signInWithOAuth({ provider }) {
    if (provider !== 'google') {
      return { error: 'Unsupported provider' };
    }

    try {
      await this.initializeGoogleAuth();

      return new Promise((resolve) => {
        this.authCallback = async (error) => {
          if (error) {
            resolve({ error: error.message });
            return;
          }
          
          // Immediately fetch user info after getting token
          const { data } = await this.getUser();
          resolve({ data }); // Return the user data with the resolution
        };
        
        this.tokenClient.requestCode();
      });

    } catch (error) {
      console.error('Google Auth Error:', error);
      return { error: 'Failed to authenticate with Google' };
    }
  }

  async getUser() {
    // If there's already a getUser request in progress, return that promise instead of making a new call
    if (this.getUserPromise) {
      return this.getUserPromise;
    }

    // Create the promise and cache it
    this.getUserPromise = (async () => {
      try {
        // Get a valid token using token manager
        const token = await tokenManager.getValidToken();

        if (!token) {
          return { data: null };
        }

        // Fetch basic user info
        const userResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!userResponse.ok) {
          throw new Error('Failed to fetch user info');
        }

        const userData = await userResponse.json();

        let access = {
          permissions: [],
          roles: [],
          hasAccess: false,
          evaluatedAt: null,
          expiresAt: null,
          probeFailed: false,
        };

        try {
          const summary = await api.getPermissions();
          access = accessFromPermissionsProbe(summary);
        } catch (error) {
          // A 503 should not block sign-in, and it is not "no permissions".
          access = accessFromPermissionsProbe({ error });
        }

        const user = {
          id: userData.sub,
          email: userData.email,
          firstName: userData.given_name,
          lastName: userData.family_name,
          avatar: userData.picture,
          roles: access.roles,
          permissions: access.permissions,
          hasAccess: access.hasAccess,
          evaluatedAt: access.evaluatedAt,
          expiresAt: access.expiresAt,
          membershipProbeFailed: access.probeFailed,
        };

        // Store the complete user data
        localStorage.setItem('user-data', JSON.stringify(user));

        return { data: user };
      } catch (error) {
        console.error('Error fetching user:', error);
        await tokenManager.clearTokens();
        localStorage.removeItem('user-data');
        return { data: null };
      } finally {
        // Clear the cached promise so future calls can make new requests
        this.getUserPromise = null;
      }
    })();

    return this.getUserPromise;
  }

  async signOut() {
    await tokenManager.clearTokens();
    localStorage.removeItem('user-data');
    clearLastHomeSearch();
    clearHomeSearchResults();
    return {};
  }
}

export const authClient = new AuthClient();
