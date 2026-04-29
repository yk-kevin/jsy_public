import { Card, Space } from 'antd';
import type { ReactNode } from 'react';
import { StatusTag } from './StatusTag';

type EntityCardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  status?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
};

export function EntityCard({ title, subtitle, status, meta, actions, children }: EntityCardProps) {
  return (
    <Card className="qf-card entity-card">
      <div className="entity-card-top">
        <div>
          <strong>{title}</strong>
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
        <StatusTag status={status} />
      </div>
      {meta ? <div className="entity-card-meta">{meta}</div> : null}
      {children ? <div className="entity-card-body">{children}</div> : null}
      {actions ? <Space className="entity-card-actions" wrap>{actions}</Space> : null}
    </Card>
  );
}
