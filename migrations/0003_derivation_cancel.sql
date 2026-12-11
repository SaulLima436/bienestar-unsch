-- 0003_derivation_cancel.sql: cancelar la cita vigente en la misma sentencia
-- que cambia el área responsable de una solicitud.
CREATE TRIGGER trg_requests_derivation_cancel
AFTER UPDATE OF current_area_id ON requests
WHEN OLD.current_area_id <> NEW.current_area_id
BEGIN
  UPDATE appointments
     SET status = 'cancelled',
         cancelled_at = NEW.updated_at
   WHERE request_id = NEW.id
     AND status = 'active';
END;
