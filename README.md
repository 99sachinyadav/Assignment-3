# Backend Developer Internship Assignment

## Project Title

Task Management Backend API

## Project Overview

This project is my backend internship assignment submission. I built a task management API using **Node.js** and **Express**, with **PostgreSQL** for user authentication data and **MongoDB** for task-related data.

## Demo Video

<a href="https://youtu.be/lLxPsjINKiI" target="_blank">
  <img src="https://img.youtube.com/vi/lLxPsjINKiI/maxresdefault.jpg" alt="Backend Assignment Demo Video" width="640" />
</a>

The application supports:

- user registration and login
- JWT-protected routes
- task CRUD operations
- dynamic task categories
- free-form task tags
- task filtering by category and tags
- simulated real-time task reminders
- webhook integration for task completion
- retry logic for failed webhook delivery

## Assignment Features Implemented

### 1. User Authentication

- register user
- login user
- protect routes with JWT
- hash passwords using `bcrypt`

### 2. Task Management

- create task
- get all tasks for logged-in user
- get single task
- update task
- delete task

### 3. Task Categorization and Tags

- dynamic category creation per user
- free-form reusable tags per user
- category CRUD endpoints
- tag CRUD endpoints
- filter tasks by category
- filter tasks by tags
- filter tasks by category and tags together

### 4. Real-time Task Reminders (Simulated)

- when a user creates or updates a task with `dueDate`, the system schedules a reminder
- reminders are processed using a simple in-memory queue built with `setTimeout()`
- reminders trigger 1 hour before due time
- if the task is already inside the next 1 hour, the reminder fires immediately
- the reminder is logged to the console as a simulated notification
- the same reminder can also be sent to a dummy webhook endpoint like `webhook.site`
- if a task gets a new `dueDate`, the reminder is rescheduled
- if a task is completed or deleted before reminder time, the reminder is cancelled
- pending reminders are rebuilt on server restart

### 5. External Service Integration (Simulated Webhook)

- when a task status changes to `completed`, the backend sends a POST request to the configured webhook URL
- payload includes task id, title, completion date, and user id
- webhook delivery retries up to 3 times with exponential backoff

## Tech Stack

- Node.js
- Express
- PostgreSQL
- MongoDB
- Mongoose
- JWT
- bcrypt
- Joi
- nodemon

## Why I Used Two Databases

I used **PostgreSQL** for users because authentication data is structured and relational. I used **MongoDB** for tasks because task data is more flexible and easier to extend with fields such as category, tags, reminder flags, and timestamps.

This approach made the project more practical and also demonstrated handling two different database systems inside one backend application.

## Folder Structure

```text
backend/
  config/
    mongo.js
    postgres.js
  controller/
    authController.js
    taskController.js
    taxonomyController.js
  middleware/
    authMiddleware.js
    errorMiddleware.js
  models/
    User.js
    Task.js
    Category.js
    Tag.js
  routes/
    authRoutes.js
    taskRoutes.js
    categoryRoutes.js
    tagRoutes.js
  utils/
    dateTime.js
    reminderScheduler.js
    taxonomyService.js
    webhookService.js
  validator/
    userValidator.js
    taskValidator.js
    taxonomyValidator.js
  database.sql
  index.js
  package.json
```

## Database Design

### PostgreSQL

Used for storing users.

Run the SQL from [backend/database.sql](/c:/Users/LENOVO/Desktop/assignment2/backend/database.sql:1):

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### MongoDB

Used for storing:

- tasks
- categories
- tags

### How Categories and Tags Are Linked to Tasks

Categories and tags are linked to tasks by **name + userId**.

Example:

- Category
  ```json
  {
    "name": "Work",
    "userId": 5
  }
  ```
- Tag
  ```json
  {
    "name": "High Priority",
    "userId": 5
  }
  ```
- Task
  ```json
  {
    "title": "Fix login issue",
    "category": "Work",
    "tags": ["High Priority"],
    "userId": 5
  }
  ```

I intentionally kept this structure simple so task documents remain easy to query and category/tag rename or delete operations can update related tasks cleanly.

## Design Decisions

### Dynamic Categories

I chose **dynamic categories** instead of a hardcoded category list because different users may organize work differently. This makes the application more realistic while still keeping category data structured in its own collection.

### Free-form Tags

Tags are free-form text as requested, but I also added tag management endpoints so users can maintain and reuse their tag list.

### Human-readable Date Formatting

All displayed dates are formatted in a standard readable format like:

```text
Apr 22, 2026, 03:30:00 PM UTC
```

