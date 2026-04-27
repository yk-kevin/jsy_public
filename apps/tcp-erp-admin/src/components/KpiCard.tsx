import { Card, Statistic } from 'antd';
import type { ReactNode } from 'react';

type KpiCardProps = {
  title: string;
  value: string | number;
  suffix?: ReactNode;
};

export function KpiCard({ title, value, suffix }: KpiCardProps) {
  return (
    <Card className="qf-card" size="small">
      <Statistic title={title} value={value} suffix={suffix} />
    </Card>
  );
}
