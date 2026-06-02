// TODO: Use GitHub Teams API:
//   GET  /orgs/{org}/teams/{team_slug}/members      — list current members
//   PUT  /orgs/{org}/teams/{team_slug}/memberships/{username} — add member
//   DELETE /orgs/{org}/teams/{team_slug}/memberships/{username} — remove member
// Docs: https://docs.github.com/en/rest/teams/members

async function sync(teamSlug, effectiveUsers, { token, org }) {
  const githubUsernames = effectiveUsers
    .map((u) => u.external_ids?.github_username)
    .filter(Boolean);

  console.log(`[github] Would sync team ${org}/${teamSlug} with ${githubUsernames.length} members:`, githubUsernames);

  return { success: true, added: [], removed: [] };
}

module.exports = { sync };
