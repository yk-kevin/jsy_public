import { Tag } from 'antd';

function statusColor(status?: string) {
  if (!status) {
    return 'default';
  }
  if (/(完了|済み|校了|OK|確認|success|saved|ACTIVE)/i.test(status)) {
    return 'success';
  }
  if (/(待ち|未|保留|承認|確認中|warning|DRAFT)/i.test(status)) {
    return 'warning';
  }
  if (/(失注|キャンセル|NG|エラー|error|拒否)/i.test(status)) {
    return 'error';
  }
  if (/(生産|制版|処理|進行|取込|共有|送信)/i.test(status)) {
    return 'processing';
  }
  return 'default';
}

export function StatusTag({ status }: { status?: string }) {
  return <Tag color={statusColor(status)}>{status || '—'}</Tag>;
}
