const STANDARD_TIME_ZONE = 'UTC';

const formatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
  timeZone: STANDARD_TIME_ZONE,
});

export const formatDateTime = (value) => {
  if (!value) {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${formatter.format(date)} ${STANDARD_TIME_ZONE}`;
};

export const formatTaskResponse = (task) => {
  if (!task) {
    return task;
  }

  const taskObject = typeof task.toObject === 'function' ? task.toObject() : { ...task };

  return {
    ...taskObject,
    dueDate: formatDateTime(taskObject.dueDate),
    createdAt: formatDateTime(taskObject.createdAt),
    updatedAt: formatDateTime(taskObject.updatedAt),
  };
};

export const formatTaskListResponse = (tasks) => tasks.map((task) => formatTaskResponse(task));

export const formatWebhookPayloadDates = (payload) => {
  if (!payload) {
    return payload;
  }

  return {
    ...payload,
    dueDate: formatDateTime(payload.dueDate),
    completionDate: formatDateTime(payload.completionDate),
    reminderTime: formatDateTime(payload.reminderTime),
    dispatchedAt: formatDateTime(payload.dispatchedAt),
    createdAt: formatDateTime(payload.createdAt),
    updatedAt: formatDateTime(payload.updatedAt),
  };
};
