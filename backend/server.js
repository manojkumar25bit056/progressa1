const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 4000);

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Categories
app.get('/api/categories', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Initiatives
app.get('/api/initiatives', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT i.*, c.name AS category
      FROM initiatives i
      JOIN categories c ON c.id = i.category_id
      ORDER BY i.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/initiatives', async (req, res) => {
  try {
    const { title, description, category_id, manager_name, location, status, priority, progress, volunteers, start_date, deadline } = req.body;
    const [result] = await pool.query(
      `INSERT INTO initiatives (title, description, category_id, manager_name, location, status, priority, progress, volunteers, start_date, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, description, category_id, manager_name, location || null, status || 'not-started', priority || 'medium', progress || 0, volunteers || 0, start_date || null, deadline || null]
    );
    await pool.query(
      'INSERT INTO activity_records (initiative_id, event_type, description) VALUES (?, ?, ?)',
      [result.insertId, 'created', `Created new initiative "${title}" led by ${manager_name}`]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/initiatives/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM initiatives WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tasks
app.get('/api/initiatives/:id/tasks', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM tasks WHERE initiative_id = ? ORDER BY created_at DESC', [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/initiatives/:id/tasks', async (req, res) => {
  try {
    const { title, assignee_name, deadline } = req.body;
    const [result] = await pool.query(
      'INSERT INTO tasks (initiative_id, title, assignee_name, deadline) VALUES (?, ?, ?, ?)',
      [req.params.id, title, assignee_name || null, deadline || null]
    );
    await pool.query(
      'INSERT INTO activity_records (initiative_id, event_type, description) VALUES (?, ?, ?)',
      [req.params.id, 'task', `Created task "${title}" assigned to ${assignee_name || 'Unassigned'}`]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Comments
app.get('/api/initiatives/:id/comments', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM comments WHERE initiative_id = ? ORDER BY created_at ASC', [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/initiatives/:id/comments', async (req, res) => {
  try {
    const { author_name, comment_type, body } = req.body;
    const [result] = await pool.query(
      'INSERT INTO comments (initiative_id, author_name, comment_type, body) VALUES (?, ?, ?, ?)',
      [req.params.id, author_name, comment_type || 'comment', body]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notifications
app.get('/api/notifications', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 30');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Activity Records
app.get('/api/activity', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM activity_records ORDER BY created_at DESC LIMIT 50');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Progressa API listening on http://localhost:${PORT}`);
});
