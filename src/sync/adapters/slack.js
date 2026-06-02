// TODO: Use Slack Web API:
//   conversations.members  — list current channel members
//   conversations.invite   — add users to channel
//   conversations.kick     — remove users from channel
// Docs: https://api.slack.com/methods

async function sync(channelId, effectiveUsers, token) {
  const slackUserIds = effectiveUsers
    .map((u) => u.external_ids?.slack_user_id)
    .filter(Boolean);

  console.log(`[slack] Would sync channel ${channelId} with ${slackUserIds.length} members:`, slackUserIds);

  return { success: true, added: [], removed: [] };
}

module.exports = { sync };
