# MediSlot - Clinic Appointment Booking System (ITUE301 Set B)

React (Vite) + Express.js + MongoDB (Mongoose). JWT auth, bcrypt, node-cache, custom EventEmitter.

## MongoDB setup
1. Start MongoDB locally or create a MongoDB Atlas cluster.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`. Use a long, random `JWT_SECRET`; never commit `.env`.
3. Seed data with `npm run seed` from `backend/`. It creates 4 doctors (one unavailable) and two demo accounts:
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

## API (`/api/v1`)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /doctors | Public (cached) |
| PATCH | /doctors/:id | Doctor |
| POST | /appointments | Patient |
| GET | /appointments/my | Patient |
| GET | /appointments/doctor | Doctor |
| PATCH | /appointments/:id/cancel | Owner only |
| PATCH | /appointments/:id/status | Doctor |

Middleware (each in `/middleware`): `requestLogger` (global), `authGuard`, `authorize(...roles)`, `validateAppointment`, and `notFound` + `errorHandler` registered last.

## Richardson Maturity Model
**Level 2.** Resources have their own URLs (`/doctors`, `/appointments/:id`) and the API uses HTTP verbs (GET/POST/PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500).
It is not Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Task 2: Bundle size (`npm run build`)
| Build | Initial JS bundle | Doctor panel chunk |
|---|---|---|
| Static import baseline | 182.42 kB (gzip 58.66 kB) | included in main |
| `React.lazy` + `Suspense` | 180.09 kB (gzip 58.46 kB) | 3.72 kB (gzip 1.44 kB) |

The initial JavaScript is 2.33 kB smaller (0.20 kB gzip) with lazy loading. The doctor panel is fetched only when a doctor opens `/doctor`; the protected route prevents patients from rendering or downloading the doctor experience. Values are from this workspace's Vite production build and may vary with dependency versions.

## Task 5(b): Cache timing for `GET /api/v1/doctors`
Three sequential local HTTP requests per case; measured with Node `fetch` against MongoDB on the same machine. Timings are illustrative and vary by environment.
| Request | 1 | 2 | 3 | Average |
|---|---|---|---|---|
| MISS (MongoDB) | 4.96 ms | 4.44 ms | 4.31 ms | 4.57 ms |
| HIT (node-cache) | 1.98 ms | 2.24 ms | 1.74 ms | 1.99 ms |

The cache HIT is served from process memory and avoids the MongoDB query; it was about 2.3× faster in this local sample.

## Task 5(d): Scaling analysis (3 instances behind a load balancer)
- **node-cache** is per-process, so each instance has its own copy: PATCH on instance A deletes only A's key, and B/C keep serving stale availability for up to 60 s. Replace with a shared **Redis** cache (one key, one `DEL`).
- **In-process EventEmitter** events fire only on the instance that handled the request, and are lost if that instance crashes mid-reminder. Replace with a durable queue/broker (**BullMQ/Redis, RabbitMQ or SQS**) with retries and separate worker processes.
- **Slot clashes** are guarded by a unique partial MongoDB index on `{doctorId, date, timeSlot}` for non-cancelled appointments. It prevents concurrent bookings across instances; duplicate-key conflicts return HTTP 409, and cancellation releases the slot.
- Principle: stateless services keep no state in process memory, so any instance can serve any request and instances can be added or removed freely; state belongs in shared stores (MongoDB, Redis, a queue).

## Screenshots for the PDF report (`[RollNo]_SetB_Report.pdf`)
1. MyAppointmentsPage with status badges and both filters
2. Postman: POST /appointments -> 201
3. Postman: 409 for the double-booked slot
4. `npm run build` output (DoctorPanel chunk) + Network tab under Slow 3G
5. Postman headers: `X-Cache: MISS` then `HIT`
6. Console log: POST response logged before `[REMINDER] done`
7. Compass/Atlas showing a saved Appointment document
