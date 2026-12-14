import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { useGridControls } from '@/hooks/use-grid-controls';

const mockReplace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: (key) => new URLSearchParams(window.location.search).get(key),
  }),
}));

const schema = {
  type: { defaultValue: 'veterans' },
  page: {
    defaultValue: 0,
    parse: (raw) => {
      const parsed = Number.parseInt(raw ?? '', 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    },
    serialize: (value) => String(value),
  },
  status: { defaultValue: 'Active' },
};

function Probe() {
  const { values, setValues, clear, activeCount } = useGridControls({ schema, pathname: '/waitlist' });
  return (
    <div>
      <span>{`${values.type}:${values.page}:${values.status}`}</span>
      <span>{`active ${activeCount}`}</span>
      <button type="button" onClick={() => setValues({ type: 'guardians', page: 0 })}>
        Guardians
      </button>
      <button type="button" onClick={() => setValues({ page: 2 })}>
        Page 2
      </button>
      <button type="button" onClick={clear}>
        Clear
      </button>
    </div>
  );
}

describe('useGridControls', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    window.history.pushState({}, '', '/waitlist');
  });

  test('reads defaults, writes the URL without scrolling, and clears back to the path', async () => {
    const user = userEvent.setup();
    render(<Probe />);

    expect(screen.getByText('veterans:0:Active')).toBeInTheDocument();
    expect(screen.getByText('active 0')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardians' }));
    expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=0', { scroll: false });

    window.history.pushState({}, '', '/waitlist?type=guardians&page=1&status=Flown');
    mockReplace.mockClear();
    render(<Probe />);
    expect(screen.getAllByText('guardians:1:Flown').length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole('button', { name: 'Page 2' })[0]);
    expect(mockReplace).toHaveBeenCalledWith('?type=guardians&page=2&status=Flown', { scroll: false });

    mockReplace.mockClear();
    await user.click(screen.getAllByRole('button', { name: 'Clear' })[0]);
    expect(mockReplace).toHaveBeenCalledWith('/waitlist', { scroll: false });
  });
});
