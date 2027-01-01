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
      <button type="button" onClick={(event) => handleRowsPerPageChange({ target: { value: '25' } })}>
        Size 25
      </button>
      <button type="button" onClick={(event) => handlePageChange(event, 2)}>
        Page 2
      </button>
    </div>
  );
}

describe('useGridPagination', () => {
  test('treats the page as 0 immediately after a rows-per-page change on a later page', async () => {
    const user = userEvent.setup();
    render(<Probe page={1} defaultRowsPerPage={100} />);

    expect(screen.getByText('page 1 size 100')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Size 25' }));

    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();
  });

  test('uses the URL page after the pending reset is no longer needed', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Probe page={1} defaultRowsPerPage={100} />);

    await user.click(screen.getByRole('button', { name: 'Size 25' }));
    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();

    rerender(<Probe page={0} defaultRowsPerPage={100} />);
    expect(screen.getByText('page 0 size 25')).toBeInTheDocument();

    rerender(<Probe page={2} defaultRowsPerPage={100} />);
    expect(screen.getByText('page 2 size 25')).toBeInTheDocument();
  });
});
