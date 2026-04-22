import Task from '../models/Task.js';
import { sendCompletionWebhook } from '../utils/webhookService.js';
import { formatTaskListResponse, formatTaskResponse } from '../utils/dateTime.js';
import { cancelTaskReminder, scheduleTaskReminder } from '../utils/reminderScheduler.js';
import { ensureCategoryExists, ensureTagsExist, normalizeName } from '../utils/taxonomyService.js';

 
const getTasks = async (req, res) => {
  try {
    const { category, tags } = req.query;
    
    // Base query: fetch only tasks for this user
    let query = { userId: req.userId };
    
    // Apply filters if provided
    if (category) {
      query.category = normalizeName(category);
    }
    
    if (tags) {
      // Allows comma-separated tags e.g. ?tags=Urgent,Work
      const tagsArray = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      query.tags = { $in: tagsArray };
    }

    const tasks = await Task.find(query);
    res.json(formatTaskListResponse(tasks));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};
 
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    // Ensure the user owns this task
    if (task.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to access this task');
    }

    res.json(formatTaskResponse(task));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

 
const createTask = async (req, res) => {
  try {
    const { title, description, dueDate, status, category, tags } = req.body;
    if(!title || !dueDate || !description){
      res.status(400);
      throw new Error('Please provide all required fields');
    }

    const normalizedCategory = await ensureCategoryExists(req.userId, category || 'General');
    const normalizedTags = await ensureTagsExist(req.userId, tags || []);

    const task = new Task({
      title,
      description,
      dueDate,
      status: status || 'pending',
      category: normalizedCategory || 'General',
      tags: normalizedTags,
      userId: req.userId,
    });

    const createdTask = await task.save();
    scheduleTaskReminder(createdTask);
    res.status(201).json(formatTaskResponse(createdTask));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

 
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

 
    if (task.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to modify this task');
    }

    // Keep track of the original status to detect if it changes to 'completed'
    const wasCompleted = task.status === 'completed';
    const originalDueDateMs = task.dueDate?.getTime();

    // Partial update logic so all the fields are optional
    const { title, description, dueDate, status, category, tags } = req.body;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (status !== undefined) task.status = status;
    if (category !== undefined) {
      task.category = (await ensureCategoryExists(req.userId, category)) || 'General';
    }
    if (tags !== undefined) {
      task.tags = await ensureTagsExist(req.userId, tags);
    }

    const dueDateChanged =
      dueDate !== undefined &&
      new Date(dueDate).getTime() !== originalDueDateMs;

    if (dueDateChanged) {
      task.reminderSent = false;
    }

    if (status === 'pending' && wasCompleted) {
      task.reminderSent = false;
    }

    const updatedTask = await task.save();

    // If status changed to completed just now, send the webhook
    if (status === 'completed' && !wasCompleted) {
      sendCompletionWebhook({
        event: 'task.completed',
        id: updatedTask._id,
        title: updatedTask.title,
        completionDate: new Date(),
        userId: updatedTask.userId,
        message: `Task '${updatedTask.title}' has been successfully completed.`,
        logMessage: `[WEBHOOK] Dispatched task.completed for task "${updatedTask.title}"`,
      });
    }

    if (updatedTask.status === 'completed') {
      cancelTaskReminder(updatedTask._id);
    } else {
      scheduleTaskReminder(updatedTask);
    }

    res.json(formatTaskResponse(updatedTask));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

 
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    
    if (task.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to delete this task');
    }

    await task.deleteOne();
    cancelTaskReminder(task._id);
    res.json({ message: 'Task removed successfully' });
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

export {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
