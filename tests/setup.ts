// Archivo de preparación compartido; cada prueba configura su propio entorno.
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  if (typeof document !== "undefined") cleanup();
});
