const { Router } = require('express');
const userModel = require('../models/user');

module.exports = function usersRouter(db) {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      const users = await userModel.listUsers(db);
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const user = await userModel.createUser(req.body, db);
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const user = await userModel.getUser(req.params.id, db);
      if (!user) return res.status(404).json({ error: 'Not found' });
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const user = await userModel.updateUser(req.params.id, req.body, db);
      if (!user) return res.status(404).json({ error: 'Not found' });
      res.json(user);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      await userModel.deleteUser(req.params.id, db);
      res.status(204).end();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
