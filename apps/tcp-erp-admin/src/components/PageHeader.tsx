import { Breadcrumb, Space, Typography } from 'antd';
import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  breadcrumb: string[];
  actions?: ReactNode;
};

export function PageHeader({ title, breadcrumb, actions }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div>
        <Breadcrumb items={breadcrumb.map((title) => ({ title }))} />
        <Typography.Title level={2}>{title}</Typography.Title>
      </div>
      {actions ? <Space wrap>{actions}</Space> : null}
    </div>
  );
}
