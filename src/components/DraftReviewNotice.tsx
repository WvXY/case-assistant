import type { DraftReview } from '@/src/lib/gemini';

/** What the automatic check corrected in a draft, and what still needs the engineer's attention. */
export function DraftReviewNotice({ review, className = '' }: { review?: DraftReview | null; className?: string }) {
  if (!review || (!review.failed && !review.changes.length && !review.missing.length)) return null;

  return (
    <div className={`max-h-28 shrink-0 overflow-y-auto border border-border bg-warn-soft px-3 py-2 text-xs leading-snug text-foreground dark:bg-zinc-950 ${className}`}>
      {review.failed && <p>This draft couldn't be checked against your notes. Review it before sending.</p>}
      <ReviewList title="Still needs your attention" items={review.missing} />
      <ReviewList title="Corrected to match your notes" items={review.changes} />
    </div>
  );
}

function ReviewList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <ul className="list-disc pl-4">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
