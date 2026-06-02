async function getEffectiveMembers(groupId, db, visited = new Set()) {
  if (visited.has(groupId)) return new Set();
  visited.add(groupId);

  const directResult = await db.query(
    'SELECT user_id FROM group_members WHERE group_id = $1',
    [groupId]
  );
  const members = new Set(directResult.rows.map((r) => r.user_id));

  const childResult = await db.query(
    'SELECT child_group_id FROM group_children WHERE parent_group_id = $1',
    [groupId]
  );

  for (const { child_group_id } of childResult.rows) {
    const childMembers = await getEffectiveMembers(child_group_id, db, visited);
    for (const userId of childMembers) members.add(userId);
  }

  return members;
}

// Returns all groups that (directly or transitively) contain groupId as a child.
// Used to propagate changes upward when a group's membership changes.
async function getAncestorGroups(groupId, db, visited = new Set()) {
  if (visited.has(groupId)) return new Set();
  visited.add(groupId);

  const result = await db.query(
    'SELECT parent_group_id FROM group_children WHERE child_group_id = $1',
    [groupId]
  );

  const ancestors = new Set();
  for (const { parent_group_id } of result.rows) {
    ancestors.add(parent_group_id);
    const grandAncestors = await getAncestorGroups(parent_group_id, db, visited);
    for (const id of grandAncestors) ancestors.add(id);
  }

  return ancestors;
}

module.exports = { getEffectiveMembers, getAncestorGroups };
