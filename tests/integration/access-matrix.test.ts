import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAppHarness, post, responseJson, type AppHarness } from "../helpers/app";

let app: AppHarness;
let ana: string;
let luis: string;
let comedor: string;
let psicologia: string;
let social: string;

beforeEach(async () => {
  app = await createAppHarness();
  ana = (await app.login("ana@demo.unsch.pe")).cookie;
  luis = (await app.login("luis@demo.unsch.pe")).cookie;
  comedor = (await app.login("comedor@demo.unsch.pe")).cookie;
  psicologia = (await app.login("psicologia@demo.unsch.pe")).cookie;
  social = (await app.login("social@demo.unsch.pe")).cookie;
});

afterEach(() => app.close());

describe("SC-004 exhaustive route/role/ownership/area matrix", () => {
  it("allows shared reads and limits student and professional data to their scope", async () => {
    const students = [{ cookie: ana, tag: "ana", own: "req_ana_comedor", foreign: "req_luis_comedor", pass: "appt_ana_comedor" },
      { cookie: luis, tag: "luis", own: "req_luis_comedor", foreign: "req_ana_comedor", pass: "appt_ana_comedor" }];
    const professionals = [
      { cookie: comedor, area: "area_comedor", own: "req_ana_comedor", foreign: "req_ana_psicologia", destination: "area_social" },
      { cookie: psicologia, area: "area_psicologia", own: "req_ana_psicologia", foreign: "req_ana_comedor", destination: "area_social" },
      { cookie: social, area: "area_social", own: "req_luis_social", foreign: "req_ana_comedor", destination: "area_psicologia" },
    ];

    for (const cookie of [...students.map((x) => x.cookie), ...professionals.map((x) => x.cookie)]) {
      for (const path of ["/api/me", "/api/dashboard", "/api/requests", "/api/appointments"]) {
        expect((await app.request(path, {}, cookie)).status, `${path}`).toBe(200);
      }
      expect((await app.request("/api/chat", post({ message: "informacion" }), cookie)).status).toBe(200);
    }
    for (const student of students) expect((await app.request("/api/services", {}, student.cookie)).status).toBe(200);
    for (const professional of professionals) expect((await app.request("/api/services", {}, professional.cookie)).status).toBe(403);

    for (const student of students) {
      const requests = await responseJson<{ items: { id: string }[] }>(await app.request("/api/requests", {}, student.cookie));
      const appointments = await responseJson<{ items: { id: string }[] }>(await app.request("/api/appointments", {}, student.cookie));
      expect(requests.items.every((item) => item.id.includes(student.tag))).toBe(true);
      expect(appointments.items.every((item) => item.id.includes(student.tag))).toBe(true);
      expect((await app.request(`/api/requests/${student.own}`, {}, student.cookie)).status).toBe(200);
      expect((await app.request(`/api/requests/${student.foreign}`, {}, student.cookie)).status).toBe(404);
      expect((await app.request(`/api/appointments/${student.pass}/pass`, {}, student.cookie)).status).toBe(student.tag === "ana" ? 200 : 404);
      expect((await app.request("/api/professional/history", {}, student.cookie)).status).toBe(403);
      expect((await app.request("/api/professional/derivation-areas", {}, student.cookie)).status).toBe(403);
      expect((await app.request("/api/requests/req_ana_comedor/status", post({ to: "En atencion" }, "PATCH"), student.cookie)).status).toBe(403);
      expect((await app.request("/api/requests/req_ana_comedor/appointments", post({ startsAt: new Date(Date.now() + 10 * 86400000).toISOString(), place: "Sala" }), student.cookie)).status).toBe(403);
      expect((await app.request("/api/requests/req_ana_comedor/derivations", post({ destinationAreaId: "area_social" }), student.cookie)).status).toBe(403);
    }

    for (const professional of professionals) {
      const requests = await responseJson<{ items: { areaId: string }[] }>(await app.request("/api/requests", {}, professional.cookie));
      const appointments = await responseJson<{ items: { id: string }[] }>(await app.request("/api/appointments", {}, professional.cookie));
      const history = await responseJson<{ items: { areaId: string }[] }>(await app.request("/api/professional/history", {}, professional.cookie));
      const destinations = await responseJson<{ items: { id: string }[] }>(await app.request("/api/professional/derivation-areas", {}, professional.cookie));
      expect(requests.items.every((item) => item.areaId === professional.area)).toBe(true);
      const appointmentIds = appointments.items.map(({ id }) => id);
      if (appointmentIds.length) {
        const placeholders = appointmentIds.map(() => "?").join(",");
        const wrongOwner = app.db.raw().prepare(`SELECT COUNT(*) AS count FROM appointments WHERE id IN (${placeholders}) AND professional_id <> ?`)
          .get(...appointmentIds, professional.cookie === comedor ? "usr_comedor" : professional.cookie === psicologia ? "usr_psicologia" : "usr_social") as { count: number };
        expect(wrongOwner.count).toBe(0);
      }
      expect(history.items.every((item) => item.areaId === professional.area)).toBe(true);
      expect(destinations.items.some((item) => item.id === professional.area)).toBe(false);
      expect((await app.request(`/api/requests/${professional.own}`, {}, professional.cookie)).status).toBe(200);
      expect((await app.request(`/api/requests/${professional.foreign}`, {}, professional.cookie)).status).toBe(404);
      expect((await app.request("/api/appointments/appt_ana_comedor/pass", {}, professional.cookie)).status).toBe(403);
      expect((await app.request("/api/requests", post({ serviceId: "svc_comedor", reason: "Ficticio" }), professional.cookie)).status).toBe(403);
      expect((await app.request(`/api/requests/${professional.foreign}/status`, post({ to: "En atención" }, "PATCH"), professional.cookie)).status).toBe(404);
      expect((await app.request(`/api/requests/${professional.foreign}/appointments`, post({ startsAt: new Date(Date.now() + 20 * 86400000).toISOString(), place: "Sala" }), professional.cookie)).status).toBe(404);
      expect((await app.request(`/api/requests/${professional.foreign}/derivations`, post({ destinationAreaId: professional.destination }), professional.cookie)).status).toBe(404);
    }
  });
});
