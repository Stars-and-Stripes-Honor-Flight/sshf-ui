import { layoutConfig } from '../config';

function navTitle(key) {
  for (const group of layoutConfig.navItems) {
    for (const item of group.items) {
      const match = item.items?.find((child) => child.key === key);
      if (match) {
        return match.title;
      }
    }
  }
  return undefined;
}

describe('Create action labels (#335)', () => {
  test('nav create links use the same Title Case wording as the create buttons', () => {
    expect(navTitle('veteran:create')).toBe('Create Veteran');
    expect(navTitle('guardian:create')).toBe('Create Guardian');
    expect(navTitle('flights:create')).toBe('Create Flight');
  });
});
