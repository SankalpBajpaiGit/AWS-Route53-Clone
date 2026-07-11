# AWS Route 53 Console Clone

A functional, high-fidelity clone of the AWS Route 53 web console. This project mimics the Route 53 user experience, visual layouts, and core workflows for managing Hosted Zones and DNS Records. It integrates a Next.js (TypeScript) frontend styled with custom CSS matching the AWS Cloudscape Design System, a FastAPI backend, and persistent storage using SQLite.

---

## Features

- **Route 53 Visual Replica**: Top nav bar (with dark mode and account toggle), sidebar, breadcrumbs, buttons, tables with selection checkboxes, and modal alerts styled exactly like the AWS Console.
- **Mock Authentication**: Interactive AWS-style Sign-In and registration tabs. Sessions are persisted via JWT in `localStorage`.
- **Hosted Zones CRUD**: Create, search, view, and delete public/private Hosted Zones.
  - Automatically appends a trailing dot `.` to domain names if missing.
  - Auto-generates a set of 4 mock AWS name servers and default `NS` and `SOA` records on creation.
  -Typable confirmation modal (typing the domain name or "delete") for extra security when deleting zones.
- **DNS Records CRUD**: Full CRUD support for `A`, `AAAA`, `CNAME`, `TXT`, `MX`, `NS`, `PTR`, `SRV`, and `CAA` records inside Hosted Zones.
  - Dynamic form fields depending on the selected record type (e.g. custom placeholders).
  - AWS Alias toggle: If enabled, hides TTL/Values and routes traffic directly to an AWS resource.
  - Protection for zone apex SOA and NS records (cannot be deleted).
- **Routing Policies**: Conditional rendering and API support for:
  - **Simple**: Standard routing. Prevents duplicates for identical name/type.
  - **Weighted**: Distributes queries proportionally. Requires Weight and Set ID.
  - **Failover**: Active-passive failover configuration. Requires Failover Type (Primary/Secondary) and Set ID.
  - **Geolocation**: Routes traffic based on user location. Requires Location and Set ID.
- **Import BIND Zone Files**: Parse standard zone files (SOA, NS, MX, A, CNAME, TXT, etc.), group duplicate name/types into single records, and import them in bulk.
- **Export Hosted Zones**: Export records from a Hosted Zone into standard BIND file syntax (`.zone`/`.db`) or JSON format.
- **Keyboard Shortcuts**: Global listeners (Press `?` for help, `g` + `d` for Dashboard, `g` + `h` for Hosted Zones, `g` + `c` for Create Zone, `Esc` to close modals).
- **Dark Mode**: High-fidelity dark mode switch integrated into the top AWS bar.

---

## Architecture Overview

```mermaid
graph TD
  User[Browser / Client] <--> |Next.js App Router| Frontend[Frontend: Next.js + TS + Vanilla CSS]
  Frontend <--> |HTTP / JSON REST API| Backend[Backend: FastAPI]
  Backend <--> |SQLAlchemy ORM| Database[(Database: SQLite)]
```

- **Frontend**: Bootstrapped using Next.js 14 App Router, TypeScript, and custom React CSS modules.
- **Backend**: FastAPI web framework, running on Uvicorn. Integrates Python `passlib` (PBKDF2 SHA-256) for secure password hashing and `python-jose` for JWT sessions.
- **Database**: SQLite database file (`route53.db`) managed via SQLAlchemy ORM.

---

## Database Schema

The database consists of three primary tables: `users`, `hosted_zones`, and `dns_records`.

```mermaid
erDiagram
  users {
    string id PK
    string username UK
    string hashed_password
    datetime created_at
  }
  hosted_zones {
    string id PK "e.g., Z0123456789ABCDEF"
    string user_id FK
    string name "e.g., example.com."
    string type "PUBLIC or PRIVATE"
    string comment
    datetime created_at
  }
  dns_records {
    string id PK
    string hosted_zone_id FK
    string name "e.g., www.example.com."
    string type "A, CNAME, TXT, etc."
    int ttl
    string values_text "JSON Array of values"
    string routing_policy "SIMPLE, WEIGHTED, etc."
    string set_identifier
    int weight
    string failover_type "PRIMARY or SECONDARY"
    string geolocation_country
    boolean is_alias
    string alias_target
    string health_check_id
    datetime created_at
  }

  users ||--o{ hosted_zones : owns
  hosted_zones ||--o{ dns_records : contains
```

---

## API Overview

### Authentication
- `POST /api/auth/register` - Registers a new user account.
- `POST /api/auth/login` - Validates credentials and returns JWT access token.
- `GET /api/auth/me` - Returns logged-in user profile details (requires token).
- `POST /api/auth/logout` - Logs out current session.

### Hosted Zones
- `GET /api/hosted-zones` - Lists user's hosted zones with pagination and search query parameters.
- `POST /api/hosted-zones` - Creates a new hosted zone and inserts default `NS` and `SOA` records.
- `GET /api/hosted-zones/{id}` - Gets details of a specific zone.
- `PUT /api/hosted-zones/{id}` - Updates a zone's comment/description.
- `DELETE /api/hosted-zones/{id}` - Deletes a hosted zone and all its records (cascade).

### DNS Records
- `GET /api/hosted-zones/{zone_id}/records` - List records in a zone with search and type filters.
- `POST /api/hosted-zones/{zone_id}/records` - Create a new record (applies routing policy and FQDN validation).
- `PUT /api/hosted-zones/{zone_id}/records/{record_id}` - Update a record (protects default NS/SOA names).
- `DELETE /api/hosted-zones/{zone_id}/records/{record_id}` - Delete a record (protects default NS/SOA records).
- `POST /api/hosted-zones/{zone_id}/records/bulk-delete` - Bulk delete selected record IDs.
- `POST /api/hosted-zones/{zone_id}/import-bind` - Upload and parse a BIND zone file to import DNS records.
- `GET /api/hosted-zones/{zone_id}/export?format={bind|json}` - Export records as standard BIND file text or JSON.

---

## Local Setup Instructions

### Prerequisites
- Node.js (v18+) and npm
- Python (3.10+)

### Backend Setup
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   py -3.10 -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run python backend server (starts at `http://127.0.0.1:8000`):
   ```bash
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
5. Run unit & integration tests:
   ```bash
   python -m pytest
   ```

### Frontend Setup
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run Next.js local development server (starts at `http://localhost:3000`):
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Docker Setup Instructions

Alternatively, you can run the entire stack (both frontend and backend) inside containerized environments using Docker and Docker Compose.

### Running with Docker Compose
From the root project directory:
1. Build and launch the services:
   ```bash
   docker-compose up --build
   ```
2. The services will start:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend**: [http://localhost:8000](http://localhost:8000)
3. SQLite database persistence is maintained through the named volume `backend-db` defined in `docker-compose.yml`.

