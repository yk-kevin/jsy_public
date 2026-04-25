import type { PropsWithChildren, ReactNode } from 'react';
import { CASE_STATUSES, type CaseStatus } from '@tcp/shared';

export function AppShell({
  title,
  eyebrow,
  children,
  actions
}: PropsWithChildren<{ title: string; eyebrow: string; actions?: ReactNode }>) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
        </div>
        <div className="header-actions">{actions}</div>
      </header>
      <main>{children}</main>
    </div>
  );
}

export function Button({
  children,
  variant = 'primary'
}: PropsWithChildren<{ variant?: 'primary' | 'secondary' }>) {
  return <button className={`button button-${variant}`}>{children}</button>;
}

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <span className="status-badge">{CASE_STATUSES[status]}</span>;
}
