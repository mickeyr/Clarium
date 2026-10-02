import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, errorMessage, type Book } from "../api";
import {
  card,
  inputClass,
  labelText,
  primaryButton,
  secondaryButton,
} from "../ui";
import { ProgressBar, StatusBadge } from "./Progress";
import { useGenres } from "./useGenres";

const SEARCH_DEBOUNCE_MS = 250;

export function BookList() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const genre = params.get("genre") ?? "";
  const [search, setSearch] = useState(q);
  const [books, setBooks] = useState<Book[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { genres, error: genresError } = useGenres();

  function updateParam(key: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => setSearch(q), [q]);

  useEffect(() => {
    if (search === q) return;
    const timer = setTimeout(
      () => updateParam("q", search),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [search, q]);

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams();
    if (q.trim()) query.set("q", q.trim());
    if (genre) query.set("genre_id", genre);
    api<Book[]>("GET", `/books?${query}`).then(
      (found) => {
        if (cancelled) return;
        setBooks(found);
        setError(null);
      },
      (err) => {
        if (!cancelled) setError(errorMessage(err));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [q, genre, attempt]);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-48 grow">
          <span className={labelText}>Search title or author</span>
          <input
            type="search"
            className={inputClass}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          <span className={labelText}>Genre</span>
          <select
            className={inputClass}
            value={genre}
            onChange={(e) => updateParam("genre", e.target.value)}
          >
            <option value="">All genres</option>
            {genres.map((g) => (
              <option key={g.id} value={String(g.id)}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <Link to="/books/new" className={primaryButton}>
          Add book
        </Link>
      </div>
      {genresError && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {`Could not load genres: ${genresError}`}
        </p>
      )}
      {error ? (
        <div role="alert" className="flex items-center gap-3 text-red-700">
          <span>{error}</span>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      ) : books === null ? (
        <p className="text-slate-500">Loading…</p>
      ) : books.length === 0 ? (
        <p className="text-slate-600">
          {q.trim() || genre
            ? "No matches. Try a different search or genre."
            : "No books yet. Add your first one."}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {books.map((book) => (
            <li key={book.id}>
              <Link
                to={`/books/${book.id}`}
                className={`block ${card} hover:ring-2 hover:ring-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-600`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{book.title}</h2>
                  <StatusBadge status={book.status} />
                </div>
                <p className="text-sm text-slate-600">{`${book.author} · ${book.genre.name}`}</p>
                <ProgressBar book={book} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
