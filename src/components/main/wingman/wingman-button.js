'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';

import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { usePermissions } from '@/hooks/use-permissions';
import { useWingman } from '@/components/main/wingman/wingman-context';

const WINGMAN_ICON_64 = '/assets/wingman-eagle-64.png';

export function WingmanButton() {
  const theme = useTheme();
  const { can } = usePermissions();
  const { open, toggle, buttonRef, panelId } = useWingman();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (!can(PERMISSIONS.RECORDS_READ)) {
      setVisible(false);
      return undefined;
    }
    let active = true;
    void api
      .getSearchCatalog()
      .then((catalog) => {
        if (!active) {
          return;
        }
        setVisible(catalog?.features?.interpret === true);
      })
      .catch(() => {
        if (active) {
          setVisible(false);
        }
      });
    return () => {
      active = false;
    };
  }, [can]);

  if (!visible) {
    return null;
  }

  const controlHeight = { xs: 44, md: 40 };

  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="outlined"
      onClick={toggle}
      aria-label="Wingman"
      aria-expanded={open}
      aria-controls={panelId}
      aria-haspopup="dialog"
      sx={{
        minHeight: controlHeight,
        minWidth: { xs: 44, md: 'auto' },
        width: { xs: 44, md: 'auto' },
        borderRadius: '999px',
        gap: 1,
        px: { xs: 0, md: 1.5 },
        textTransform: 'none',
        fontWeight: 600,
        ...theme.applyStyles('dark', {
          borderColor: 'rgba(255, 255, 255, 0.38)',
          color: 'rgba(255, 255, 255, 0.92)',
          '&:hover': {
            borderColor: 'rgba(255, 255, 255, 0.55)',
            bgcolor: 'rgba(255, 255, 255, 0.06)',
          },
        }),
      }}
    >
      <Box component="img" src={WINGMAN_ICON_64} alt="" width={24} height={24} sx={{ flexShrink: 0 }} />
      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
        Wingman
      </Box>
    </Button>
  );
}