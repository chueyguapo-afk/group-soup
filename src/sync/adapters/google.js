// TODO: Use Google Admin SDK Directory API:
//   admin.members.list   — list current group members
//   admin.members.insert — add member to group
//   admin.members.delete — remove member from group
// Docs: https://developers.google.com/admin-sdk/directory/reference/rest/v1/members

async function sync(groupEmail, effectiveUsers, credentials) {
  const googleEmails = effectiveUsers
    .map((u) => u.external_ids?.google_email || u.email)
    .filter(Boolean);

  console.log(`[google] Would sync group ${groupEmail} with ${googleEmails.length} members:`, googleEmails);

  return { success: true, added: [], removed: [] };
}

module.exports = { sync };
