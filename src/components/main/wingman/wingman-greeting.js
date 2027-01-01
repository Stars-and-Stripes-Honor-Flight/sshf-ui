'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  wingmanAssistantCardSx,
  wingmanOutlinedDismissSx,
} from '@/components/main/wingman/wingman-panel-styles';
import {
  WINGMAN_INTRO_BODY,
  WINGMAN_INTRO_DISMISS,
  WINGMAN_INTRO_STORAGE_KEY,
  WINGMAN_INTRO_TITLE,
  WINGMAN_WELCOME,
} from '@/lib/wingman-copy';

const WINGMAN_EAGLE_64 = '/assets/wingman-eagle-64.png';
const WINGMAN_EAGLE_128 = '/assets/wingman-eagle-128.png';

export function readWingmanIntroDismissed() {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(WINGMAN_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function WingmanGreeting({ compact = false, inputRef }) {
  const greetingFocusRef = React.useRef(null);
  const titleId = React.useId();
  const bodyId = React.useId();
  const [persistedDismissed, setPersistedDismissed] = React.useState(false);
  const [sessionDismissed, setSessionDismissed] = React.useState(false);
  const [storageChecked, setStorageChecked] = React.useState(false);

  React.useEffect(() => {
    setPersistedDismissed(readWingmanIntroDismissed());
    setStorageChecked(true);
  }, []);

  const showIntro = !sessionDismissed && (!storageChecked || !persistedDismissed);
  const controlHeight = compact ? 44 : 40;

  const handleDismissIntro = React.useCallback(() => {
    setSessionDismissed(true);
    try {
      window.localStorage.setItem(WINGMAN_INTRO_STORAGE_KEY, '1');
    } catch {
      // persist dismissal for this session only
    }
    if (compact) {
      greetingFocusRef.current?.focus();
    } else {
      inputRef?.current?.focus();
    }
  }, [compact, inputRef]);

  return (
    <Box component="li" data-testid="wingman-greeting" ref={greetingFocusRef} tabIndex={-1} sx={{ outline: 'none' }}>
      <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ width: '100%' }}>
        <Box
          component="img"
          src={WINGMAN_EAGLE_64}
          srcSet={`${WINGMAN_EAGLE_128} 2x`}
          alt=""
          width={compact ? 28 : 32}
          height={compact ? 28 : 32}
          sx={{ flexShrink: 0, mt: 0.25, borderRadius: '50%' }}
        />
        <Card variant="outlined" sx={(theme) => wingmanAssistantCardSx(theme)}>
          <CardContent sx={{ py: 1.5, px: 1.75, '&:last-child': { pb: 1.5 } }}>
            <Stack spacing={1.5}>
              {showIntro ? (
                <>
                  <Typography id={titleId} variant="subtitle2" sx={{ textWrap: 'balance' }}>
                    {WINGMAN_INTRO_TITLE}
                  </Typography>
                  <Typography id={bodyId} variant="body2">
                    {WINGMAN_INTRO_BODY}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    aria-describedby={`${titleId} ${bodyId}`}
                    onClick={handleDismissIntro}
                    sx={(theme) => ({
                      ...wingmanOutlinedDismissSx(theme),
                      minHeight: controlHeight,
                    })}
                  >
                    {WINGMAN_INTRO_DISMISS}
                  </Button>
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {WINGMAN_WELCOME}
                </Typography>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}