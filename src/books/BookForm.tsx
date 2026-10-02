import { type SubmitEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, api, type Book, errorMessage } from "../api";
import { AlertIcon } from "../icons";
import {
  card,
  errorText,
  inputClass,
  labelText,
  linkText,
  pageTitle,
  primaryButton,
  secondaryButton,
} from "../ui";
import { useGenres } from "./useGenres";

type Fields = {
  title: string;
  author: string;
  genre_id: string;
  total_pages: string;
  current_page: string;
};
type FormError = { message: string; field?: string };

const EMPTY: Fields = {
  title: "",
  author: "",
  genre_id: "",
  total_pages: "",
  current_page: "0",
};

export function BookForm() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const { genres, error: genresError } = useGenres();
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [loaded, setLoaded] = useState<Fields>(EMPTY);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<FormError | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    setLoadError(null);
    setLoading(true);
    api<Book>("GET", `/books/${id}`).then(
      (book) => {
        if (cancelled) return;
        const current = {
          title: book.title,
          author: book.author,
          genre_id: String(book.genre.id),
          total_pages: String(book.total_pages),
          current_page: String(book.current_page),
        };
        setFields(current);
        setLoaded(current);
        setLoading(false);
      },
      (err) => {
        if (cancelled) return;
        setLoadError(errorMessage(err));
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [editing, id, attempt]);

  function set(name: keyof Fields) {
    return (event: { target: { value: string } }) =>
      setFields((prev) => ({ ...prev, [name]: event.target.value }));
  }

  function invalid(name: keyof Fields) {
    return error?.field === name
      ? { "aria-invalid": true, "aria-describedby": "form-error" }
      : {};
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const payload = {
      title: fields.title,
      author: fields.author,
      genre_id: Number(fields.genre_id),
      total_pages: Number(fields.total_pages),
      current_page: Number(fields.current_page),
    };
    // An edit sends only what the user changed, so it cannot overwrite fields
    // (such as progress) saved elsewhere after this form loaded.
    const changes = Object.fromEntries(
      Object.entries(payload).filter(
        ([name]) =>
          fields[name as keyof Fields] !== loaded[name as keyof Fields],
      ),
    );
    if (editing && Object.keys(changes).length === 0) {
      navigate(`/books/${id}`);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const saved = editing
        ? await api<Book>("PATCH", `/books/${id}`, changes)
        : await api<Book>("POST", "/books", payload);
      navigate(`/books/${saved.id}`);
    } catch (err) {
      setError({
        message: errorMessage(err),
        field: err instanceof ApiError ? err.field : undefined,
      });
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <div role="alert" className={card}>
        <p className={errorText}>
          <AlertIcon />
          {loadError}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </button>
          <Link to="/books" className={linkText}>
            ← Back to library
          </Link>
        </div>
      </div>
    );
  }
  if (loading) return <p className="text-muted">Loading…</p>;

  return (
    <form onSubmit={submit} className={`mx-auto max-w-xl space-y-5 ${card}`}>
      <h1 className={pageTitle}>{editing ? "Edit book" : "Add a book"}</h1>
      <label className="block">
        <span className={labelText}>Title</span>
        <input
          className={inputClass}
          value={fields.title}
          onChange={set("title")}
          maxLength={500}
          required
          {...invalid("title")}
        />
      </label>
      <label className="block">
        <span className={labelText}>Author</span>
        <input
          className={inputClass}
          value={fields.author}
          onChange={set("author")}
          maxLength={500}
          required
          {...invalid("author")}
        />
      </label>
      <label className="block">
        <span className={labelText}>Genre</span>
        <select
          className={inputClass}
          value={fields.genre_id}
          onChange={set("genre_id")}
          required
          {...invalid("genre_id")}
        >
          <option value="">Choose a genre</option>
          {genres.map((g) => (
            <option key={g.id} value={String(g.id)}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {genresError && (
        <p role="alert" className={errorText}>
          <AlertIcon />
          {`Could not load genres: ${genresError}`}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <label className="block min-w-36 flex-1">
          <span className={labelText}>Total pages</span>
          <input
            type="number"
            className={inputClass}
            min={1}
            max={100000}
            value={fields.total_pages}
            onChange={set("total_pages")}
            required
            {...invalid("total_pages")}
          />
        </label>
        <label className="block min-w-36 flex-1">
          <span className={labelText}>Current page</span>
          <input
            type="number"
            className={inputClass}
            min={0}
            max={fields.total_pages || undefined}
            value={fields.current_page}
            onChange={set("current_page")}
            required
            {...invalid("current_page")}
          />
        </label>
      </div>
      {error && (
        <p id="form-error" role="alert" className={errorText}>
          <AlertIcon />
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3 pt-1">
        <button type="submit" disabled={busy} className={primaryButton}>
          {editing ? "Save changes" : "Add book"}
        </button>
        <Link
          to={editing ? `/books/${id}` : "/books"}
          className={secondaryButton}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
