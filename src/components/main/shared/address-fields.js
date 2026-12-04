'use client';

import * as React from 'react';

import { FormTextField } from './form-text-field';

export function AddressFields({
  control,
  errors,
  prefix = 'address',
  showCounty = false,
  showPhoneEve = false,
  showPhoneMbl = true,
  showEmail = true,
  disabled = false,
}) {
  return (
    <>
      <FormTextField
        control={control}
        name={`${prefix}.street`}
        label="Street Address"
        error={errors[prefix]?.street}
        required
        disabled={disabled}
        gridProps={{ size: { xs: 12, md: 12 } }}
      />
      <FormTextField
        control={control}
        name={`${prefix}.city`}
        label="City"
        error={errors[prefix]?.city}
        required
        disabled={disabled}
        gridProps={{ size: { xs: 12, md: 6 } }}
      />
      {showCounty ? (
        <FormTextField
          control={control}
          name={`${prefix}.county`}
          label="County"
          error={errors[prefix]?.county}
          disabled={disabled}
          gridProps={{ size: { xs: 12, md: 6 } }}
        />
      ) : null}
      <FormTextField
        control={control}
        name={`${prefix}.state`}
        label="State"
        error={errors[prefix]?.state}
        required
        disabled={disabled}
        gridProps={{ size: { xs: 12, md: 3 } }}
      />
      <FormTextField
        control={control}
        name={`${prefix}.zip`}
        label="ZIP Code"
        error={errors[prefix]?.zip}
        required
        rules={{
          pattern: {
            value: /^\d{5}(-\d{4})?$/,
            message: 'Enter a valid ZIP Code.',
          },
        }}
        disabled={disabled}
        gridProps={{ size: { xs: 12, md: 3 } }}
      />
      <FormTextField
        control={control}
        name={`${prefix}.phone_day`}
        label="Day Phone"
        error={errors[prefix]?.phone_day}
        required
        phone
        disabled={disabled}
        gridProps={{ size: { xs: 12, md: showPhoneEve || showPhoneMbl ? 4 : 6 } }}
      />
      {showPhoneEve ? (
        <FormTextField
          control={control}
          name={`${prefix}.phone_eve`}
          label="Evening Phone"
          error={errors[prefix]?.phone_eve}
          phone
          disabled={disabled}
          gridProps={{ size: { xs: 12, md: 4 } }}
        />
      ) : null}
      {showPhoneMbl ? (
        <FormTextField
          control={control}
          name={`${prefix}.phone_mbl`}
          label="Mobile Phone"
          error={errors[prefix]?.phone_mbl}
          phone
          disabled={disabled}
          gridProps={{ size: { xs: 12, md: showPhoneEve ? 4 : 6 } }}
        />
      ) : null}
      {showEmail ? (
        <FormTextField
          control={control}
          name={`${prefix}.email`}
          label="Email"
          error={errors[prefix]?.email}
          type="email"
          disabled={disabled}
          gridProps={{ size: { xs: 12, md: 6 } }}
        />
      ) : null}
    </>
  );
}