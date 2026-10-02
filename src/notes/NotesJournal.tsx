import { type SubmitEvent, useEffect, useState } from "react";
import { api, errorMessage, type Note } from "../api";
import { AlertIcon, TrashIcon } from "../icons";
import {
  card,
  dangerButton,
  errorText,
  inputClass,
  labelText,
  primaryButton,
  secondaryButton,
} from "../ui";

const MAX_NOTE = 10000;

export function NotesJournal({ bookId }: { bookId: number }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    api<Note[]>("GET", `/books/${bookId}/notes`).then(
      (found) => {
        if (!cancelled) setNotes(found);
      },
      (err) => {
        if (!cancelled) setLoadError(errorMessage(err));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [bookId, attempt]);

  async function addNote(event: SubmitEvent) {
    event.preventDefault();
    if (adding || notes === null) return;
    setAdding(true);
    setAddError(null);
    try {
      const note = await api<Note>("POST", `/books/${bookId}/notes`, {
        body: draft,
      });
      setNotes((prev) => [note, ...(prev ?? [])]);
      setDraft("");
    } catch (err) {
      setAddError(errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  return (
    <section aria-labelledby="journal-heading" className="space-y-4">
      <h2 id="journal-heading" className="font-serif text-3xl font-medium">
        Reading journal
      </h2>
      <form onSubmit={addNote} className="space-y-3">
        <label className="block">
          <span className={labelText}>New journal entry</span>
          <textarea
            className={inputClass}
            rows={3}
            maxLength={MAX_NOTE}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            readOnly={adding}
            required
            aria-describedby={addError ? "add-note-error" : undefined}
          />
        </label>
        <button
          type="submit"
          disabled={adding || notes === null}
          className={primaryButton}
        >
          Add entry
        </button>
        {addError && (
          <p id="add-note-error" role="alert" className={errorText}>
            <AlertIcon />
            {addError}
          </p>
        )}
      </form>
      {loadError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <span className={errorText}>
            <AlertIcon />
            {loadError}
          </span>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      ) : notes === null ? (
        <p className="text-muted">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="text-muted">No entries yet.</p>
      ) : (
        <ol className="space-y-3">
          {notes.map((note) => (
            <NoteItem
              key={note.id}
              note={note}
              onSaved={(saved) =>
                setNotes(
                  (prev) =>
                    prev?.map((n) => (n.id === saved.id ? saved : n)) ?? null,
                )
              }
              onDeleted={() =>
                setNotes(
                  (prev) => prev?.filter((n) => n.id !== note.id) ?? null,
                )
              }
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function NoteItem({
  note,
  onSaved,
  onDeleted,
}: {
  note: Note;
  onSaved: (note: Note) => void;
  onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.body);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const errorId = `note-${note.id}-error`;

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      onSaved(await api<Note>("PATCH", `/notes/${note.id}`, { body: text }));
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setError(null);
    try {
      await api("DELETE", `/notes/${note.id}`);
      onDeleted();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <li className={`${card} px-6 py-5`}>
      <p className="text-sm text-muted">
        <time dateTime={note.created_at}>
          {new Date(note.created_at).toLocaleString()}
        </time>
        {note.updated_at !== note.created_at && " · edited"}
      </p>
      {editing ? (
        <form onSubmit={save} className="mt-2 space-y-3">
          <label className="block">
            <span className="sr-only">Edit entry</span>
            <textarea
              className={inputClass}
              rows={3}
              maxLength={MAX_NOTE}
              value={text}
              onChange={(e) => setText(e.target.value)}
              readOnly={saving}
              required
              aria-describedby={error ? errorId : undefined}
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={primaryButton}>
              Save
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                setEditing(false);
                setText(note.body);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-2 font-serif text-lg leading-relaxed whitespace-pre-wrap">
            {note.body}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className={secondaryButton}
              onClick={() => setEditing(true)}
            >
              Edit entry
            </button>
            <button
              type="button"
              className={dangerButton}
              onClick={() => void remove()}
            >
              <TrashIcon />
              Delete entry
            </button>
          </div>
        </>
      )}
      {error && (
        <p id={errorId} role="alert" className={`mt-3 ${errorText}`}>
          <AlertIcon />
          {error}
        </p>
      )}
    </li>
  );
}
