# REST API overview

Base URL in development: `http://127.0.0.1:8787`

The React frontend calls the API through Vite's `/api` proxy. Authenticated routes use the HttpOnly `taskflow_session` cookie.

## Authentication
- `POST /api/auth/signup`
- `POST /api/auth/signin`
- `POST /api/auth/signout`
- `GET /api/auth/me`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `PATCH /api/auth/password`
- `DELETE /api/auth/account`

## Profile and preferences
- `PATCH /api/me/profile`
- `PATCH /api/me/preferences`
- `POST /api/me/onboarding`
- `GET /api/me/export`

## Tasks and projects
- `GET|POST /api/tasks`
- `GET|PATCH|DELETE /api/tasks/{id}`
- `POST /api/tasks/{id}/complete`
- `POST /api/tasks/{id}/archive`
- `POST /api/tasks/{id}/unarchive`
- `POST /api/tasks/{id}/restore`
- `POST /api/tasks/{id}/duplicate`
- `DELETE /api/tasks/{id}/permanent`
- `GET|POST /api/projects`
- `GET|PATCH|DELETE /api/projects/{id}`

Task filters include `status`, `priority`, `projectId`, `categoryId`, `sprintId`, `from`, `to`, `q`, `tagId`, `view=today|upcoming|open`, `scope=archived|trash`, `includeArchived`, and `limit`.

## Sprint planner
- `GET|POST /api/sprints`
- `GET|DELETE /api/sprints/{id}`
- `GET /api/sprint-templates`
- `POST /api/sprints/from-template`

A task can be assigned a `sprintId` on create or update. The API checks sprint date bounds and enforces the system WIP limit on status changes to `in_progress`.

## Taxonomy, focus, analytics and notifications
- `GET /api/taxonomy`
- `POST /api/taxonomy/categories`
- `PATCH|DELETE /api/taxonomy/categories/{id}`
- `GET|POST /api/taxonomy/tags`
- `DELETE /api/taxonomy/tags/{id}`
- `GET|POST /api/focus`
- `GET /api/analytics?days=7|30|90`
- `GET /api/notifications`
- `PATCH /api/notifications/{id}/read`
- `POST /api/notifications/read-all`
- `DELETE /api/notifications/{id}`
- `GET /api/search?q=...`

## Administration
Every `/api/admin/**` endpoint requires the ADMIN role:
- `GET /api/admin/overview`
- `GET|PATCH /api/admin/config`
- `GET|POST /api/admin/users`
- `PATCH /api/admin/users/{id}/status`
- `POST /api/admin/users/{id}/reset-password`
- `GET|POST /api/admin/templates`
- `DELETE /api/admin/templates/{id}`

The default maximum WIP limit is stored as `system_config.max_wip_limit` and defaults to 3.
