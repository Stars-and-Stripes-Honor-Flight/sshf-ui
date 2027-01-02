import { screen, waitFor } from '@testing-library/react';

export function findVisibleText(text, scope = screen) {
  return waitFor(() => {
    const live = screen.queryByTestId('wingman-announcer');
    const nodes = scope.queryAllByText(text).filter((node) => !live?.contains(node));
    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toBeVisible();
    return nodes[0];
  });
}
