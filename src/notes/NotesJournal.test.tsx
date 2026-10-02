import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Note } from "../api";
import { dune, held, renderApp, signedIn } from "../test/helpers";

const older: Note = {
  id: 11,
  book_id: 7,
  body: "Started reading",
  created_at: "2026-10-01T10:00:00+00:00",
  updated_at: "2026-10-01T10:00:00+00:00",
};

describe("NotesJournal", () => {
  it("lists entries and adds a new one at the top", async () => {
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, [older]],
      "POST /api/books/7/notes": ({ body }) => [
        201,
        {
          ...older,
          id: 12,
          body: (body as { body: string }).body,
          created_at: "2026-10-02T10:00:00+00:00",
          updated_at: "2026-10-02T10:00:00+00:00",
        },
      ],
    });
    const user = renderApp("/books/7");
    expect(await screen.findByText("Started reading")).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("New journal entry"),
      "Loved chapter 3",
    );
    await user.click(screen.getByRole("button", { name: "Add entry" }));

    await screen.findByText("Loved chapter 3");
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Loved chapter 3");
    expect(items[1]).toHaveTextContent("Started reading");
    expect(screen.getByLabelText("New journal entry")).toHaveValue("");
    expect(calls).toContainEqual({
      method: "POST",
      path: "/api/books/7/notes",
      body: { body: "Loved chapter 3" },
    });
  });

  it("edits an entry and marks it edited", async () => {
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, [older]],
      "PATCH /api/notes/11": ({ body }) => [
        200,
        {
          ...older,
          body: (body as { body: string }).body,
          updated_at: "2026-10-02T10:00:00+00:00",
        },
      ],
    });
    const user = renderApp("/books/7");
    const item = (await screen.findByText("Started reading")).closest("li");
    if (!item) throw new Error("Note text is not rendered inside a list item");
    await user.click(within(item).getByRole("button", { name: "Edit entry" }));
    const editor = within(item).getByLabelText("Edit entry");
    await user.clear(editor);
    await user.type(editor, "Finished part one");
    await user.click(within(item).getByRole("button", { name: "Save" }));

    expect(
      await within(item).findByText("Finished part one"),
    ).toBeInTheDocument();
    expect(within(item).getByText(/edited/)).toBeInTheDocument();
  });

  it("deletes an entry", async () => {
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, [older]],
      "DELETE /api/notes/11": () => [204],
    });
    const user = renderApp("/books/7");
    await user.click(
      await screen.findByRole("button", { name: "Delete entry" }),
    );
    expect(await screen.findByText("No entries yet.")).toBeInTheDocument();
  });

  it("shows the server error when adding fails", async () => {
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, []],
      "POST /api/books/7/notes": () => [
        400,
        { error: "body must be at most 10000 characters", field: "body" },
      ],
    });
    const user = renderApp("/books/7");
    await user.type(await screen.findByLabelText("New journal entry"), "x");
    await user.click(screen.getByRole("button", { name: "Add entry" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "body must be at most 10000 characters",
    );
  });

  it("posts a double-clicked entry only once", async () => {
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, []],
      "POST /api/books/7/notes": ({ body }) => [
        201,
        { ...older, id: 12, body: (body as { body: string }).body },
      ],
    });
    const user = renderApp("/books/7");
    await screen.findByText("No entries yet.");
    await user.type(screen.getByLabelText("New journal entry"), "Once only");
    const add = screen.getByRole("button", { name: "Add entry" });
    fireEvent.click(add);
    fireEvent.click(add);

    await screen.findByText("Once only");
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  });
});

describe("NotesJournal request races", () => {
  it("does not allow adding an entry until the journal has loaded", async () => {
    const notes = held();
    const calls = signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => notes.reply,
    });
    const user = renderApp("/books/7");
    await user.type(await screen.findByLabelText("New journal entry"), "Early");
    expect(screen.getByRole("button", { name: "Add entry" })).toBeDisabled();

    notes.release([200, [older]]);

    await screen.findByText("Started reading");
    expect(screen.getByRole("button", { name: "Add entry" })).toBeEnabled();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("does not let typing during a save be lost when the save completes", async () => {
    const saved = held();
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, []],
      "POST /api/books/7/notes": () => saved.reply,
    });
    const user = renderApp("/books/7");
    const draft = await screen.findByLabelText("New journal entry");
    await screen.findByText("No entries yet.");
    await user.type(draft, "First thought");
    await user.click(screen.getByRole("button", { name: "Add entry" }));
    await user.type(draft, " and more");
    expect(draft).toHaveValue("First thought");

    saved.release([201, { ...older, id: 12, body: "First thought" }]);

    expect(await screen.findByText("First thought")).toBeInTheDocument();
    expect(draft).toHaveValue("");
  });

  it("prevents overlapping saves of an existing entry", async () => {
    const saved = held();
    signedIn({
      "GET /api/books/7": () => [200, dune],
      "GET /api/books/7/notes": () => [200, [older]],
      "PATCH /api/notes/11": () => saved.reply,
    });
    const user = renderApp("/books/7");
    await user.click(await screen.findByRole("button", { name: "Edit entry" }));
    const editor = screen.getByLabelText("Edit entry");
    await user.clear(editor);
    await user.type(editor, "First edit");
    const save = screen.getByRole("button", { name: "Save" });
    await user.click(save);

    try {
      expect(save).toBeDisabled();
      await user.type(editor, " and more");
      expect(editor).toHaveValue("First edit");
    } finally {
      await act(async () => {
        saved.release([200, { ...older, body: "First edit" }]);
      });
    }

    expect(await screen.findByText("First edit")).toBeInTheDocument();
  });
});
