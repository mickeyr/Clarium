import type { ReactNode } from "react";
import type { Book, ReadingStatus } from "../api";
import { FinishedIcon, NotStartedIcon, ReadingIcon } from "../icons";

const STATUS: Record<
  ReadingStatus,
  { label: string; style: string; icon: ReactNode }
> = {
  not_started: {
    label: "Not started",
    style: "bg-idle-bg text-idle-fg",
    icon: <NotStartedIcon />,
  },
  reading: {
    label: "Reading",
    style: "bg-reading-bg text-reading-fg",
    icon: <ReadingIcon />,
  },
  finished: {
    label: "Finished",
    style: "bg-finished-bg text-finished-fg",
    icon: <FinishedIcon />,
  },
};

export function StatusBadge({ status }: { status: ReadingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-bold whitespace-nowrap ${STATUS[status].style}`}
    >
      {STATUS[status].icon}
      {STATUS[status].label}
    </span>
  );
}

export function ProgressBar({
  book,
  compact = false,
}: {
  book: Book;
  compact?: boolean;
}) {
  const percent = Math.round((book.current_page / book.total_pages) * 100);
  return (
    <div className={compact ? "flex flex-[0_1_200px] items-center gap-3" : ""}>
      <progress
        className={`block w-full appearance-none overflow-hidden rounded-full bg-track ${compact ? "h-1.5 flex-1" : "h-2"} [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-track [&::-webkit-progress-value]:bg-accent`}
        value={book.current_page}
        max={book.total_pages}
        aria-label={`Reading progress for ${book.title}`}
      />
      <p
        className={`text-sm text-muted tabular-nums ${compact ? "min-w-10 text-right" : "mt-1.5"}`}
      >
        {compact
          ? `${percent}%`
          : `Page ${book.current_page} of ${book.total_pages} · ${percent}%`}
      </p>
    </div>
  );
}
