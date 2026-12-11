-- 0004_attention_close.sql: cerrar la cita vigente al finalizar la atención.
-- El cierre administrativo no acredita asistencia física.
CREATE TRIGGER trg_requests_attention_close
AFTER UPDATE OF status ON requests
WHEN NEW.status = 'Atendida' AND OLD.status <> 'Atendida'
BEGIN
  UPDATE appointments
     SET status = 'closed',
         closed_at = NEW.attended_at
   WHERE request_id = NEW.id
     AND status = 'active';
END;
