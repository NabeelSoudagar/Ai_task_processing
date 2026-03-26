const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const auth = require('../middleware/auth');
const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
});

// Create a new task
router.post('/', auth, async (req, res) => {
  try {
    const { title, input_text, operation } = req.body;
    const validOperations = ['uppercase', 'lowercase', 'reverse string', 'word count'];
    
    if (!validOperations.includes(operation)) {
      return res.status(400).json({ error: 'Invalid operation' });
    }

    const task = new Task({
      user_id: req.user._id,
      title,
      input_text,
      operation,
      status: 'pending'
    });

    await task.save();

    // Push job to Redis queue
    const jobData = JSON.stringify({
      task_id: task._id.toString(),
      input_text: task.input_text,
      operation: task.operation
    });

    await redis.lpush('ai_tasks_queue', jobData);

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all tasks for the logged in user
router.get('/', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ user_id: req.user._id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a specific task
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
