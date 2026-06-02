const { Router } = require('express');
const groupModel = require('../models/group');
const { getEffectiveMembers } = require('../sync/resolver');
const { syncGroupAndAncestors } = require('../sync/engine');

module.exports = function groupsRouter(db, queue) {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      const groups = await groupModel.listGroups(db);
      res.json(groups);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const group = await groupModel.createGroup(req.body, db);
      res.status(201).json(group);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const group = await groupModel.getGroup(req.params.id, db);
      if (!group) return res.status(404).json({ error: 'Not found' });
      res.json(group);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const group = await groupModel.updateGroup(req.params.id, req.body, db);
      if (!group) return res.status(404).json({ error: 'Not found' });
      res.json(group);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      await groupModel.deleteGroup(req.params.id, db);
      res.status(204).end();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/members', async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: 'userId required' });
      await groupModel.addMember(req.params.id, userId, db);
      await syncGroupAndAncestors(req.params.id, db, queue);
      res.status(204).end();
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/:id/members/:userId', async (req, res) => {
    try {
      await groupModel.removeMember(req.params.id, req.params.userId, db);
      await syncGroupAndAncestors(req.params.id, db, queue);
      res.status(204).end();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/children', async (req, res) => {
    try {
      const { childGroupId } = req.body;
      if (!childGroupId) return res.status(400).json({ error: 'childGroupId required' });
      await groupModel.addChildGroup(req.params.id, childGroupId, db);
      await syncGroupAndAncestors(req.params.id, db, queue);
      res.status(204).end();
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/:id/children/:childGroupId', async (req, res) => {
    try {
      await groupModel.removeChildGroup(req.params.id, req.params.childGroupId, db);
      await syncGroupAndAncestors(req.params.id, db, queue);
      res.status(204).end();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id/members/effective', async (req, res) => {
    try {
      const memberIds = await getEffectiveMembers(req.params.id, db);
      if (!memberIds.size) return res.json([]);
      const result = await db.query(
        'SELECT * FROM users WHERE id = ANY($1::uuid[])',
        [Array.from(memberIds)]
      );
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/sync', async (req, res) => {
    try {
      await syncGroupAndAncestors(req.params.id, db, queue);
      res.json({ queued: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
