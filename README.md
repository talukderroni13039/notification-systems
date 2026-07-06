# OrderHub — Real-Time Notification Service

A full-stack demo of the complete notification lifecycle: a REST call places an order, the backend
persists an order + notification in one transaction, and the notification is pushed instantly over
WebSocket (SignalR) to every connected tab of that user — bell badge, toast, and dropdown update in
real time, and everything survives a refresh because state is also served from PostgreSQL.

- **Backend:** .NET 8 Web API, EF Core + Npgsql, SignalR, Serilog, Swagger
- **Frontend:** Angular 17 (standalone components, signals, strict TypeScript), `@microsoft/signalr`, hand-crafted SCSS
- **Database:** PostgreSQL 16 (Docker)

---

## Prerequisites

| Tool | Version |
| --- | --- |
| .NET SDK | 8.0+ (verified with 9.0.315 building the `net8.0` target) |
| Node.js | 18+ (verified with 20.12.2) |
| Angular CLI | 17+ (`npm i -g @angular/cli@17`) |
| Docker | any recent version with Compose v2 |

## Run it (3 terminals)

**1. Start PostgreSQL**

```bash
docker compose up -d
```

Postgres 16 listens on host port **5433** (see [Decisions](#decisions-made-while-building)).

**2. Start the backend** — http://localhost:5000

```bash
cd backend/NotificationService.Api
dotnet run
```

Or open `backend/NotificationService.sln` in Visual Studio 2022 and run the `http` launch profile.

The port is pinned to 5000 in `Properties/launchSettings.json`. On startup the API applies EF Core
migrations automatically and seeds 2 demo users + 4 historical notifications for Alice, so no
manual EF commands are needed. (Manual equivalents: `dotnet tool install -g dotnet-ef` then
`dotnet ef database update`; to add a migration: `dotnet ef migrations add <Name> -o Data/Migrations`.)

**3. Start the frontend** — http://localhost:4200

```bash
cd frontend/notification-app
npm install
npm start
```

## Demo walkthrough

1. Open **two browser tabs** at http://localhost:4200 and select **Alice Johnson** in both
   (top-right user switcher). The dot next to the switcher turns **green** when the WebSocket is live.
2. In tab A, place an order (pick a product, set quantity, **Place Order**).
3. Watch **both tabs** instantly: the bell rings and its badge pulses up, and a toast slides in —
   no refresh anywhere.
4. Click the bell → the dropdown lists the new notification with a blue unread dot. Clicking an
   item marks it read (optimistically) and the unread badge drops **in both tabs** (the server
   rebroadcasts the count).
5. Switch tab B to **Bob Martinez**: place more orders as Alice in tab A — Bob's tab stays silent
   (per-user SignalR groups), proving cross-user targeting.
6. Refresh any tab: the list and unread count reload from the API — persistence and realtime both work.
7. The **"Send test notification"** button on the home page pushes a random demo notification
   (rotates through all 4 types) without placing an order.

## Seeded demo users

| User | GUID |
| --- | --- |
| Alice Johnson | `11111111-1111-1111-1111-111111111111` |
| Bob Martinez | `22222222-2222-2222-2222-222222222222` |

Alice also gets 4 seeded historical notifications (2 read, 2 unread) so the UI isn't empty on first run.

## API

Swagger UI: **http://localhost:5000/swagger**

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/orders` | Place order → creates + pushes notification |
| GET | `/api/notifications?userId=&page=&pageSize=&unreadOnly=` | Paginated list, newest first |
| GET | `/api/notifications/unread-count?userId=` | Unread badge count |
| PUT | `/api/notifications/{id}/read` | Mark one read (broadcasts new count) |
| PUT | `/api/notifications/mark-all-read?userId=` | Mark all read (broadcasts count) |
| DELETE | `/api/notifications/{id}` | Delete one |
| POST | `/api/notifications/test?userId=` | Random demo notification (for realtime demos) |

Example:

```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"userId":"11111111-1111-1111-1111-111111111111","productName":"Mechanical Keyboard","quantity":2,"totalAmount":259.98}'
```

SignalR hub: `ws://localhost:5000/hubs/notifications?userId={guid}` — server-to-client events
`ReceiveNotification` (full notification DTO) and `UnreadCountChanged` (`{ unreadCount }`).

## Architecture

```
┌──────────────────────────────┐
│   Angular 17 (localhost:4200)│
│  bell · dropdown · toasts    │
│  signals store (dedupe by id)│
└───────┬──────────▲───────────┘
        │ REST     │ WebSocket (SignalR)
        │ (HTTP)   │ ReceiveNotification / UnreadCountChanged
┌───────▼──────────┴───────────┐
│  .NET 8 Web API (:5000)      │
│  Controller → Service        │
│    → Repository → DbContext  │
│  Service → IRealtimeNotifier │
│    → NotificationHub (groups │
│      "user-{userId}")        │
└───────┬──────────────────────┘
        │ EF Core (Npgsql)
┌───────▼──────────────────────┐
│  PostgreSQL 16 (host :5433)  │
│  users · orders ·            │
│  notifications (indexed)     │
└──────────────────────────────┘
```

Layering inside the API: `Controllers → INotificationService / IOrderService →
INotificationRepository / IOrderRepository → AppDbContext`. Services never touch SignalR directly —
pushes go through the `IRealtimeNotifier` abstraction, whose SignalR implementation logs every
delivery and **swallows transport failures** (persistence first, push best-effort: a SignalR outage
never rolls back or fails a request).

## Decisions made while building

- **Postgres on host port 5433, not 5432.** This machine (and many dev machines) runs a local
  PostgreSQL Windows service that already owns 5432; both listeners on one port made connections
  land on the wrong server. The container maps `5433 → 5432` and `appsettings.json` points at 5433.
  If your 5432 is free and you prefer it, change both places.
- **`net8.0` target built with the .NET 9 SDK.** Only SDK 9.0.315 is installed here; it builds
  `net8.0` fine and the installed ASP.NET Core 8.0.28 runtime executes it. Any 8.x SDK also works.
- **User targeting via query string + SignalR groups (`user-{userId}`), no auth.** Keeps the demo
  friction-free. In production the user id must come from validated JWT claims (see below) — never
  from a client-supplied query value.
- **One shared `DbContext` per request gives the order+notification transaction.** Both
  repositories are scoped to the same request `DbContext`, so a single `SaveChanges` commits the
  order and its notification atomically — no explicit `BeginTransaction` needed.
- **Two demo users are hardcoded in the frontend** (`models.ts`) instead of a `/api/users`
  endpoint: the seeder guarantees those GUIDs, and the spec didn't call for user management.
- **Unread count is client-adjusted optimistically, then overwritten by the server's
  `UnreadCountChanged` broadcast** — snappy UI in the acting tab, authoritative sync in all tabs.
- **The notifications page's All/Unread filter and the dropdown share one store.** Opening the
  bell resets the filter to *All* so the dropdown always shows the full list; items marked read
  under the *Unread* tab stay visible (marked read) until the next reload rather than vanishing.
- **Serilog console logging** with request logging; EF command noise is turned down to `Warning`.
  Every notification creation and every SignalR delivery (or delivery failure) is logged.
- **Test-notification templates rotate via a static counter** (`Interlocked.Increment`) so
  repeated clicks cycle deterministically through all 4 types even across parallel requests.
- **SignalR client 10.x** (current npm release) — the SignalR JSON protocol is stable and fully
  compatible with the ASP.NET Core 8 hub.
- **`frontend/notification-app/.npmrc` sets `script-shell=powershell.exe`.** npm runs package
  scripts through cmd.exe on Windows, and cmd treats the `&` in this repo's path
  (`D:\R&D_Projects\...`) as a command separator, breaking `npm start`. PowerShell handles the
  path fine. Harmless on machines without an `&` in the path; remove if you relocate the repo.
- **Angular component style budget raised to 6 kB/10 kB** in `angular.json`: the hand-crafted SCSS
  for the order page exceeds the 2 kB default that assumes a shared UI framework.

## Verified while building

- `dotnet build` — 0 warnings, 0 errors (`TreatWarningsAsErrors` is on).
- `ng build` (production) — clean, no warnings.
- Runtime-tested with curl against the live API + Dockerized Postgres: order placement (201),
  validation (400), unknown user (404), list/pagination, unread-count, mark-read, mark-all-read,
  delete (204), test notification.
- Realtime proven with a headless SignalR client: `POST /api/orders` → `ReceiveNotification` +
  `UnreadCountChanged` arrived over the WebSocket (payload matched the order), and a second client
  connected as Bob received **zero** events for Alice's order (group isolation).

## Production notes

- **Authentication.** Replace the `?userId=` query parameter with JWT bearer auth: the SPA sends
  `access_token` to the hub (SignalR's standard query mechanism for WebSockets),
  `OnConnectedAsync` reads `Context.UserIdentifier` from the validated claims, and REST endpoints
  take the user id from `HttpContext.User` instead of the query string.
- **Why groups per user?** A user may have many connections (tabs, devices). A `user-{id}` group
  targets all of them with one call, and SignalR cleans up group membership on disconnect. (With
  JWT auth you'd get the same via `Clients.User(userId)` and the default `IUserIdProvider`.)
- **Scaling out.** In-memory SignalR only reaches clients connected to the *same* server instance.
  Behind a load balancer, add a Redis backplane (`AddSignalR().AddStackExchangeRedis(...)`) so a
  push published on one instance reaches connections on all instances; enable sticky sessions for
  the SignalR negotiate handshake.
- **Reliable delivery (outbox pattern).** Today the push happens after commit and is best-effort —
  a crash between commit and push loses only the realtime event (refresh recovers it, since the
  notification is persisted). For guaranteed delivery, write an *outbox* row in the same
  transaction as the notification, then have a background worker (or CDC/Debezium) read the outbox
  and publish to the hub/broker with retries and at-least-once semantics; consumers dedupe by
  notification id (the client already does).
