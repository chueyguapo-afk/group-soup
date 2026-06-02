const { Queue, Worker } = require('bullmq');
const IORedis = require('ioredis');
const slackAdapter = require('../sync/adapters/slack');
const googleAdapter = require('../sync/adapters/google');
const githubAdapter = require('../sync/adapters/github');

let queue;
let worker;

function getQueue() {
  if (!queue) {
    const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
    queue = new Queue('group-sync', { connection });
  }
  return queue;
}

function startWorker(db) {
  const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });

  worker = new Worker(
    'group-sync',
    async (job) => {
      const { groupId, integration, effectiveUserIds } = job.data;

      const groupResult = await db.query('SELECT integrations FROM groups WHERE id = $1', [groupId]);
      if (!groupResult.rows.length) throw new Error(`Group ${groupId} not found`);
      const integrations = groupResult.rows[0].integrations || {};

      let userRows = [];
      if (effectiveUserIds.length) {
        const userResult = await db.query(
          'SELECT * FROM users WHERE id = ANY($1::uuid[])',
          [effectiveUserIds]
        );
        userRows = userResult.rows;
      }

      let result;
      if (integration === 'slack') {
        result = await slackAdapter.sync(
          integrations.slack_channel_id,
          userRows,
          process.env.SLACK_BOT_TOKEN
        );
      } else if (integration === 'google') {
        result = await googleAdapter.sync(
          integrations.google_group_email,
          userRows,
          {
            clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
            privateKey: process.env.GOOGLE_PRIVATE_KEY,
            customerId: process.env.GOOGLE_CUSTOMER_ID,
          }
        );
      } else if (integration === 'github') {
        result = await githubAdapter.sync(
          integrations.github_team_slug,
          userRows,
          { token: process.env.GITHUB_TOKEN, org: process.env.GITHUB_ORG }
        );
      } else {
        throw new Error(`Unknown integration: ${integration}`);
      }

      await db.query(
        `INSERT INTO sync_state (group_id, integration, last_synced_members, last_synced_at, status, error)
         VALUES ($1, $2, $3, NOW(), 'synced', NULL)
         ON CONFLICT (group_id, integration)
         DO UPDATE SET last_synced_members = $3, last_synced_at = NOW(), status = 'synced', error = NULL`,
        [groupId, integration, JSON.stringify(effectiveUserIds)]
      );

      return result;
    },
    { connection }
  );

  worker.on('failed', async (job, err) => {
    const { groupId, integration } = job.data;
    try {
      await db.query(
        `INSERT INTO sync_state (group_id, integration, last_synced_at, status, error)
         VALUES ($1, $2, NOW(), 'error', $3)
         ON CONFLICT (group_id, integration)
         DO UPDATE SET last_synced_at = NOW(), status = 'error', error = $3`,
        [groupId, integration, err.message]
      );
    } catch (dbErr) {
      console.error('Failed to write error sync_state:', dbErr.message);
    }
  });

  return worker;
}

module.exports = { getQueue, startWorker };
