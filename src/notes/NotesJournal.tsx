import { useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage, type Note } from '../api'
import { card, dangerButton, inputClass, labelText, primaryButton, secondaryButton } from '../ui'

const MAX_NOTE = 10000

export function NotesJournal({ bookId }: { bookId: number }) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoadError(null)
    api<Note[]>('GET', `/books/${bookId}/notes`).then(
      (found) => {
        if (!cancelled) setNotes(found)
      },
      (err) => {
        if (!cancelled) setLoadError(errorMessage(err))
      },
    )
    return () => {
      cancelled = true
    }
  }, [bookId, attempt])

  async function addNote(event: FormEvent) {
    event.preventDefault()
    if (adding) return
    setAdding(true)
    setAddError(null)
    try {
      const note = await api<Note>('POST', `/books/${bookId}/notes`, { body: draft })
      setNotes((prev) => [note, ...(prev ?? [])])
      setDraft('')
    } catch (err) {
      setAddError(errorMessage(err))
    } finally {
      setAdding(false)
    }
  }

  return (
    <section aria-labelledby="journal-heading" className={card}>
      <h2 id="journal-heading" className="mb-3 text-lg font-semibold">
        Reading journal
      </h2>
      <form onSubmit={addNote} className="space-y-2">
        <label className="block">
          <span className={labelText}>New journal entry</span>
          <textarea
            className={inputClass}
            rows={3}
            maxLength={MAX_NOTE}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            required
            aria-describedby={addError ? 'add-note-error' : undefined}
          />
        </label>
        <button type="submit" disabled={adding} className={primaryButton}>
          Add entry
        </button>
        {addError && (
          <p id="add-note-error" role="alert" className="text-sm text-red-700">
            {addError}
          </p>
        )}
      </form>
      {loadError ? (
        <div role="alert" className="mt-4 flex items-center gap-3 text-red-700">
          <span>{loadError}</span>
          <button type="button" className={secondaryButton} onClick={() => setAttempt((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : notes === null ? (
        <p className="mt-4 text-slate-500">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="mt-4 text-slate-600">No entries yet.</p>
      ) : (
        <ol className="mt-4">
          {notes.map((note) => (
            <NoteItem
              key={note.id}
              note={note}
              onSaved={(saved) => setNotes((prev) => prev!.map((n) => (n.id === saved.id ? saved : n)))}
              onDeleted={() => setNotes((prev) => prev!.filter((n) => n.id !== note.id))}
            />
          ))}
        </ol>
      )}
    </section>
  )
}

function NoteItem({ note, onSaved, onDeleted }: { note: Note; onSaved: (note: Note) => void; onDeleted: () => void }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(note.body)
  const [error, setError] = useState<string | null>(null)
  const errorId = `note-${note.id}-error`

  async function save(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      onSaved(await api<Note>('PATCH', `/notes/${note.id}`, { body: text }))
      setEditing(false)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function remove() {
    setError(null)
    try {
      await api('DELETE', `/notes/${note.id}`)
      onDeleted()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <li className="border-t border-slate-200 py-3">
      <p className="text-xs text-slate-500">
        <time dateTime={note.created_at}>{new Date(note.created_at).toLocaleString()}</time>
        {note.updated_at !== note.created_at && ' · edited'}
      </p>
      {editing ? (
        <form onSubmit={save} className="mt-1 space-y-2">
          <label className="block">
            <span className="sr-only">Edit entry</span>
            <textarea
              className={inputClass}
              rows={3}
              maxLength={MAX_NOTE}
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              aria-describedby={error ? errorId : undefined}
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" className={primaryButton}>
              Save
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                setEditing(false)
                setText(note.body)
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-1 whitespace-pre-wrap">{note.body}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>
              Edit entry
            </button>
            <button type="button" className={dangerButton} onClick={() => void remove()}>
              Delete entry
            </button>
          </div>
        </>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  )
}
