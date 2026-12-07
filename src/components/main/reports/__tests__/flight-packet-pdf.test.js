import { downloadPdfBlob } from '../flight-packet-pdf';

const BLOB_URL = 'blob:flight-packet';

jest.mock('@react-pdf/renderer', () => ({
  pdf: jest.fn(),
  Document: () => null,
  Page: () => null,
  View: () => null,
  Text: () => null,
  StyleSheet: { create: (styles) => styles },
  Font: { register: jest.fn() },
}));

describe('downloadPdfBlob', () => {
  let originalCreateObjectURL;
  let originalRevokeObjectURL;
  let createObjectURL;
  let revokeObjectURL;

  beforeEach(() => {
    jest.useFakeTimers();
    originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    createObjectURL = jest.fn().mockReturnValue(BLOB_URL);
    revokeObjectURL = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    if (originalCreateObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
    } else {
      delete URL.createObjectURL;
    }
    if (originalRevokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
    } else {
      delete URL.revokeObjectURL;
    }
  });

  test('revokes the PDF URL after opening it in a new tab', () => {
    const targetWindow = { closed: false, location: { href: '' } };

    downloadPdfBlob(new Blob(['pdf']), { targetWindow });

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(targetWindow.location.href).toBe(BLOB_URL);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    jest.advanceTimersByTime(60_000);

    expect(revokeObjectURL).toHaveBeenCalledWith(BLOB_URL);
  });
});
