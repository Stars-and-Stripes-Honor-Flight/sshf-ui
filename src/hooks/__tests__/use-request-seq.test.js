import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import '@testing-library/jest-dom';

import { useRequestSeq } from '@/hooks/use-request-seq';

function Probe() {
  const { next, isCurrent } = useRequestSeq();

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          const first = next();
          const second = next();
          screen.getByTestId('status').textContent = `${isCurrent(first)}:${isCurrent(second)}`;
        }}
      >
        Start two
      </button>
      <span data-testid="status">idle</span>
    </div>
  );
}

describe('useRequestSeq', () => {
  test('marks only the latest request as current', async () => {
    const user = userEvent.setup();
    render(<Probe />);

    await user.click(screen.getByRole('button', { name: 'Start two' }));

    expect(screen.getByTestId('status')).toHaveTextContent('false:true');
  });
});
