import { Card, Radio, Space, Typography } from 'antd';
import type { ReactNode } from 'react';

export type DecisionOption = {
  label: string;
  value: string;
  description: string;
};

type DecisionPanelProps = {
  title: string;
  value: string;
  options: DecisionOption[];
  onChange: (value: string) => void;
  children?: ReactNode;
};

export function DecisionPanel({ title, value, options, onChange, children }: DecisionPanelProps) {
  return (
    <Card className="qf-card decision-panel" title={title}>
      <Radio.Group value={value} onChange={(event) => onChange(event.target.value)}>
        <Space orientation="vertical" size={10}>
          {options.map((option) => (
            <Radio key={option.value} value={option.value}>
              <strong>{option.label}</strong>
              <Typography.Text type="secondary"> / {option.description}</Typography.Text>
            </Radio>
          ))}
        </Space>
      </Radio.Group>
      {children ? <div className="decision-extra">{children}</div> : null}
    </Card>
  );
}
