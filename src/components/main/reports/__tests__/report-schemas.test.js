/** @jest-environment node */

import { ReportCatalog } from '@/schemas/generated/reportCatalog.zod';
import { ReportResult } from '@/schemas/generated/reportResult.zod';

import { flightPacketFixture, reportCatalogFixture } from '../__fixtures__/flight-packet-fixture';

describe('report Zod schemas', () => {
  test('ReportResult accepts the flight packet fixture', () => {
    expect(ReportResult.safeParse(flightPacketFixture).success).toBe(true);
  });

  test('ReportCatalog accepts the catalog fixture', () => {
    expect(ReportCatalog.safeParse(reportCatalogFixture).success).toBe(true);
  });
});
