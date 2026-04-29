import { MoreOutlined } from '@ant-design/icons';
import type { ProofListItem } from '@tcp/api-client';
import { Button, Card, DatePicker, Select, Space, Table, message } from 'antd';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function ProofListPage() {
  const navigate = useNavigate();
  const [proofs, setProofs] = useState<ProofListItem[]>([]);

  useEffect(() => {
    void platformClient
      .listProofs()
      .then((items) => setProofs(Array.isArray(items) ? items : []))
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼一覧の取得に失敗しました'));
  }, []);

  const columns = [
    { title: '校正依頼番号', dataIndex: 'proofNo', render: (id: string) => <Link to={`/proofs/${id}`}>{id}</Link> },
    { title: '案件番号', dataIndex: 'caseNo' },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    {
      title: '校正回数',
      render: (_: unknown, record: ProofListItem) =>
        record.reproofCount && record.reproofCount > 0 ? `再校正 ${record.reproofCount}件` : record.roundNo ? `第${record.roundNo}回` : '未校正'
    },
    { title: '希望納期', dataIndex: 'plannedDeliveryDate' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
    { title: '営業担当', render: () => '—' },
    { title: '制版担当', dataIndex: 'assigneeName' },
    { title: '工場', dataIndex: 'factoryName' },
    { title: 'アクション', render: (_: unknown, record: ProofListItem) => <Button icon={<MoreOutlined />} onClick={() => navigate(`/proofs/${record.proofNo}`)} /> }
  ];

  return (
    <div className="page">
      <PageHeader title="校正依頼一覧" breadcrumb={['QuoteFlow', '校正依頼', '校正依頼一覧']} />
      <Card className="qf-card filter-card">
        <Space wrap>
          <Select placeholder="ステータス" style={{ width: 170 }} options={['営業作成中', '制版依頼済み', '制版中', '工場共有済み', '工場制作中', '校正品完成', '営業受入済み', '顧客確認中', '再校正', '完了'].map((value) => ({ value }))} />
          <Select placeholder="校正回数" style={{ width: 140 }} options={[{ value: '第1回' }, { value: '第2回' }]} />
          <Select placeholder="制版担当" style={{ width: 150 }} options={[]} />
          <Select placeholder="工場" style={{ width: 180 }} options={[{ value: '東京第一工場' }, { value: '外包・横浜印刷' }]} />
          <DatePicker placeholder="希望納期" />
          <Button>リセット</Button>
        </Space>
      </Card>
      <Table rowKey="proofRequestId" className="qf-card" columns={columns} dataSource={proofs} scroll={{ x: 1300 }} />
    </div>
  );
}
