// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoginPage } from "../../src/app/pages/LoginPage";

describe("acceso institucional", () => {
  it("ofrece un inicio de sesión único sin selector de rol", () => {
    render(<LoginPage onSuccess={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeTruthy();
    expect(screen.getAllByAltText("Escudo de la UNSCH")).toHaveLength(1);
    expect(screen.getByLabelText("Correo institucional")).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.queryByLabelText("Rol")).toBeNull();
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeTruthy();
  });

  it("permite mostrar u ocultar la contraseña y conserva el texto ingresado", () => {
    render(<LoginPage onSuccess={vi.fn()} />);
    const password = screen.getByLabelText("Contraseña") as HTMLInputElement;
    fireEvent.change(password, { target: { value: "clave-ficticia" } });
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(password.type).toBe("text");
    expect(password.value).toBe("clave-ficticia");
    fireEvent.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(password.type).toBe("password");
  });
});
