/** @jest-environment node */

import { createTheme } from '@mui/material/styles';

import { compositeHex, contrastRatio, meetsWcagAa } from '@/lib/color-contrast';
import {
  ROSTER_CHIP_CONTRAST_CONTRACT,
  rosterOutlinedSemanticChipSx,
  rosterTabCountPillSx,
  rosterTrainingQueueNameColor,
} from '@/components/main/flight/roster-accessible-chips';
import { california, honorFlightBlue, kepple, redOrange, shakespeare, stormGrey } from '@/styles/theme/colors';
import { createTheme as buildTheme } from '@/styles/theme/create-theme';

function assertAa(label, foreground, background) {
  const ratio = contrastRatio(foreground, background);
  expect({ label, ratio, foreground, background }).toEqual(
    expect.objectContaining({
      label,
      foreground,
      background,
    })
  );
  expect(meetsWcagAa(ratio)).toBe(true);
}

describe('roster accessible chip contrast contract', () => {
  test.each([
    ['light needsTraining', ROSTER_CHIP_CONTRAST_CONTRACT.light.needsTraining],
    ['light seeMedical', ROSTER_CHIP_CONTRAST_CONTRACT.light.seeMedical],
    ['light okOutlined', ROSTER_CHIP_CONTRAST_CONTRACT.light.okOutlined],
    ['light tabCountNeutral', ROSTER_CHIP_CONTRAST_CONTRACT.light.tabCountNeutral],
    ['light trainingQueueSelectedName', ROSTER_CHIP_CONTRAST_CONTRACT.light.trainingQueueSelectedName],
    ['dark needsTraining', ROSTER_CHIP_CONTRAST_CONTRACT.dark.needsTraining],
    ['dark seeMedical', ROSTER_CHIP_CONTRAST_CONTRACT.dark.seeMedical],
    ['dark okOutlined', ROSTER_CHIP_CONTRAST_CONTRACT.dark.okOutlined],
    ['dark tabCountNeutral', ROSTER_CHIP_CONTRAST_CONTRACT.dark.tabCountNeutral],
    ['dark trainingQueueSelectedName', ROSTER_CHIP_CONTRAST_CONTRACT.dark.trainingQueueSelectedName],
    ['dark trainingQueueLinkName', ROSTER_CHIP_CONTRAST_CONTRACT.dark.trainingQueueLinkName],
    ['light activeStatusFilled', ROSTER_CHIP_CONTRAST_CONTRACT.light.activeStatusFilled],
    ['light completedStatusFilled', ROSTER_CHIP_CONTRAST_CONTRACT.light.completedStatusFilled],
    ['dark activeStatusFilled', ROSTER_CHIP_CONTRAST_CONTRACT.dark.activeStatusFilled],
    ['dark completedStatusFilled', ROSTER_CHIP_CONTRAST_CONTRACT.dark.completedStatusFilled],
  ])('%s meets WCAG AA', (_label, { fg, bg }) => {
    assertAa(_label, fg, bg);
  });

  test('outlined semantic chip sx uses dark palette strokes in light mode', () => {
    const light = createTheme({ palette: { mode: 'light' } });
    light.palette.warning = { ...light.palette.warning, dark: california[700], main: california[500], light: california[300] };
    light.palette.info = { ...light.palette.info, dark: shakespeare[700], main: shakespeare[500], light: shakespeare[300] };
    light.palette.success = { ...light.palette.success, dark: kepple[700], main: kepple[500], light: kepple[300] };

    expect(rosterOutlinedSemanticChipSx(light, 'warning').color).toBe(california[700]);
    expect(rosterOutlinedSemanticChipSx(light, 'info').color).toBe(shakespeare[700]);
    expect(rosterOutlinedSemanticChipSx(light, 'success').color).toBe(kepple[700]);
  });

  test('outlined error chip uses a darker light-mode red that clears 4.5:1 on white and the tinted fill', () => {
    const lightTheme = buildTheme({ primaryColor: 'honorFlightBlue' });
    const color = rosterOutlinedSemanticChipSx(lightTheme, 'error').color;
    const chipFill = compositeHex(lightTheme.palette.error.main, '#ffffff', 0.1);
    const tintedRow = compositeHex(lightTheme.palette.error.main, '#ffffff', 0.06);

    expect(color).toBe(redOrange[700]);
    expect(contrastRatio(redOrange[500], '#ffffff')).toBeLessThan(4.5);
    expect(contrastRatio(redOrange[600], chipFill)).toBeLessThan(4.5);
    assertAa('light missing-person chip on white', color, '#ffffff');
    assertAa('light missing-person chip on fill', color, chipFill);
    assertAa('light missing-person chip on tinted row', color, tintedRow);
  });

  test('tab count pill uses primary text in light mode', () => {
    const light = createTheme({ palette: { mode: 'light' } });
    light.palette.primary = { ...light.palette.primary, main: honorFlightBlue[600] };
    light.palette.neutral = light.palette.grey;
    expect(rosterTabCountPillSx(light, 'neutral').color).toBe(stormGrey[900]);
  });

  test('training queue selected name uses text.primary tones', () => {
    const dark = createTheme({ palette: { mode: 'dark' } });
  dark.palette.text = { primary: stormGrey[50] };
    expect(rosterTrainingQueueNameColor(dark, true)).toBe(stormGrey[50]);
    const light = createTheme({ palette: { mode: 'light' } });
    expect(rosterTrainingQueueNameColor(light, true)).toBe(stormGrey[900]);
  });
});

describe('roster accessible chips integration', () => {
  test('outlined semantic sx resolves palette dark/light strokes from the honorFlight theme', () => {
    const lightTheme = buildTheme({ primaryColor: 'honorFlightBlue' });
    expect(rosterOutlinedSemanticChipSx(lightTheme, 'warning').color).toBe(lightTheme.palette.warning.dark);
    expect(rosterOutlinedSemanticChipSx(lightTheme, 'info').color).toBe(lightTheme.palette.info.dark);
  });
});
