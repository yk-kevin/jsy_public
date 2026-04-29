import { Card, Space, Timeline } from 'antd';
import type { ReactNode } from 'react';
import { StatusTag } from './StatusTag';

export function ActionStatusPanel({
  title,
  status,
  nextAction,
  owner,
  actions,
  history
}: {
  title: string;
  status: string;
  nextAction: string;
  owner?: string;
  actions?: ReactNode;
  history?: Array<{ time: string; content: string; done?: boolean }>;
}) {
  return (
    <Card className="qf-card action-status-card" title={title}>
      <div className="action-status-summary">
        <StatusTag status={status} />
        <div>
          <span>次の対応</span>
          <strong>{nextAction}</strong>
        </div>
        <div>
          <span>担当</span>
          <strong>{owner || '—'}</strong>
        </div>
      </div>
      {actions ? <Space wrap className="action-status-actions">{actions}</Space> : null}
      {history?.length ? (
        <Timeline
          items={history.map((item) => ({
            color: item.done ? 'green' : 'blue',
            children: `${item.time} ${item.content}`
          }))}
        />
      ) : null}
    </Card>
  );
}
