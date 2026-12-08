import type { ReactNode } from "react";

/** Card: a raised surface with a hairline. Padding follows density. */
export function Card({
  children,
  className = "",
  padding = "md",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
  as?: "div" | "section" | "article" | "li";
}) {
  const pad = { none: "", sm: "p-4", md: "p-5 md:p-6", lg: "p-6 md:p-8" }[padding];
  return (
    <Tag className={`rounded-[var(--radius-card)] bg-surface ring-1 ring-ink/[0.06] ${pad} ${className}`}>{children}</Tag>
  );
}

/** The opening of every screen: a short meta line, the main line, an optional description and actions. */
export function PageHeader({
  meta,
  title,
  description,
  actions,
  size = "display",
}: {
  meta?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  size?: "display" | "heading";
}) {
  return (
    <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-3xl flex-col gap-3">
        {meta && <p className="t-meta text-muted-foreground">{meta}</p>}
        <h1 className={size === "display" ? "t-display" : "t-heading"}>{title}</h1>
        {description && <div className="t-body flex max-w-2xl flex-col gap-2 text-muted-foreground">{description}</div>}
      </div>
      {actions && <div className="flex flex-none flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ meta, children, aside }: { meta?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        {meta && <span className="t-meta text-muted-foreground">{meta}</span>}
        <h2 className="t-title">{children}</h2>
      </div>
      {aside}
    </div>
  );
}

export function Text({ children, muted = false, className = "" }: { children: ReactNode; muted?: boolean; className?: string }) {
  return <p className={`t-body ${muted ? "text-muted-foreground" : ""} ${className}`}>{children}</p>;
}

export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-rule ${className}`} />;
}

/** Errors are ink with a seal underline, never red text. */
export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="t-ui text-ink underline decoration-seal underline-offset-4">
      {children}
    </p>
  );
}

/** A label and a figure. Used sparingly; never a streak. */
export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="t-meta text-muted-foreground">{label}</span>
      <span className="t-figure text-[40px] text-ink">{value}</span>
      {note && <span className="t-ui text-muted-foreground">{note}</span>}
    </div>
  );
}

/** Two digits for section numbers: 01, 02, 03. */
export function sectionNumber(n: number): string {
  return String(n).padStart(2, "0");
}
