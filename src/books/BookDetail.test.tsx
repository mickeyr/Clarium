import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../App";
import type { Book } from "../api";
import { AuthProvider } from "../auth/AuthContext";
import { dune, held, renderApp, signedIn } from "../test/helpers";

function withProgress(current_page: number): Book {
  const status =
    current_page === 0
      ? "not_started"
      : current_page === dune.total_pages
        ? "finished"
        : "reading";
  return { ...dune, current_page, status };
}

describe("BookDetail", () => {
  it("updates progress and reflects it in the bar", async () => {
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "PATCH /api/books/7": ({ body }) => [
        200,
        withProgress((body as { current_page: number }).current_page),
      ],
    });
    const user = renderApp("/books/7");
    expect(
      await screen.findByText("Page 142 of 380 · 37%"),
    ).toBeInTheDocument();

    const input = screen.getByLabelText("Current page");
    await user.clear(input);
    await user.type(input, "200");
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(
      await screen.findByText("Page 200 of 380 · 53%"),
    ).toBeInTheDocument();
    expect(calls).toContainEqual({
      method: "PATCH",
      path: "/api/books/7",
      body: { current_page: 200 },
    });
  });

  it("marks a book finished", async () => {
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "PATCH /api/books/7": () => [200, withProgress(380)],
    });
    const user = renderApp("/books/7");
    await user.click(
      await screen.findByRole("button", { name: "Mark finished" }),
    );
    expect(
      await screen.findByText("Page 380 of 380 · 100%"),
    ).toBeInTheDocument();
    expect(screen.getByText("Finished")).toBeInTheDocument();
  });

  it("shows the server message when a progress update is rejected", async () => {
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "PATCH /api/books/7": () => [
        400,
        {
          error: "current_page must be between 0 and 100000",
          field: "current_page",
        },
      ],
    });
    const user = renderApp("/books/7");
    await user.click(
      await screen.findByRole("button", { name: "Save progress" }),
    );
    expect(
      await screen.findByText("current_page must be between 0 and 100000"),
    ).toHaveAttribute("role", "alert");
    expect(screen.getByLabelText("Current page")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows not found for a missing or foreign book", async () => {
    signedIn({
      "GET /api/books/999": () => [404, { error: "Book not found" }],
    });
    renderApp("/books/999");
    expect(
      await screen.findByRole("heading", { name: "Book not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to library/i }),
    ).toHaveAttribute("href", "/books");
  });

  it("deletes after confirmation and returns to the list", async () => {
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "DELETE /api/books/7": () => [204],
      "GET /api/books": () => [200, []],
    });
    const user = renderApp("/books/7");
    await user.click(
      await screen.findByRole("button", { name: "Delete book" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Delete “Dune”?");
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(
      await screen.findByText("No books yet. Add your first one."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        calls.some((c) => c.method === "DELETE" && c.path === "/api/books/7"),
      ).toBe(true),
    );
  });
});

describe("BookDetail progress saves", () => {
  it("allows one progress save at a time so a late response cannot revert newer progress", async () => {
    const first = held();
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, []],
      "PATCH /api/books/7": () => first.reply,
    });
    const user = renderApp("/books/7");
    const input = await screen.findByLabelText("Current page");
    await user.clear(input);
    await user.type(input, "10");
    await user.click(screen.getByRole("button", { name: "Save progress" }));

    expect(
      screen.getByRole("button", { name: "Save progress" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Mark finished" }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Mark finished" }));
    expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(1);

    first.release([200, withProgress(10)]);

    expect(await screen.findByText("Page 10 of 380 · 3%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save progress" })).toBeEnabled();
  });
});

describe("BookDetail navigation", () => {
  it("does not keep the previous book actionable while the next one loads", async () => {
    const next = held();
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, []],
      "GET /api/books/8": () => next.reply,
      "GET /api/books/8/notes": () => [200, []],
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/books/7"]}>
        <AuthProvider>
          <AppRoutes />
          <Link to="/books/8">Next book</Link>
        </AuthProvider>
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Dune", level: 1 });

    await user.click(screen.getByRole("link", { name: "Next book" }));

    expect(
      screen.queryByRole("heading", { name: "Dune" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save progress" }),
    ).not.toBeInTheDocument();
    next.release([200, { ...dune, id: 8, title: "Dune Messiah" }]);
    expect(
      await screen.findByRole("heading", { name: "Dune Messiah", level: 1 }),
    ).toBeInTheDocument();
  });
});
