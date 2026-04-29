import { Descriptions } from 'antd';
import type { ReactNode } from 'react';

export type DataRow = {
  label: ReactNode;
  value: ReactNode;
};

export function DataRows({ rows }: { rows: DataRow[] }) {
  return (
    <Descriptions column={1} size="small" className="mobile-data-rows">
      {rows.map((row, index) => (
        <Descriptions.Item key={`${String(row.label)}-${index}`} label={row.label}>
          {row.value ?? '—'}
        </Descriptions.Item>
      ))}
    </Descriptions>
  );
}
