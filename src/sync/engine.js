const { getEffectiveMembers, getAncestorGroups } = require('./resolver');

const INTEGRATIONS = ['slack', 'google', 'github'];

async function syncGroup(groupId, db, queue) {
  const effectiveMemberIds = await getEffectiveMembers(groupId, db);

  const groupResult = await db.query('SELECT integrations FROM groups WHERE id = $1', [groupId]);
  if (!groupResult.rows.length) return;
  const integrations = groupResult.rows[0].integrations || {};

  for (const integration of INTEGRATIONS) {
    if (integrations[integrationKey(integration)]) {
      await queue.add('sync', {
        groupId,
        integration,
        effectiveUserIds: Array.from(effectiveMemberIds),
      });
    }
  }
}

async function syncGroupAndAncestors(groupId, db, queue) {
  const ancestors = await getAncestorGroups(groupId, db);
  const groupsToSync = new Set([groupId, ...ancestors]);
  for (const id of groupsToSync) {
    await syncGroup(id, db, queue);
  }
}

function integrationKey(integration) {
  const keys = {
    slack: 'slack_channel_id',
    google: 'google_group_email',
    github: 'github_team_slug',
  };
  return keys[integration];
}

module.exports = { syncGroup, syncGroupAndAncestors };
