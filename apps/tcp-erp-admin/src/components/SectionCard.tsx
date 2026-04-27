import { Card } from 'antd';
import type { ReactNode } from 'react';

type SectionCardProps = {
  title?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function SectionCard({ title, extra, children, className }: SectionCardProps) {
  return (
    <Card className={`qf-card ${className ?? ''}`} title={title} extra={extra}>
      {children}
    </Card>
  );
}
