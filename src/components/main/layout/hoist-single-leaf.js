/**
 * When a nav group has exactly one child with the same title and a concrete href,
 * render that child at the group level (icon inherited from the group).
 */
export function hoistSingleLeafGroup(node) {
  const childItems = node.items;
  if (
    !Array.isArray(childItems) ||
    childItems.length !== 1 ||
    childItems[0].title !== node.title ||
    !childItems[0].href ||
    childItems[0].items
  ) {
    return null;
  }
  const child = childItems[0];
  return { ...child, icon: node.icon ?? child.icon };
}