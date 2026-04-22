import dotenv from 'dotenv';
import { formatDateTime, formatWebhookPayloadDates } from './dateTime.js';
dotenv.config();

const postWebhook = async (payload, retries = 3, delay = 1000) => {
  const webhookUrl = process.env.WEBHOOK_URL;
  if (!webhookUrl) {
    console.log('No WEBHOOK_URL defined. Skipping external analytics call.');
    return;
  }

  try {
    const eventName = payload.event || 'task.unknown';
    const dispatchedAt = new Date();
    const normalizedPayload = formatWebhookPayloadDates({
      ...payload,
      event: eventName,
      dispatchedAt,
      logMessage:
        payload.logMessage ||
        `[WEBHOOK] Dispatched ${eventName} for task "${payload.title || payload.taskTitle || 'unknown'}" at ${formatDateTime(
          dispatchedAt
        )}`,
    });

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(normalizedPayload),
    });

    if (!response.ok) {
      throw new Error(`Webhook responded with status: ${response.status}`);
    }

    console.log(normalizedPayload.logMessage);
    console.log('Webhook dispatched successfully to', webhookUrl);
  } catch (error) {
    if (retries > 0) {
      console.warn(`Webhook failed: ${error.message}. Retrying in ${delay / 1000}s... (${retries} retries left)`);
      setTimeout(() => postWebhook(payload, retries - 1, delay * 2), delay);
    } else {
      console.error('Webhook delivery failed after maximum retries.', error.message);
    }
  }
};

/**
 * Sends a webhook notification with exponential backoff for retries.
 * @param {Object} payload The data to be sent.
 * @param {number} retries Number of retries left.
 * @param {number} delay Delay before the next retry (in milliseconds).
 */
export const sendCompletionWebhook = async (payload, retries = 3, delay = 1000) => {
  await postWebhook(payload, retries, delay);
};

export const sendReminderWebhook = async (payload, retries = 3, delay = 1000) => {
  await postWebhook(payload, retries, delay);
};
