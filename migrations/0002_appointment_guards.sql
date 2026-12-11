-- 0002_appointment_guards.sql: elegibilidad y solapamiento atómicos al insertar.
-- Reutiliza el índice único parcial de 0001; no lo vuelve a crear.
CREATE TRIGGER trg_appointments_insert_guard
BEFORE INSERT ON appointments
WHEN NEW.status = 'active'
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1
      FROM requests r
      JOIN users u ON u.id = NEW.professional_id
     WHERE r.id = NEW.request_id
       AND u.role = 'professional'
       AND u.area_id = r.current_area_id
       AND r.status IN ('En revisión', 'En atención')
  ) THEN RAISE(ABORT, 'APPOINTMENT_NOT_ELIGIBLE') END;

  SELECT CASE WHEN EXISTS (
    SELECT 1
      FROM appointments a
     WHERE a.status = 'active'
       AND a.professional_id = NEW.professional_id
       AND julianday(NEW.starts_at) < julianday(a.starts_at, '+30 minutes')
       AND julianday(a.starts_at) < julianday(NEW.starts_at, '+30 minutes')
  ) THEN RAISE(ABORT, 'APPOINTMENT_OVERLAP') END;
END;
