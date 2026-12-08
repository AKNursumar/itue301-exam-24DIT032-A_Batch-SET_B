# MediSlot - Clinic Appointment Booking System (ITUE301 Set B)

React (Vite) + Express.js + MongoDB (Mongoose). JWT auth, `bcrypt`, `node-cache`, and custom Node.js `EventEmitter`.

## MongoDB setup
1. Start MongoDB locally or create a MongoDB Atlas cluster.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`. Use a long, random `JWT_SECRET`; never commit `.env`.
3. Seed data with `npm run seed` from `backend/`. It creates 4 doctors (one with `isAvailable: false`) and two demo accounts:
   - doctor: `doctor@medislot.test` / `Doctor@123` (linked to the first seeded doctor profile; `/auth/register` always creates patients)
   - patient: `patient@medislot.test` / `Patient@123`
4. Collections are named exactly `User`, `Doctor`, `Appointment`.

The app requires a reachable MongoDB connection to start. For local MongoDB, the example URI is `mongodb://127.0.0.1:27017/medislot`; for Atlas, replace it with your cluster URI.

## Run
**Backend**
```
cd backend
npm ci
npm start          # or: node server.js   (http://localhost:5000)
```
**Frontend**
```
cd frontend
npm ci
Copy-Item .env.example .env     # PowerShell; VITE_API_URL defaults to http://localhost:5000/api/v1
npm run dev
```

---

## Task 1: React Component Architecture, Routing and State
- **Folder structure:** Reusable components live in `frontend/src/components/` (`AppointmentCard`, `NavBar`, `ProtectedRoute`), and pages live in `frontend/src/pages/` (`LoginPage`, `BookAppointmentPage`, `MyAppointmentsPage`, `DoctorPanel`).
- **Routing (`App.jsx`) & `NavBar`:** Configured React Router with `/` (`LoginPage`), `/book` (`BookAppointmentPage`, protected), `/my-appointments` (`MyAppointmentsPage`, protected), and `/doctor` (`DoctorPanel`, lazy-loaded and restricted to role `doctor`). Navigation uses `<Link>` for client-side transitions without full-page reloads.
- **Auth State (`AuthContext.jsx`) & `ProtectedRoute`:** `AuthContext` manages `{ user, token, role }` plus `login()` and `logout()`, persisted to `localStorage`. `ProtectedRoute` redirects unauthenticated users to `/` and non-matching roles appropriately.
- **`AppointmentCard`:** Accepts `appointmentNo`, `doctorName`, `date`, `timeSlot`, `visitType`, `status`, `fee`, and `onCancel`, displaying all seven fields with `DD/MM/YYYY` formatting (`formatDate`). Renders a status pill badge via a `STATUS_COLORS` colour-map (`booked` blue, `checked-in` teal, `in-consultation` orange, `completed` green, `cancelled` grey), shows a `VIDEO` tag only when `visitType === 'video'`, and shows a `Cancel` button only when `status === 'booked'` that calls `onCancel(appointmentNo)`.
- **`BookAppointmentPage`:** Controlled `useState` inputs for doctor, date, time slot (`09:00`–`12:30`), and visit type (`in-person` | `video`). Live `"Payable fee:"` is derived during render (`computeFee`: full consultation fee, or `Math.round(consultationFee * 0.8)` for `video`) with no separate fee state.

