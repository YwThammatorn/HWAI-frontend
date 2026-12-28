import type { ReactNode } from "react";

/** A chip in the TA role's colour (DESIGN.md §9g): an assignment given to a TA, or the TA an assignment was given to. Not pressable. */
export default function TaChip({ children, title, testId, className = "" }: { children: ReactNode; title?: string; testId?: string; className?: string }) {
  return (
    <span data-testid={testId} title={title} className={`inline-flex h-6 min-w-0 items-center gap-1 rounded-md border border-[var(--role-ta-border)] bg-[var(--role-ta-bg)] px-2 text-xs font-semibold text-[var(--role-ta-text)] ${className}`}>
      {children}
    </span>
  );
}
