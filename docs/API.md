# API Reference — CampusSMS v2.0

Base URL: `http://localhost:5000` (or your deployed Render URL).

## Health
- `GET /api/health` — Returns service status, API version, uptime, Node version, and MongoDB connection state (`connected` | `disconnected`).

## Authentication (`/api/auth`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create user account (`name`, `email`, `password`, `role`, `department`) |
| `POST` | `/api/auth/login` | Authenticate user and receive HMAC-SHA256 bearer token |
| `GET` | `/api/auth/me` | Return current signed-in user (requires `Authorization: Bearer <token>`) |
| `GET` | `/api/auth/users` | List user accounts (admin role required) |

## Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` — KPIs, 6-month enrollment trend, course breakdown, attendance breakdown, grade distribution, pinned announcements, and recent audit logs.

## Students (`/api/students`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/students` | Paginated list (`?page=&limit=&search=&course=&section=&status=&minAge=&maxAge=&sortBy=&order=`) |
| `GET` | `/api/students/:id` | Get single student |
| `GET` | `/api/students/:id/profile` | Aggregated profile: student + attendance summary + weighted GPA + fee balance |
| `POST` | `/api/students` | Create student |
| `PUT` | `/api/students/:id` | Update student using `$set` |
| `DELETE` | `/api/students/:id` | Delete student and cascade linked records |
| `GET` | `/api/students/export/csv` | Download RFC-4180 CSV export |
| `POST` | `/api/students/import/csv` | Bulk import students from `{ csvText }` |

## Courses (`/api/courses`)
- `GET /api/courses` — Filter by `department`, `semester`, `status`, `search`
- `GET /api/courses/:id` — Single course with populated faculty
- `POST /api/courses` — Create course
- `PUT /api/courses/:id` — Update course
- `DELETE /api/courses/:id` — Delete course

## Faculty (`/api/faculty`)
- `GET /api/faculty` — Filter by `department`, `designation`, `status`, `search`
- `GET /api/faculty/:id` — Faculty details and assigned courses
- `POST /api/faculty` — Add faculty member
- `PUT /api/faculty/:id` — Update faculty profile
- `DELETE /api/faculty/:id` — Remove faculty member (unassigns courses)

## Attendance (`/api/attendance`)
- `GET /api/attendance` — Filter by `studentId`, `courseId`, `status`, `date`, `from`, `to`
- `GET /api/attendance/summary` — Per-student attendance rate and low-attendance alerts (`<75%`)
- `POST /api/attendance` — Mark or update one attendance record
- `POST /api/attendance/bulk` — Save attendance sheet for an entire class date
- `DELETE /api/attendance/:id` — Delete record
- `GET /api/attendance/export/csv` — Download CSV report

## Grades (`/api/grades`)
- `GET /api/grades` — List grades with distribution and weighted average
- `GET /api/grades/transcript/:studentId` — Student transcript and academic standing
- `POST /api/grades` — Record grade (auto-calculates percentage, letter grade, points)
- `PUT /api/grades/:id` — Update score and recalculate grade
- `DELETE /api/grades/:id` — Delete grade
- `GET /api/grades/export/csv` — Download CSV report

## Fees (`/api/fees`)
- `GET /api/fees` — Invoices with billed/collected/pending/overdue summary
- `POST /api/fees` — Create invoice (supports optional `initialPayment`)
- `POST /api/fees/:id/payments` — Record partial or full payment
- `DELETE /api/fees/:id` — Delete invoice
- `GET /api/fees/export/csv` — Download CSV report

## Announcements (`/api/announcements`)
- `GET /api/announcements` — Filter by `category`, `priority`, `search`
- `POST /api/announcements` — Publish announcement
- `PUT /api/announcements/:id` — Update announcement
- `PATCH /api/announcements/:id/pin` — Toggle pinned status
- `DELETE /api/announcements/:id` — Delete announcement

## Audit Logs (`/api/audit-logs`)
- `GET /api/audit-logs` — Paginated activity log filtered by `entity`, `action`, `search`
