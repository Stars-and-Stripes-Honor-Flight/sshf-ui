'use client';

import * as React from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { TShirt } from '@phosphor-icons/react/dist/ssr/TShirt';
import { House } from '@phosphor-icons/react/dist/ssr/House';
import { Camera } from '@phosphor-icons/react/dist/ssr/Camera';
import { Clock } from '@phosphor-icons/react/dist/ssr/Clock';
import { FormSectionHeader } from '@/components/main/shared/form-section-header';
import { FormSelectField } from '@/components/main/shared/form-select-field';
import { FormTextField } from '@/components/main/shared/form-text-field';
import {
  APPAREL_JACKET_SIZE_VALUES,
  APPAREL_SHIRT_SIZE_FORM_ORDER,
  getApparelJacketSizeLabel,
  getApparelShirtSizeLabel,
} from '@/constants/apparel-size-options';

const jacketSizeOptions = APPAREL_JACKET_SIZE_VALUES.map((size) => ({
  value: size,
  label: getApparelJacketSizeLabel(size),
}));

const shirtSizeOptions = APPAREL_SHIRT_SIZE_FORM_ORDER.map((size) => ({
  value: size,
  label: getApparelShirtSizeLabel(size),
}));

export function AdditionalDetailsSection({ control, errors, disabled = false }) {
  return (
    <Stack spacing={3}>
      <Typography
        variant="h5"
        sx={{
          fontWeight: 'bold',
          color: 'primary.main',
          px: 2,
          pt: 2,
        }}
      >
        Additional Details
      </Typography>

      {/* Apparel Information Card */}
      <Card id="apparel-section" elevation={2} sx={{ scrollMarginTop: { xs: '112px', md: '104px' } }}>
        <CardContent>
          <FormSectionHeader icon={TShirt} title="Apparel Information" />
          <Grid container spacing={3}>
            <FormSelectField
              control={control}
              name="apparel.item"
              label="Apparel Item"
              error={errors.apparel?.item}
              disabled={disabled}
              options={[
                { value: '', label: 'None' },
                { value: 'Jacket', label: 'Jacket' },
                { value: 'Polo', label: 'Polo' },
                { value: 'Both', label: 'Both' },
              ]}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormSelectField
              control={control}
              name="apparel.jacket_size"
              label="Jacket Size"
              error={errors.apparel?.jacket_size}
              disabled={disabled}
              options={jacketSizeOptions}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormSelectField
              control={control}
              name="apparel.shirt_size"
              label="Apparel Shirt Size"
              error={errors.apparel?.shirt_size}
              disabled={disabled}
              options={shirtSizeOptions}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormTextField
              control={control}
              name="apparel.date"
              label="Date Sent"
              error={errors.apparel?.date}
              disabled={disabled}
              type="date"
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormSelectField
              control={control}
              name="apparel.delivery"
              label="Delivery Method"
              error={errors.apparel?.delivery}
              disabled={disabled}
              options={[
                { value: '', label: 'None' },
                { value: 'Mailed', label: 'Mailed' },
                { value: 'Training', label: 'Training' },
                { value: 'Home', label: 'Home' },
              ]}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormTextField
              control={control}
              name="apparel.by"
              label="Sent By"
              error={errors.apparel?.by}
              disabled={disabled}
              inputProps={{ maxLength: 30 }}
              gridProps={{ size: { xs: 12, md: 4 } }}
            />
            <FormTextField
              control={control}
              name="apparel.notes"
              label="Apparel Notes"
              error={errors.apparel?.notes}
              disabled={disabled}
              multiline
              rows={3}
              gridProps={{ size: { xs: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Homecoming Card */}
      <Card elevation={2}>
        <CardContent>
          <FormSectionHeader icon={House} title="Homecoming Information" />
          <Grid container spacing={3}>
            <FormTextField
              control={control}
              name="homecoming.destination"
              label="Homecoming Destination"
              error={errors.homecoming?.destination}
              disabled={disabled}
              gridProps={{ size: { xs: 12 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Media Permissions Card */}
      <Card elevation={2}>
        <CardContent>
          <FormSectionHeader icon={Camera} title="Media Permissions" />
          <Grid container spacing={3}>
            <FormSelectField
              control={control}
              name="media_newspaper_ok"
              label="Newspaper Permission"
              disabled={disabled}
              options={[
                { value: 'Unknown', label: 'Unknown' },
                { value: 'Yes', label: 'Yes' },
                { value: 'No', label: 'No' },
              ]}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
            <FormSelectField
              control={control}
              name="media_interview_ok"
              label="Interview Permission"
              disabled={disabled}
              options={[
                { value: 'Unknown', label: 'Unknown' },
                { value: 'Yes', label: 'Yes' },
                { value: 'No', label: 'No' },
              ]}
              gridProps={{ size: { xs: 12, md: 6 } }}
            />
          </Grid>
        </CardContent>
      </Card>

      {/* Metadata Card */}
      <Card elevation={2}>
        <CardContent>
          <FormSectionHeader icon={Clock} title="Record Information" />
          <Grid container spacing={3}>
            <FormTextField
              control={control}
              name="metadata.created_at"
              label="Created At"
              error={errors.metadata?.created_at}
              disabled={true}
              InputProps={{ readOnly: true }}
              gridProps={{ xs: 12, md: 6 }}
            />
            <FormTextField
              control={control}
              name="metadata.created_by"
              label="Created By"
              error={errors.metadata?.created_by}
              disabled={true}
              InputProps={{ readOnly: true }}
              gridProps={{ xs: 12, md: 6 }}
            />
            <FormTextField
              control={control}
              name="metadata.updated_at"
              label="Updated At"
              error={errors.metadata?.updated_at}
              disabled={true}
              InputProps={{ readOnly: true }}
              gridProps={{ xs: 12, md: 6 }}
            />
            <FormTextField
              control={control}
              name="metadata.updated_by"
              label="Updated By"
              error={errors.metadata?.updated_by}
              disabled={true}
              InputProps={{ readOnly: true }}
              gridProps={{ xs: 12, md: 6 }}
            />
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
}
