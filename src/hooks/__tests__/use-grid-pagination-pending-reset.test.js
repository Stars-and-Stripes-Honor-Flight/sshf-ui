import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { useGridPagination } from '@/hooks/use-grid-pagination';

function Probe({ page = 0, defaultRowsPerPage = 100 }) {
  const setValues = jest.fn();
  const { rowsPerPage, effectivePage, handlePageChange, handleRowsPerPageChange } = useGridPagination({
    page,
    setValues,
    defaultRowsPerPage,
  });

  return (
    <div>
      <span>{`page ${effectivePage} size ${rowsPerPage}`}</span>
      <button type="button" onClick={() => handleRowsPerPageChange({ target: { value: '25' } })}>
        Size 25
      </button>
      <button type="button" onClick={(event) => handlePageChange(event, 1)}>
        Next
      </button>
    </div>
  );
}

describe('useGridPagination pending reset', () => {
  test('ignores a page change while a rows-per-page reset is still waiting for the URL', async () => {
    const user = userEvent.setup();
    render(<Probe page={1} defaultRowsPerPage={100} />);

    await user.click(screen.getByRole('button', { name: 'Size 25' }));
    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();
  });

  test('follows a later URL page when navigation replaces a pending reset', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Probe page={1} defaultRowsPerPage={100} />);

    await user.click(screen.getByRole('button', { name: 'Size 25' }));
    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();

    rerender(<Probe page={2} defaultRowsPerPage={100} />);

    expect(screen.getByText('page 2 size 25')).toBeInTheDocument();
  });
});