## Task 2: API Consumption, Lazy Loading and Measured Performance
- **API Integration (`frontend/src/api.js`):** Connects to Express using `import.meta.env.VITE_API_URL` (default `http://localhost:5000/api/v1`) and passes `Authorization: Bearer <token>` on protected requests.
- **`MyAppointmentsPage`:** Fetches `GET /api/v1/appointments/my` inside `useEffect`, maintaining `appointments`, `loading`, and `error` states. Displays a loading spinner while fetching, `"Unable to load your appointments. Please try again."` on failure, and logs out + redirects to `/` on HTTP `401`.
- **Client-Side Filters & Mutations:** Combines status (`All | booked | checked-in | in-consultation | completed | cancelled`) and visit-type (`All | in-person | video`) dropdowns on the in-memory array without re-fetching. Wires `onCancel` to `PATCH /api/v1/appointments/:id/cancel` (updating state directly from the response) and `BookAppointmentPage` to `POST /api/v1/appointments` (showing the returned `appointmentNo` or server error).
- **Lazy Loading (`DoctorPanel`):** Loaded via `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>` with `"Loading doctor tools…"`. Non-doctor users visiting `/doctor` are redirected to `/my-appointments`.

### Bundle size (`npm run build`)
| Build | Initial JS bundle | Doctor panel chunk |
|---|---|---|
| Static import baseline | 182.42 kB (gzip 58.66 kB) | included in main |
| `React.lazy` + `Suspense` | 180.47 kB (gzip 58.62 kB) | 3.72 kB (gzip 1.44 kB) |

The initial JavaScript is 1.95 kB smaller (0.04 kB gzip) with lazy loading. The doctor panel is fetched only when a doctor opens `/doctor`; the protected route prevents patients from rendering or downloading the doctor experience. Values are from this workspace's Vite production build and may vary with dependency versions.

## Task 3: Express REST API, Middleware Pipeline and JWT Authentication
### Endpoints (`/api/v1`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register patient (`bcrypt` hash, ignores client role, forces `patient`) |
| POST | `/auth/login` | Public | Verify password, issue JWT `{ id, role }` (1h expiry) |
| GET | `/doctors` | Public | List doctors with fees (cached 60s) |
| PATCH | `/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate cache |
| POST | `/appointments` | Patient | Book appointment (server fee, clash check, async reminder event) |
| GET | `/appointments/my` | Patient | List logged-in patient's appointments |
| GET | `/appointments/doctor` | Doctor | List appointments for doctor dashboard |
| PATCH | `/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if not owner) |
| PATCH | `/appointments/:id/status` | Doctor | Advance status (`booked → checked-in → in-consultation → completed`) |

### Middleware Pipeline (`backend/middleware/`)
- `requestLogger` (global): Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')`.
- `authGuard`: Verifies `Bearer` JWT, attaches `req.user = { id, role }`, returns `401` if missing/invalid/expired.
- `authorize(...roles)`: Returns `403` if `req.user.role` is not permitted.
- `validateAppointment`: Validates `doctorId` (`mongoose.isValidObjectId`), non-past `date`, allowed `timeSlot`, and `visitType`, returning `400` before any DB query.
- `notFound` & `errorHandler` (registered last): Return structured `{ success: false, message }` JSON with no stack traces.

### Richardson Maturity Model
**Level 2.** Resources have their own URLs (`/doctors`, `/appointments/:id`) and the API uses HTTP verbs (GET/POST/PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500).
It is not Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Task 4: MongoDB + Mongoose Schema Design, Validation and Business Rules
- **Schemas (`backend/models/`, `{ timestamps: true }`):**
  - `User`: `name` (required), `email` (required, unique, lowercase), `password` (required, `select: false`), `phone` (10-digit regex `/^\d{10}$/`), `role` (`patient | doctor | admin`, default `'patient'`).
  - `Doctor`: `name` (required), `specialization` (required), `consultationFee` (required, `min: 100`, `max: 5000`), `isAvailable` (Boolean, default `true`), optional sparse `userId` ref `User`.
  - `Appointment`: `appointmentNo` (required, unique), `patientId` (ref `User`, required), `doctorId` (ref `Doctor`, required), `date` (Date, required, normalized to midnight UTC), `timeSlot` (enum of 8 clinic slots), `visitType` (`in-person | video`, default `'in-person'`), `fee` (`min: 0`), `status` (`booked | checked-in | in-consultation | completed | cancelled`, default `'booked'`).
