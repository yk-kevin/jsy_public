import { Breadcrumb, Space, Typography } from 'antd';
import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  breadcrumb: string[];
  actions?: ReactNode;
  sticky?: boolean;
  actionsPlacement?: 'top' | 'title';
};

export function PageHeader({ title, breadcrumb, actions, sticky = false, actionsPlacement = 'top' }: PageHeaderProps) {
  const items = breadcrumb.map((title) => ({ title: title === 'QuoteFlow' ? 'TCP SalesOne' : title }));
  const className = [
    'page-header',
    sticky ? 'page-header-sticky' : undefined,
    actionsPlacement === 'title' ? 'page-header-title-actions' : undefined
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className}>
      <div>
        <Breadcrumb items={items} />
        <Typography.Title level={2}>{title}</Typography.Title>
      </div>
      {actions ? <div className="page-header-actions"><Space wrap>{actions}</Space></div> : null}
    </div>
  );
}
