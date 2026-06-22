import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Soft, rounded card panel used by the home "Upcoming deadlines" and
 * "Latest official updates" columns. Header = icon + serif title + subtitle,
 * body = a scrollable list of item cards.
 */
export function SectionPanel({
  id,
  icon,
  title,
  subtitle,
  children,
}: {
  id?: string;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm scroll-mt-32 sm:p-6"
    >
      <div className="mb-4 flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-bold leading-tight text-foreground sm:text-xl">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Content-shaped loading placeholder for a panel's item list. */
export function PanelSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4 bg-muted" />
              <Skeleton className="h-3 w-1/3 bg-muted" />
            </div>
            <Skeleton className="h-4 w-14 bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Friendly empty state inside a panel (keeps the two-column layout balanced). */
export function PanelEmpty({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}