- **Indexes:** Compound unique partial index on `{ doctorId: 1, date: 1, timeSlot: 1 }` for non-cancelled appointments (releases slot on cancel and guards concurrent bookings), plus `{ patientId: 1, date: -1 }` for patient history sorting.
- **Business Rules & Error Mapping:**
  - `POST /appointments` verifies doctor availability (`400`), checks slot clashes (`409`), computes `fee` server-side, generates `MS<timestamp><rand>` `appointmentNo`, and returns `201`.
  - `PATCH /appointments/:id/cancel` allows cancelling only when `booked` (`400` otherwise); `PATCH /appointments/:id/status` enforces strict forward-only transitions (`400` on skip/backward).
  - `GET /appointments/my` filters by `req.user.id`, sorts `{ date: -1 }`, and calls `.populate('doctorId', 'name specialization')`.
  - `errorHandler` maps `ValidationError` → `400` with `errors[]`, duplicate key (`11000`) → `409`, and `CastError` → `400`.

## Task 5: Caching, Event-Driven Asynchronous Processing and Scaling Analysis
- **(a) In-memory caching (`backend/cache/cache.js`):** `GET /api/v1/doctors` caches under key `doctors:all` with a 60-second `node-cache` TTL, setting `X-Cache: MISS` (from MongoDB) or `X-Cache: HIT` (from memory). `PATCH /api/v1/doctors/:id` deletes `doctors:all` so the next `GET` returns `MISS` with fresh availability.
- **(b) Cache timing for `GET /api/v1/doctors`:**
  Three sequential local HTTP requests per case; measured with Node `fetch` against MongoDB on the same machine. Timings are illustrative and vary by environment.

| Request | 1 | 2 | 3 | Average |
|---|---|---|---|---|
| MISS (MongoDB) | 4.96 ms | 4.44 ms | 4.31 ms | 4.57 ms |
| HIT (node-cache) | 1.98 ms | 2.24 ms | 1.74 ms | 1.99 ms |

The cache HIT is served from process memory and avoids the MongoDB query; it was about 2.3× faster in this local sample.

- **(c) Event-driven background work (`backend/events/appointmentEvents.js`, `backend/listeners/reminderListener.js`):**
  Exports a single shared `AppointmentEvents` (`EventEmitter`) instance. `POST /api/v1/appointments` sends HTTP `201` first and then emits `appointment-booked` with `{ appointmentNo, doctorName, date, timeSlot }`. The listener (registered once in `server.js`) simulates a 2-second SMS reminder with `try/catch` and an `'error'` listener, logging `[REMINDER] start` and `[REMINDER] done` with ISO timestamps after the `requestLogger` `201` line is already recorded.

- **(d) Scaling analysis (3 instances behind a load balancer):**
  - **node-cache** is per-process, so each instance has its own copy: PATCH on instance A deletes only A's key, and B/C keep serving stale availability for up to 60 s. Replace with a shared **Redis** cache (one key, one `DEL`).
  - **In-process EventEmitter** events fire only on the instance that handled the request, and are lost if that instance crashes mid-reminder. Replace with a durable queue/broker (**BullMQ/Redis, RabbitMQ or SQS**) with retries and separate worker processes.
  - **Slot clashes** are guarded by a unique partial MongoDB index on `{doctorId, date, timeSlot}` for non-cancelled appointments. It prevents concurrent bookings across instances; duplicate-key conflicts return HTTP 409, and cancellation releases the slot.
  - Principle: stateless services keep no state in process memory, so any instance can serve any request and instances can be added or removed freely; state belongs in shared stores (MongoDB, Redis, a queue).

## Submission report
The roll-number report, [`24DIT032_SetB_Report.pdf`](./24DIT032_SetB_Report.pdf), includes the appointment-history UI capture, build measurements, cache timings, and scripted API verification results. If the instructor specifically requires Postman or Compass screenshots, capture those in the submission environment as well.
