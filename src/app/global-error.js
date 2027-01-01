'use client';

import * as React from 'react';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';

import '@/styles/global.css';

import { applyDefaultSettings } from '@/lib/settings/apply-default-settings';
import { SettingsProvider } from '@/contexts/settings';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { ThemeProvider } from '@/components/core/theme-provider/theme-provider';

export default function GlobalError({ error, retry }) {
  const settings = applyDefaultSettings();

  return (
    <html lang={settings.language} suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="class" />
        <SettingsProvider settings={settings}>
          <ThemeProvider>
            <RouteErrorFallback error={error} retry={retry} />
          </ThemeProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
