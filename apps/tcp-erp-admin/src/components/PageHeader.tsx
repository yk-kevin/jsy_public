import { Breadcrumb, Space, Typography } from 'antd';
import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  breadcrumb: string[];
  actions?: ReactNode;
};

export function PageHeader({ title, breadcrumb, actions }: PageHeaderProps) {
  const items = breadcrumb.map((title) => ({ title: title === 'QuoteFlow' ? 'TCP SalesOne' : title }));

  return (
    <div className="page-header">
      <div>
        <Breadcrumb items={items} />
        <Typography.Title level={2}>{title}</Typography.Title>
      </div>
      {actions ? <Space wrap>{actions}</Space> : null}
    </div>
  );
}
