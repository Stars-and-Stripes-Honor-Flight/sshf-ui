import { screen, waitFor } from '@testing-library/react';

export async function findViewAll(name = /View all( \d+)? in Search/) {
  return waitFor(() => {
    const control = screen.queryByRole('link', { name }) || screen.queryByRole('button', { name });
    expect(control).toBeInTheDocument();
    return control;
  });
}
