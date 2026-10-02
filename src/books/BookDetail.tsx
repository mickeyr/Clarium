import { type SubmitEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, api, type Book, errorMessage } from "../api";
import { AlertIcon, TrashIcon } from "../icons";
import { NotesJournal } from "../notes/NotesJournal";
import {
  card,
  dangerButton,
  errorText,
  inputClass,
  labelText,
  linkText,
  pageTitle,
  primaryButton,
  secondaryButton,
} from "../ui";
import { ProgressBar, StatusBadge } from "./Progress";

export function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [loadError, setLoadError] = useState<{
    notFound: boolean;
    message: string;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState("");
  const [progressError, setProgressError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    api<Book>("GET", `/books/${id}`).then(
      (found) => {
        if (cancelled) return;
        setBook(found);
        setPage(String(found.current_page));
      },
      (err) => {
        if (!cancelled)
          setLoadError({
            notFound: err instanceof ApiError && err.status === 404,
            message: errorMessage(err),
          });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  if (loadError?.notFound) {
    return (
      <div className={card}>
        <h1 className={pageTitle}>Book not found</h1>
        <Link to="/books" className={`mt-3 inline-block ${linkText}`}>
          ← Back to library
        </Link>
      </div>
    );
  }
  if (loadError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <span className={errorText}>
          <AlertIcon />
          {loadError.message}
        </span>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => setAttempt((n) => n + 1)}
        >
          Retry
        </button>
      </div>
    );
  }
  if (!book) return <p className="text-muted">Loading…</p>;
  const current = book;

  async function saveProgress(currentPage: number) {
    if (saving) return;
    setSaving(true);
    setProgressError(null);
    try {
      const updated = await api<Book>("PATCH", `/books/${current.id}`, {
        current_page: currentPage,
      });
      setBook(updated);
      setPage(String(updated.current_page));
    } catch (err) {
      setProgressError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteBook() {
    setDeleteError(null);
    try {
      await api("DELETE", `/books/${current.id}`);
      navigate("/books", { replace: true });
    } catch (err) {
      setDeleteError(errorMessage(err));
    }
  }

  function submitProgress(event: SubmitEvent) {
    event.preventDefault();
    void saveProgress(Number(page));
  }

  return (
    <article className="space-y-7">
      <Link
        to="/books"
        className={`inline-flex min-h-11 items-center ${linkText}`}
      >
        ← Back to library
      </Link>
      <header className={`${card} space-y-5 sm:p-7`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-4xl leading-tight font-medium">
              {book.title}
            </h1>
            <p className="mt-1 text-lg text-muted">{`${book.author} · ${book.genre.name}`}</p>
          </div>
          <StatusBadge status={book.status} />
        </div>
        <ProgressBar book={book} />
        <form
          onSubmit={submitProgress}
          className="flex flex-wrap items-end gap-3"
        >
          <label>
            <span className={labelText}>Current page</span>
            <input
              type="number"
              className={`${inputClass} w-32`}
              min={0}
              max={book.total_pages}
              value={page}
              onChange={(e) => setPage(e.target.value)}
              required
              aria-invalid={progressError ? true : undefined}
              aria-describedby={progressError ? "progress-error" : undefined}
            />
          </label>
          <button type="submit" disabled={saving} className={primaryButton}>
            Save progress
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={saving || book.current_page === book.total_pages}
            onClick={() => void saveProgress(book.total_pages)}
          >
            Mark finished
          </button>
        </form>
        {progressError && (
          <p id="progress-error" role="alert" className={errorText}>
            <AlertIcon />
            {progressError}
          </p>
        )}
        <div className="flex flex-wrap gap-3 border-t border-line pt-5">
          <Link to={`/books/${book.id}/edit`} className={secondaryButton}>
            Edit
          </Link>
          <button
            type="button"
            className={dangerButton}
            onClick={() => setConfirmingDelete(true)}
          >
            <TrashIcon />
            Delete book
          </button>
        </div>
        {confirmingDelete && (
          <dialog
            open
            aria-labelledby="delete-prompt"
            className="relative rounded-xl border-2 border-danger bg-surface p-6 text-ink"
          >
            <p id="delete-prompt">{`Delete “${book.title}”? This also deletes its reading journal.`}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                className={dangerButton}
                onClick={() => void deleteBook()}
              >
                Yes, delete
              </button>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </button>
            </div>
            {deleteError && (
              <p role="alert" className={`mt-3 ${errorText}`}>
                <AlertIcon />
                {deleteError}
              </p>
            )}
          </dialog>
        )}
      </header>
      <NotesJournal bookId={book.id} />
    </article>
  );
}
