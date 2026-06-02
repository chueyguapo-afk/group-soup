async function createGroup(data, db) {
  const { name, description = null, integrations = {} } = data;
  const result = await db.query(
    'INSERT INTO groups (name, description, integrations) VALUES ($1, $2, $3) RETURNING *',
    [name, description, JSON.stringify(integrations)]
  );
  return result.rows[0];
}

async function getGroup(id, db) {
  const result = await db.query('SELECT * FROM groups WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function listGroups(db) {
  const result = await db.query('SELECT * FROM groups ORDER BY created_at DESC');
  return result.rows;
}

async function updateGroup(id, data, db) {
  const fields = [];
  const values = [];
  let i = 1;

  if (data.name !== undefined) { fields.push(`name = $${i++}`); values.push(data.name); }
  if (data.description !== undefined) { fields.push(`description = $${i++}`); values.push(data.description); }
  if (data.integrations !== undefined) { fields.push(`integrations = $${i++}`); values.push(JSON.stringify(data.integrations)); }

  if (!fields.length) return getGroup(id, db);

  values.push(id);
  const result = await db.query(
    `UPDATE groups SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function deleteGroup(id, db) {
  await db.query('DELETE FROM groups WHERE id = $1', [id]);
}

async function addMember(groupId, userId, db) {
  await db.query(
    'INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [groupId, userId]
  );
}

async function removeMember(groupId, userId, db) {
  await db.query(
    'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
}

async function addChildGroup(parentId, childId, db) {
  await db.query(
    'INSERT INTO group_children (parent_group_id, child_group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [parentId, childId]
  );
}

async function removeChildGroup(parentId, childId, db) {
  await db.query(
    'DELETE FROM group_children WHERE parent_group_id = $1 AND child_group_id = $2',
    [parentId, childId]
  );
}

module.exports = {
  createGroup,
  getGroup,
  listGroups,
  updateGroup,
  deleteGroup,
  addMember,
  removeMember,
  addChildGroup,
  removeChildGroup,
};
