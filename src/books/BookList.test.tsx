import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dune, renderApp, signedIn } from "../test/helpers";

describe("BookList", () => {
  it("shows each book with author, genre, status, and progress", async () => {
    signedIn({ "GET /api/books": () => [200, [dune]] });
    renderApp("/books");
    expect(
      await screen.findByRole("heading", { name: "Dune" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Frank Herbert · Science Fiction"),
    ).toBeInTheDocument();
    expect(screen.getByText("Reading")).toBeInTheDocument();
    expect(screen.getByText("142 / 380 (37%)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dune/ })).toHaveAttribute(
      "href",
      "/books/7",
    );
  });

  it("distinguishes an empty library from no matches", async () => {
    signedIn({ "GET /api/books": () => [200, []] });
    const user = renderApp("/books");
    expect(
      await screen.findByText("No books yet. Add your first one."),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Search title or author"), "zzz");
    expect(
      await screen.findByText("No matches. Try a different search or genre."),
    ).toBeInTheDocument();
  });

  it("debounces search into the URL and the request", async () => {
    const calls = signedIn({ "GET /api/books": () => [200, [dune]] });
    const user = renderApp("/books");
    await screen.findByRole("heading", { name: "Dune" });
    await user.type(screen.getByLabelText("Search title or author"), "herbert");
    await waitFor(() =>
      expect(calls.map((c) => c.path)).toContain("/api/books?q=herbert"),
    );
    expect(
      calls
        .filter((c) => c.path.startsWith("/api/books?q=h"))
        .map((c) => c.path),
    ).toEqual(["/api/books?q=herbert"]);
  });

  it("filters by genre", async () => {
    const calls = signedIn({ "GET /api/books": () => [200, [dune]] });
    const user = renderApp("/books");
    await screen.findByRole("option", { name: "Science Fiction" });
    await user.selectOptions(screen.getByLabelText("Genre"), "Science Fiction");
    await waitFor(() =>
      expect(calls.map((c) => c.path)).toContain("/api/books?genre_id=5"),
    );
  });

  it("restores search and genre from the URL", async () => {
    const calls = signedIn({ "GET /api/books": () => [200, [dune]] });
    renderApp("/books?q=dune&genre=5");
    await screen.findByRole("option", { name: "Science Fiction" });
    expect(screen.getByLabelText("Search title or author")).toHaveValue("dune");
    expect(screen.getByLabelText("Genre")).toHaveValue("5");
    expect(calls.map((c) => c.path)).toContain("/api/books?q=dune&genre_id=5");
  });

  it("offers retry when loading fails", async () => {
    let attempts = 0;
    signedIn({
      "GET /api/books": () =>
        ++attempts === 1
          ? [500, { error: "Unexpected server error" }]
          : [200, [dune]],
    });
    const user = renderApp("/books");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unexpected server error",
    );
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { name: "Dune" }),
    ).toBeInTheDocument();
  });
});
