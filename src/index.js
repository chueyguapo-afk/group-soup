require('dotenv').config();

const express = require('express');
const { getPool } = require('./db/client');
const { getQueue, startWorker } = require('./jobs/syncQueue');
const groupsRouter = require('./api/groups');
const usersRouter = require('./api/users');

const app = express();
app.use(express.json());

const db = getPool();
const queue = getQueue();

startWorker(db);

app.use('/api/groups', groupsRouter(db, queue));
app.use('/api/users', usersRouter(db));

app.get('/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`group-soup listening on port ${PORT}`);
});