This is used in task responses, profile responses, reminder logs, and webhook payloads. The API still accepts `dueDate` as ISO input.

## Environment Variables

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
POSTGRES_URI=your_postgres_connection_string
MONGO_URI=your_mongo_connection_string
JWT_SECRET=your_jwt_secret
WEBHOOK_URL=https://webhook.site/your-unique-id
```

## How to Run the Project on a New Machine

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd assignment2
```

### 2. Install dependencies

```bash
cd backend
npm install
```

### 3. Configure PostgreSQL

Create the `users` table using the SQL shown above.

### 4. Configure MongoDB

Use either a local MongoDB instance or a cloud MongoDB URI.

### 5. Add `.env`

Add all required environment variables.

### 6. Start the server

```bash
npm run server
```

Expected logs:

```text
MongoDB Connected
Server started on port 5000
Reminder scheduler started...
```

## API Documentation

All protected routes require:

```text
Authorization: Bearer <your_jwt_token>
```

### Authentication Endpoints

#### Register User

- `POST /api/auth/register`

Request body:

```json
{
  "name": "Jane Doe",
  "email": "test@example.com",
  "password": "password123"
}
```

#### Login User

- `POST /api/auth/login`

Request body:

```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

#### Get Profile

- `GET /api/auth/profile`

### Task Endpoints

#### Create Task

- `POST /api/tasks/createTask`

Request body:

```json
{
  "title": "Fix dashboard issue",
  "description": "Resolve reports page bug",
  "dueDate": "2026-04-22T15:30:00.000Z",
  "status": "pending",
  "category": "Work",
  "tags": ["Bug Fix", "Client A"]
}
```

#### Get All Tasks

- `GET /api/tasks/getTasks`

#### Get Single Task

- `GET /api/tasks/getTasks/:id`

#### Update Task

- `PUT /api/tasks/updateTask/:id`

Example request body:

```json
{
  "status": "completed"
}
```

or

```json
{
  "category": "Personal",
  "tags": ["Follow Up", "Client B"]
}
```

#### Delete Task

- `DELETE /api/tasks/deleteTask/:id`

#### Filter Tasks

- `GET /api/tasks/getTasks?category=Work`
- `GET /api/tasks/getTasks?tags=High Priority,Bug Fix`
- `GET /api/tasks/getTasks?category=Work&tags=Client A,Urgent`

### Category Endpoints

#### Create Category

- `POST /api/categories/createCategory`

```json
{
  "name": "Work"
}
```

#### Get Categories

- `GET /api/categories/getCategories`

#### Update Category

- `PUT /api/categories/updateCategory/:id`

```json
{
  "name": "Professional"
}
```

#### Delete Category

- `DELETE /api/categories/deleteCategory/:id`

### Tag Endpoints

#### Create Tag

- `POST /api/tags/createTag`

```json
{
  "name": "High Priority"
}
```

#### Get Tags

- `GET /api/tags/getTags`

#### Update Tag

- `PUT /api/tags/updateTag/:id`

```json
{
  "name": "Critical"
}
```

#### Delete Tag

- `DELETE /api/tags/deleteTag/:id`

## Real-time Task Reminders (Simulated)

This assignment feature is fully implemented in the backend.

### How the reminder system works

- when a task is created or updated with `dueDate`, a reminder is scheduled
- I implemented reminder scheduling using a lightweight in-memory queue with `setTimeout()`
- reminder trigger time is:

```text
dueDate - 1 hour
```

- if the task is already inside the 1-hour reminder window, the reminder fires immediately
- the reminder is logged to the console as a simulated notification
- the same reminder can optionally be sent to a webhook endpoint such as `webhook.site`

### How updates and completion are handled

- if `dueDate` changes, the old reminder is cancelled and a new one is scheduled
- if the task is marked completed before reminder time, the reminder is cancelled
- if the task is deleted before reminder time, the reminder is cancelled
- if the server restarts, pending unsent reminders are rebuilt from MongoDB

### How to test the reminder feature

Use the following step-by-step process to test only the reminder functionality from this assignment.

#### Step 1. Configure webhook.site

Open `https://webhook.site`, copy your unique URL, and place it in `backend/.env`:

```env
WEBHOOK_URL=https://webhook.site/your-unique-id
```

#### Step 2. Start the backend

```bash
cd backend
npm run server
```

Check that the terminal shows:

```text
Reminder scheduler started...
```

#### Step 3. Create a task with dueDate less than 1 hour away

