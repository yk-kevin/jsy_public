import { Card, Statistic } from 'antd';
import type { ReactNode } from 'react';

type KpiCardProps = {
  title: string;
  value: string | number;
  suffix?: ReactNode;
  onClick?: () => void;
};

export function KpiCard({ title, value, suffix, onClick }: KpiCardProps) {
  return (
    <Card
      className={`qf-card${onClick ? ' kpi-card-clickable' : ''}`}
      size="small"
      onClick={onClick}
      hoverable={Boolean(onClick)}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (!onClick || (event.key !== 'Enter' && event.key !== ' ')) {
          return;
        }
        event.preventDefault();
        onClick();
      }}
    >
      <Statistic title={title} value={value} suffix={suffix} />
    </Card>
  );
}
