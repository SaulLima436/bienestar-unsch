-- 0001_initial.sql: esquema base de la demostración Bienestar UNSCH.
-- No modificar después de aplicar. Las claves foráneas se activan por conexión.
PRAGMA foreign_keys = ON;

CREATE TABLE areas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1))
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'professional')),
  area_id TEXT REFERENCES areas(id),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK (
    (role = 'student' AND area_id IS NULL) OR
    (role = 'professional' AND area_id IS NOT NULL)
  )
);

CREATE TABLE services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  requirements TEXT NOT NULL,
  area_id TEXT NOT NULL REFERENCES areas(id),
  demo_label TEXT NOT NULL
);

CREATE TABLE requests (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  current_area_id TEXT NOT NULL REFERENCES areas(id),
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 500),
  status TEXT NOT NULL CHECK (status IN ('Solicitada', 'En revisión', 'En atención', 'Atendida')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  attended_at TEXT,
  CHECK (
    (status = 'Atendida' AND attended_at IS NOT NULL) OR
    (status <> 'Atendida' AND attended_at IS NULL)
  )
);

CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES requests(id),
  professional_id TEXT NOT NULL REFERENCES users(id),
  starts_at TEXT NOT NULL,
  place TEXT NOT NULL CHECK (length(trim(place)) BETWEEN 1 AND 200),
  status TEXT NOT NULL CHECK (status IN ('active', 'cancelled', 'closed')),
  cancelled_at TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_requests_student_created ON requests(student_id, created_at);
CREATE INDEX idx_requests_area_status ON requests(current_area_id, status);
CREATE INDEX idx_appointments_professional_start ON appointments(professional_id, starts_at);
CREATE INDEX idx_sessions_token_hash ON sessions(token_hash);

-- Única tarea responsable de este índice: T006 / migración 0001.
CREATE UNIQUE INDEX idx_appointments_active_request
  ON appointments(request_id)
  WHERE status = 'active';
