'use client';

import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { LinkBreak } from '@phosphor-icons/react/dist/ssr/LinkBreak';
import { Users } from '@phosphor-icons/react/dist/ssr/Users';

import { PersonRoleMark } from '@/components/main/shared/person-role-mark';

const DEFAULT_ICON_SIZE = 18;

export function PairingNotPairedIndicator({
  label = 'Not paired',
  iconSize = DEFAULT_ICON_SIZE,
  typographyVariant = 'body2',
}) {
  return (
    <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', minWidth: 0 }}>
      <LinkBreak
        size={iconSize}
        color="var(--mui-palette-warning-main)"
        weight="regular"
        aria-hidden
      />
      <Typography variant={typographyVariant} sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
        {label}
      </Typography>
    </Stack>
  );
}

export function PairingPartnerIndicator({
  subjectType,
  partnerName,
  actionLabel,
  iconSize = DEFAULT_ICON_SIZE,
  nameTypographyVariant = 'body2',
  actionTypographyVariant = 'body2',
}) {
  const partnerType = subjectType === 'Veteran' ? 'Guardian' : 'Veteran';

  return (
    <Stack
      direction="row"
      spacing={0.75}
      useFlexGap
      sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
    >
      <Users size={iconSize} color="var(--mui-palette-success-main)" weight="fill" aria-hidden />
      {actionLabel ? (
        <Typography component="span" variant={actionTypographyVariant} sx={{ fontWeight: 600 }}>
          {actionLabel}
        </Typography>
      ) : null}
      <PersonRoleMark personType={partnerType} />
      <Typography
        component="span"
        variant={nameTypographyVariant}
        sx={{ fontWeight: 600, overflowWrap: 'anywhere', minWidth: 0 }}
      >
        {partnerName}
      </Typography>
    </Stack>
  );
}

export function SearchPairingStatus({ row }) {
  const partnerName = row?.pairing;
  const paired = Boolean(partnerName && partnerName !== 'None');

  if (!paired) {
    return <PairingNotPairedIndicator typographyVariant="caption" iconSize={16} />;
  }

  return (
    <PairingPartnerIndicator
      subjectType={row.type}
      partnerName={partnerName}
      iconSize={16}
      nameTypographyVariant="caption"
    />
  );
}