import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  alice,
  dune,
  genres,
  mockApi,
  renderApp,
  signedIn,
} from "../test/helpers";

describe("auth flow", () => {
  it("sends signed-out users to sign in, then back to the page they wanted", async () => {
    const calls = mockApi({
      "GET /api/auth/me": () => [
        401,
        { error: "Not signed in or session expired; log in again" },
      ],
      "POST /api/auth/login": () => [200, alice],
      "GET /api/genres": () => [200, genres],
      "GET /api/books": () => [200, [dune]],
    });
    const user = renderApp("/books?q=dune");

    await screen.findByRole("heading", { name: "Sign in" });
    await user.type(screen.getByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByLabelText("Search title or author")).toHaveValue(
      "dune",
    );
    expect(calls).toContainEqual({
      method: "POST",
      path: "/api/auth/login",
      body: { username: "alice", password: "correct horse battery" },
    });
  });

  it("shows the server error for a bad login", async () => {
    mockApi({
      "GET /api/auth/me": () => [401, { error: "Not signed in" }],
      "POST /api/auth/login": () => [
        401,
        { error: "Invalid username or password" },
      ],
    });
    const user = renderApp("/login");
    await user.type(await screen.findByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "wrong password!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid username or password",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-describedby",
      "login-error",
    );
  });

  it("registers a new account", async () => {
    const calls = mockApi({
      "GET /api/auth/me": () => [401, { error: "Not signed in" }],
      "POST /api/auth/register": () => [201, alice],
      "GET /api/genres": () => [200, genres],
      "GET /api/books": () => [200, []],
    });
    const user = renderApp("/login");
    await user.click(
      await screen.findByRole("button", { name: "Need an account? Register" }),
    );
    await user.type(screen.getByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByText("No books yet. Add your first one."),
    ).toBeInTheDocument();
    expect(
      calls.some((c) => c.method === "POST" && c.path === "/api/auth/register"),
    ).toBe(true);
  });

  it("returns to sign in when the session expires mid-use", async () => {
    signedIn({
      "GET /api/books": () => [
        401,
        { error: "Not signed in or session expired; log in again" },
      ],
    });
    renderApp("/books");
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  it("logs out", async () => {
    const calls = signedIn({
      "GET /api/books": () => [200, []],
      "POST /api/auth/logout": () => [204],
    });
    const user = renderApp("/books");
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
    expect(
      calls.some((c) => c.method === "POST" && c.path === "/api/auth/logout"),
    ).toBe(true);
  });
});
