import { Table } from 'antd';
import type { TableProps } from 'antd';

export function ResponsiveTable<T extends object>(props: TableProps<T>) {
  return (
    <Table<T>
      size="small"
      pagination={props.pagination ?? false}
      {...props}
      className={`qf-card mobile-table ${props.className ?? ''}`}
      scroll={props.scroll ?? { x: 'max-content' }}
    />
  );
}
