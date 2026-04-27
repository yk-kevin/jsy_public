import { Tag } from 'antd';

const statusColor: Record<string, string> = {
  進行中: 'blue',
  概算待ち: 'orange',
  校正中: 'green',
  最終見積待ち: 'purple',
  完了: 'green',
  未取込: 'blue',
  取込済み: 'green',
  取込失敗: 'red',
  失敗: 'red',
  未着手: 'default',
  受領済み: 'green',
  未受領: 'orange',
  制版依頼済み: 'blue',
  工場制作中: 'cyan',
  顧客確認中: 'purple',
  再校正: 'orange'
};

type StatusTagProps = {
  status: string;
};

export function StatusTag({ status }: StatusTagProps) {
  return <Tag color={statusColor[status] ?? 'default'}>{status}</Tag>;
}
