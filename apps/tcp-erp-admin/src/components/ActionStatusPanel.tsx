import { CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { Card, Space, Timeline, Typography } from 'antd';
import type { ReactNode } from 'react';
import { StatusTag } from './StatusTag';

type ActionStatusPanelProps = {
  title: string;
  status: string;
  nextAction: string;
  owner: string;
  actions?: ReactNode;
  history: Array<{
    time: string;
    content: string;
    done?: boolean;
  }>;
};

export function ActionStatusPanel({ title, status, nextAction, owner, actions, history }: ActionStatusPanelProps) {
  return (
    <Card className="qf-card action-status-panel" title={title} extra={<StatusTag status={status} />}>
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <div className="status-summary">
          <div>
            <span>次のアクション</span>
            <strong>{nextAction}</strong>
          </div>
          <div>
            <span>担当</span>
            <strong>{owner}</strong>
          </div>
        </div>
        {actions ? <div className="inline-actions">{actions}</div> : null}
        <Typography.Text type="secondary">最近のアクション</Typography.Text>
        <Timeline
          items={history.map((item) => ({
            color: item.done ? 'green' : 'blue',
            icon: item.done ? <CheckCircleOutlined /> : <ClockCircleOutlined />,
            content: `${item.time} ${item.content}`
          }))}
        />
      </Space>
    </Card>
  );
}
