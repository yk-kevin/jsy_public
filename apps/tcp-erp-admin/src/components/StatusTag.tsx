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
  未進行: 'default',
  已完结: 'green',
  已完成: 'green',
  待概算核价: 'orange',
  概算报价待审批: 'orange',
  概算报价待客户确认: 'blue',
  待最終見積: 'purple',
  最終見積待客户反馈登记: 'purple',
  顧客発注書未受领: 'orange',
  売上数据未取込: 'blue',
  待下版: 'blue',
  已下版: 'green',
  '已下版/BOM已锁定': 'green',
  生産連絡済み: 'blue',
  生产中: 'cyan',
  生産完了: 'green',
  已出荷: 'green',
  已入荷: 'green',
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
