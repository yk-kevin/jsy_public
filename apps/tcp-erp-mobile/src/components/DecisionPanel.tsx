import { Card, Radio, Space } from 'antd';
import type { ReactNode } from 'react';

type DecisionOption = {
  label: string;
  value: string;
  description?: string;
};

export function DecisionPanel({
  title,
  value,
  options,
  onChange,
  children
}: {
  title: string;
  value: string;
  options: DecisionOption[];
  onChange: (value: string) => void;
  children?: ReactNode;
}) {
  return (
    <Card className="qf-card decision-panel" title={title}>
      <Radio.Group value={value} onChange={(event) => onChange(event.target.value)}>
        <Space orientation="vertical">
          {options.map((option) => (
            <Radio key={option.value} value={option.value}>
              <strong>{option.label}</strong>
              {option.description ? <span className="decision-description">{option.description}</span> : null}
            </Radio>
          ))}
        </Space>
      </Radio.Group>
      {children ? <div className="decision-extra">{children}</div> : null}
    </Card>
  );
}
