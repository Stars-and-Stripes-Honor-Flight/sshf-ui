import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import '@testing-library/jest-dom';
import { EssentialInfoSection } from '../essential-info-section';

/**
 * Issue #274: the visible label changes. The stored field stays flight.training_see_doc.
 */
describe('Guardian flight status training label (issue #274)', () => {
  function Harness({ trainingSeeDoc = true }) {
    const { control } = useForm({
      defaultValues: {
        flight: { training_see_doc: trainingSeeDoc },
      },
    });

    return (
      <EssentialInfoSection
        control={control}
        errors={{}}
        guardian={{}}
        onOpenHistory={() => {}}
        flightOptions={[]}
      />
    );
  }

  test('shows Training See Medical on the same flight.training_see_doc checkbox', async () => {
    const user = userEvent.setup();
    render(<Harness trainingSeeDoc />);

    expect(screen.queryByRole('checkbox', { name: 'Training See Doc' })).not.toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', { name: 'Training See Medical' });
    expect(checkbox).toBeChecked();
    expect(checkbox).toHaveAttribute('name', 'flight.training_see_doc');

    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toHaveAttribute('name', 'flight.training_see_doc');
  });
});
