# Evently — Event Ticket Booking System

[![Continuous Integration](https://github.com/Darshan000234/Event_Ticket_Booking_System/actions/workflows/ci.yml/badge.svg)](https://github.com/Darshan000234/Event_Ticket_Booking_System/actions/workflows/ci.yml)

Evently is a full-stack event ticket booking application built for the Incubyte Software Craftsperson Apprenticeship assessment. Users can discover upcoming events, book tickets and manage their bookings. Administrators can create and manage events and add available seats.

The application focuses on clear separation of responsibilities, reliable booking operations, database consistency and meaningful automated tests.

**Deployed frontend:** [Evently](https://evently-delta-flame.vercel.app) · **CI:** [GitHub Actions](https://github.com/Darshan000234/Event_Ticket_Booking_System/actions/workflows/ci.yml)

## Features

| Users | Administrators |
| --- | --- |
| Register and sign in securely | Create, update and delete events |
| Browse upcoming events | Add available seats |
| Search by name, venue, category, date and price | Access the admin dashboard |
| Book tickets based on availability | Use the same booking features as regular users |
| View personal bookings and cancel eligible bookings | |

The responsive React interface includes protected routes, form validation, loading and empty states, error messages and booking confirmation dialogs. Booking is disabled for sold-out or started events. The backend independently enforces authentication, authorization and booking rules.

## Technology Stack and Architecture

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, HTML5, CSS3, React Router, Axios |
| Backend | Node.js, Express.js |
| Database | PostgreSQL, Prisma ORM |
| Authentication | JWT, bcrypt, role-based authorization |
| Testing | Vitest, Supertest, React Testing Library, jsdom |
| Automation | GitHub Actions |

```mermaid
flowchart LR
    UI[React SPA] -->|REST API / JWT| API[Express routes and middleware]
    API --> C[Controllers]
    C --> S[Services]
    S --> P[Prisma ORM]
    P --> DB[(PostgreSQL)]
```

Routes and middleware handle routing, authentication and authorization. Controllers handle HTTP requests and responses, while services contain validation and business logic. The frontend separates API calls, reusable components, hooks, authentication and page-level workflows.

### Project structure

```text
Event_Ticket_Booking_System/
├── backend/
│   ├── prisma/          # Schema, migrations and local demo seed
│   ├── src/             # Routes, middleware, controllers and services
│   ├── tests/           # Integration tests
│   └── reports/         # Backend test results
├── frontend/
│   ├── src/             # Pages, components, hooks, API clients and tests
│   └── reports/         # Frontend test results
├── docs/screenshots/    # Application screenshots
├── prompts/             # AI conversation records and shared links
├── .github/workflows/   # Continuous integration
└── README.md
```

## Database Design and Engineering Decisions

The PostgreSQL schema contains three main entities:

```mermaid
erDiagram
    User ||--o{ Booking : makes
    Event ||--o{ Booking : receives
```

- **User:** unique email, hashed password and `USER` or `ADMIN` role.
- **Event:** unique event code, name, venue, category, start time, ticket price and available seats.
- **Booking:** user and event references, ticket quantity, total price at booking time, booking timestamp and `CONFIRMED` or `CANCELLED` status.

The full schema and database migrations are available in [`backend/prisma/`](backend/prisma/).

### Key engineering decisions

- **Preventing overselling:** booking uses a conditional atomic database update that decrements seats only when sufficient availability remains and the event has not started. The seat update and booking creation run in the same transaction, so a failed booking does not consume seats.
- **Safe cancellation:** cancellation conditionally transitions an owned, confirmed booking to `CANCELLED` and restores seats in one transaction. Concurrent or repeated cancellation requests cannot restore the same seats twice. Bookings for events that have already started cannot be cancelled.
- **Concurrent event management:** adding seats uses an atomic increment with a capacity guard. Editing event details cannot directly overwrite seat availability. The booking and cancellation services also recheck event start time after the database update may have waited for a lock.
- **Exact monetary values:** ticket prices are stored as integer paise, and booking totals are calculated using `BigInt` and stored in a `Decimal(20, 0)` column. Existing bookings retain their original total when an event's price changes.
- **Data integrity:** database constraints enforce non-negative prices and seats and positive booking quantities. Unique constraints prevent duplicate emails and event codes; foreign keys prevent deletion of events with existing bookings. Indexes support event discovery and booking retrieval.
- **Access control:** passwords are hashed with bcrypt, JWTs authenticate protected routes, admin middleware restricts event management, and booking services enforce ownership. The frontend provides route guards and validation without replacing server-side checks.

## Getting Started

### Prerequisites

- Node.js 24 and npm (the same Node.js major version used by CI)
- PostgreSQL 16 or a compatible PostgreSQL installation
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Darshan000234/Event_Ticket_Booking_System.git
cd Event_Ticket_Booking_System
```

### 2. Create the local databases

Ensure PostgreSQL is running. In `psql` or the pgAdmin Query Tool, run the following statements separately, outside a transaction, using an account with permission to create databases:

```sql
CREATE DATABASE event_dev;
CREATE DATABASE event_test;
```

Use `event_dev` for the running application and `event_test` exclusively for automated integration tests. If the databases already exist, reuse them only if they are dedicated to this project.

### 3. Configure and start the backend

From the repository root:

```bash
cd backend
npm ci
```

Create `backend/.env` using [`backend/.env.example`](backend/.env.example) as a template:

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_LOCAL_PASSWORD@localhost:5432/event_dev
JWT_SECRET=replace-with-a-long-random-local-secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

Replace the example database credentials and JWT secret with your local values. URL-encode special characters in the database password if necessary. Never commit the populated environment files.

Generate the Prisma client, apply the committed migrations and populate the development database:

```bash
npm run db:generate
npx prisma migrate deploy --config prisma.config.ts
npm run db:seed
npm run dev
```

The backend API runs at `http://localhost:5000/api`.

The seed script creates demo users and sample events, including an upcoming sold-out event and a past event. It is intentionally restricted to the local `event_dev` database.

### 4. Configure and start the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm ci
```

Create `frontend/.env` using [`frontend/.env.example`](frontend/.env.example):

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Keep both development servers running. If the frontend uses a different port, update the backend's `CLIENT_URL` accordingly.

### Local demo accounts

The following accounts are created by the local seed script:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Password123` |
| User | `user@example.com` | `Password123` |

These credentials are for the local development database only. They are not production secrets or a guarantee of access to the deployed demo. You can also register a new regular user through the application.

## API Reference

Base URL: `http://localhost:5000/api`

Protected requests require `Authorization: Bearer <token>`. Registration and login are public; other endpoints require authentication.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Authenticate and obtain a JWT |
| POST | `/events` | Admin | Create an event |
| GET | `/events` | Authenticated | List upcoming events |
| GET | `/events/search` | Authenticated | Search and filter upcoming events |
| PUT | `/events/:id` | Admin | Update event details |
| DELETE | `/events/:id` | Admin | Delete an event without bookings |
| POST | `/events/:id/book` | Authenticated | Book tickets |
| POST | `/events/:id/add-seats` | Admin | Increase seat availability |
| GET | `/bookings/me` | Authenticated | Retrieve personal bookings |
| POST | `/bookings/:id/cancel` | Booking owner | Cancel an eligible booking |

Search supports the optional query parameters `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice` and `maxPrice`. Dates use UTC ISO 8601 timestamps, and API prices are expressed in paise (for example, `49900` represents ₹499).

The booking endpoint accepts `{ "tickets": 2 }`; the add-seats endpoint accepts `{ "seats": 50 }`. Event creation accepts `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice` and `seatsAvailable`. Event updates use the same metadata fields except `seatsAvailable`, which must be managed through the dedicated seat operations.

## Testing and TDD

The backend uses integration tests with Supertest, Vitest and a real PostgreSQL test database. Frontend tests use Vitest, React Testing Library and mocked API responses to verify user-visible behavior.

### Run backend tests

Create `backend/.env.test` with the following configuration, replacing the local database password:

```dotenv
NODE_ENV=test
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_LOCAL_PASSWORD@localhost:5432/event_test
JWT_SECRET=local-test-secret-not-for-production
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

The test environment explicitly requires the local `event_test` database on `localhost` or `127.0.0.1` to prevent tests from running against development or deployed databases.

From `backend/`, after installing dependencies and generating the Prisma client:

```bash
npm run db:migrate:test
npm test
npm run test:coverage
```

### Run frontend tests

From `frontend/`, after installing dependencies:

```bash
npm test
npm run test:coverage
npm run lint
npm run build
```

Both coverage commands produce an HTML report at `coverage/index.html` inside the respective application directory.

### Test results

The committed JUnit reports generated on 13 December 2026 record the following results:

| Suite | Tests | Passed | Failed | Report |
| --- | ---: | ---: | ---: | --- |
| Backend | 147 | 147 | 0 | [JUnit XML](backend/reports/test-results.xml) |
| Frontend | 79 | 79 | 0 | [JUnit XML](frontend/reports/test-results.xml) |
| **Total** | **226** | **226** | **0** | |

To regenerate either JUnit report, run the following command from its application directory (with the test environment configured for the backend):

```bash
npm test -- --reporter=default --reporter=junit --outputFile=reports/test-results.xml
```

### Test-driven development approach

I used the Red–Green–Refactor approach for key backend behaviors: defining the expected behavior in tests, implementing the behavior, and refining the code while keeping tests passing. The commit history contains separate test-first and implementation commits for features such as registration, booking, cancellation and seat addition, as well as subsequent regression tests.

The tests cover valid requests, input validation, authentication, authorization, search filters, booking restrictions, cancellation ownership, transaction rollback and concurrent seat operations. Frontend tests cover session restoration, route protection, authentication forms, event filtering, booking and cancellation flows, and admin operations.

Concurrency tests exercise simultaneous bookings, repeated cancellation, seat additions and mixed operations on the same event, verifying the resulting database state rather than relying only on HTTP status codes.

## Application Screenshots

| Registration | Login |
| --- | --- |
| ![Registration form](docs/screenshots/registration.png) | ![Login form](docs/screenshots/login.png) |

| Upcoming events | Event search and filters |
| --- | --- |
| ![Upcoming events dashboard](docs/screenshots/upcoming-events.png) | ![Event search](docs/screenshots/event-search.png) |

| Ticket booking | My bookings |
| --- | --- |
| ![Ticket booking modal](docs/screenshots/booking-modal.png) | ![My bookings page](docs/screenshots/my-bookings.png) |

| Admin dashboard | Create event |
| --- | --- |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin create event form](docs/screenshots/admin-create-event.png) |

<details>
<summary>Additional screenshots — booking confirmation, cancellation, admin workflows and mobile layout</summary>

- [Booking confirmation](docs/screenshots/booking-confirmation.png)
- [Cancel booking dialog](docs/screenshots/cancel-booking-modal.png)
- [Admin edit event](docs/screenshots/admin-edit-event.png)
- [Admin add seats](docs/screenshots/admin-add-seats.png)
- [Admin delete event](docs/screenshots/admin-delete-event.png)
- [Event deletion confirmation](docs/screenshots/admin-delete-event-success.png)
- [Admin personal bookings](docs/screenshots/admin-my-bookings.png)
- [Mobile admin dashboard](docs/screenshots/mobile-admin-dashboard.png)

</details>

## Continuous Integration and Deployment

The [GitHub Actions workflow](.github/workflows/ci.yml) runs on pushes and pull requests targeting `main` and can also be triggered manually.

- The backend job installs dependencies, starts PostgreSQL 16, configures the isolated test database, generates the Prisma client, applies migrations and runs tests with coverage.
- The frontend job installs dependencies, runs tests with coverage, checks ESLint and builds the application.

The deployed frontend uses Vercel, with an [SPA rewrite configuration](frontend/vercel.json) to support direct navigation to React Router routes. Deployment and CI verification are separate; the workflow itself does not publish the application.

## My AI Usage

### Which AI tool I used

I used ChatGPT throughout the development of this assessment.

### How I used it

I used ChatGPT to help understand the requirements, plan the project structure, identify test cases, review code and debug issues. I also used it to draft implementation prompts in one conversation, which I reviewed and refined before using them in another conversation. This helped me keep the instructions aligned with the assessment and avoid introducing unnecessary features.

I used ChatGPT for assistance with backend implementation and test-driven development, including event management, search, seat addition and booking cancellation. For the frontend, I used it to generate code within a structured, component-based approach. I also used it to review the implementation and help identify and test concurrency scenarios involving ticket availability and cancellation.

Before accepting generated code, I reviewed its logic myself and tested the relevant behavior. When a test failed or I found an incorrect implementation, I investigated the issue, revisited the suggestion and corrected the code. I used the automated tests and manual checks to verify changes rather than relying on AI-generated explanations alone.

### Reflection on my workflow

AI helped me accelerate development by assisting with requirement analysis, architectural discussions, test case identification, debugging and code reviews.

However, I did not treat AI-generated suggestions as automatically correct. I evaluated them against the assessment requirements, reviewed their implementation and verified behavior through automated and manual testing.

In some cases, AI suggested unnecessary complexity, which I simplified to maintain readability and avoid overengineering. Concurrency testing also helped me understand why correct results under simultaneous requests matter more than a solution that only works for sequential operations.

This experience taught me that AI is most effective as a collaborative engineering tool rather than a replacement for independent thinking, technical understanding and decision-making.

### AI conversation records

The [`prompts/`](prompts/) directory contains saved ChatGPT material and original conversation share links. The [conversation index](prompts/README.md) describes the available records and their collection limitations.
