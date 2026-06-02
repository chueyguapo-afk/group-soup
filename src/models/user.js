async function createUser(data, db) {
  const { name, email, external_ids = {} } = data;
  const result = await db.query(
    'INSERT INTO users (name, email, external_ids) VALUES ($1, $2, $3) RETURNING *',
    [name, email, JSON.stringify(external_ids)]
  );
  return result.rows[0];
}

async function getUser(id, db) {
  const result = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function listUsers(db) {
  const result = await db.query('SELECT * FROM users ORDER BY created_at DESC');
  return result.rows;
}

async function updateUser(id, data, db) {
  const fields = [];
  const values = [];
  let i = 1;

  if (data.name !== undefined) { fields.push(`name = $${i++}`); values.push(data.name); }
  if (data.email !== undefined) { fields.push(`email = $${i++}`); values.push(data.email); }
  if (data.external_ids !== undefined) { fields.push(`external_ids = $${i++}`); values.push(JSON.stringify(data.external_ids)); }

  if (!fields.length) return getUser(id, db);

  values.push(id);
  const result = await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function deleteUser(id, db) {
  await db.query('DELETE FROM users WHERE id = $1', [id]);
}

module.exports = { createUser, getUser, listUsers, updateUser, deleteUser };
