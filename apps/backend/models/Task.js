const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  input_text: {
    type: String,
    required: true
  },
  operation: {
    type: String,
    enum: ['uppercase', 'lowercase', 'reverse string', 'word count'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'success', 'failed'],
    default: 'pending',
    index: true
  },
  result: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  logs: {
    type: [String],
    default: []
  }
}, { timestamps: true });

// Compound index for querying user's latest tasks efficiently
TaskSchema.index({ user_id: 1, createdAt: -1 });

module.exports = mongoose.model('Task', TaskSchema);