Create a task with `dueDate` less than 1 hour from current time.

Example request:

```http
POST /api/tasks/createTask
```

```json
{
  "title": "Immediate Reminder Test",
  "description": "This task should trigger reminder immediately",
  "dueDate": "2026-04-22T15:30:00.000Z",
  "status": "pending",
  "category": "Testing",
  "tags": ["Reminder"]
}
```

Use a real value around current time + 20 minutes.

Expected result:

- task is created successfully
- reminder fires immediately
- console logs `[NOTIFICATION]`
- webhook.site receives `task.reminder` if `WEBHOOK_URL` is configured

#### Step 4. Create a task with dueDate more than 1 hour away

Create another task with `dueDate` more than 1 hour in the future.

Expected result:

- task is created
- reminder is scheduled in memory
- no immediate reminder is sent

#### Step 5. Update the dueDate of the scheduled task

Update that future task with a new `dueDate`.

Expected result:

- old reminder is cancelled
- new reminder is scheduled

#### Step 6. Mark the scheduled task as completed before reminder time

Mark that future task as completed before reminder time.

Expected result:

- reminder is cancelled
- reminder does not fire later

#### Step 7. Delete a task before reminder time

Delete a future task that still has a scheduled reminder.

Expected result:

- scheduled reminder is cancelled
- no reminder should be sent later

#### Step 8. Test restart recovery

1. Create a task with future `dueDate`
2. Stop the backend
3. Start it again

Expected result:

- reminder scheduler starts again
- pending unsent reminders are rebuilt from MongoDB

#### Step 9. What to verify in console and webhook.site

While testing this feature, verify the following:

- the console shows `Reminder scheduler started...` on boot
- the console shows `[REMINDER] Scheduled ...` for future reminders
- the console shows `[NOTIFICATION] ...` when a reminder fires
- webhook.site receives a `task.reminder` payload when `WEBHOOK_URL` is configured
- completed or deleted tasks do not send reminder notifications later

## Webhook Integration

When a task changes from `pending` to `completed`, the system sends a POST request to the configured webhook URL.

### Webhook payload includes

- task id
- title
- completion date
- user id
- event
- logMessage
- dispatchedAt

### Retry logic

If webhook delivery fails, the backend retries 3 times with exponential backoff:

1. after 1 second
2. after 2 seconds
3. after 4 seconds

## How to Test the Full Application

This section is for evaluating the full assignment end to end. Route definitions are already documented above, so this section focuses only on the test flow and expected results.

### 1. Authentication

1. Register a user
2. Login
3. Save the JWT token
4. Use the token in all protected routes

Expected result:

- registration works
- login returns token
- protected routes are accessible with Bearer token

### 2. Category CRUD

Test:

1. create category `Work`
2. create category `Personal`
3. list categories
4. rename `Work` to `Professional`
5. delete `Personal`

Expected result:

- categories are created, listed, updated, and deleted correctly

### 3. Tag CRUD

Test:

1. create tag `High Priority`
2. create tag `Client A`
3. list tags
4. rename `Client A` to `Client Alpha`
5. delete a tag

Expected result:

- tags are created, listed, updated, and deleted correctly

### 4. Task create and update

Create a task with category and tags, then update it.

Expected result:

- category and tags are saved
- returned dates are readable
- updates persist correctly

### 5. Automatic category and tag creation

Create a task using a new category and new tags that do not already exist.

Expected result:

- category is auto-created
- tags are auto-created

### 6. Task filtering

Filter tasks by:

- category only
- tags only
- category and tags together

Expected result:

- filtering returns the expected task list

### 7. Category and tag sync behavior

Rename and delete categories/tags that are already attached to tasks.

Expected result:

- related tasks update correctly
- deleted categories move tasks to `General`
- deleted tags are removed from related task documents

### 8. Reminder testing

Use the reminder test guide above.

Expected result:

- reminder scheduling, rescheduling, cancellation, and restart recovery all work

### 9. Completed-task webhook

Mark a task as completed.

Expected result:

- webhook.site receives `task.completed`
- payload includes task id, title, completion date, and user id

### 10. Retry logic

Use an invalid webhook URL and then complete a task.

Expected result:

- console shows retry attempts
- retries follow exponential backoff

 

 
## Conclusion

This assignment now covers the complete backend flow for a task management system:

- authentication
- protected task CRUD
- dynamic categories
- free-form tags
- task filtering
- simulated reminders
- webhook integration
- retry logic

The project can be cloned, configured, run, and tested on a new machine using the instructions above.
