import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, type Book, errorMessage } from "../api";
import { AlertIcon, PlusIcon, SearchIcon } from "../icons";
import {
  errorText,
  inputClass,
  labelText,
  pageTitle,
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

  const updateParam = useCallback(
    (key: string, value: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  useEffect(() => setSearch(q), [q]);

  useEffect(() => {
    if (search === q) return;
    const timer = setTimeout(
      () => updateParam("q", search),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [search, q, updateParam]);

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
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className={pageTitle}>Your library</h1>
        <Link to="/books/new" className={primaryButton}>
          <PlusIcon />
          Add book
        </Link>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-[1_1_280px]">
          <span className={labelText}>Search title or author</span>
          <span className="relative block">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
              <SearchIcon />
            </span>
            <input
              type="search"
              className={`${inputClass} pl-11`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </span>
        </label>
        <label className="flex-[0_1_220px]">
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
      </div>
      {genresError && (
        <p role="alert" className={errorText}>
          <AlertIcon />
          {`Could not load genres: ${genresError}`}
        </p>
      )}
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <span className={errorText}>
            <AlertIcon />
            {error}
          </span>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      ) : books === null ? (
        <p className="text-muted">Loading…</p>
      ) : books.length === 0 ? (
        <p className="text-muted">
          {q.trim() || genre
            ? "No matches. Try a different search or genre."
            : "No books yet. Add your first one."}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line bg-surface">
          {books.map((book) => (
            <li key={book.id} className="border-b border-line last:border-b-0">
              <Link
                to={`/books/${book.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 hover:bg-line/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <div className="min-w-0 flex-[1_1_260px]">
                  <h2 className="font-serif text-xl leading-snug font-semibold">
                    {book.title}
                  </h2>
                  <p className="text-sm text-muted">{`${book.author} · ${book.genre.name}`}</p>
                </div>
                <StatusBadge status={book.status} />
                <ProgressBar book={book} compact />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
