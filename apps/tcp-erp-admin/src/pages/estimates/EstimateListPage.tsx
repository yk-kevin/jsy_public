import { ExportOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, DatePicker, Dropdown, Form, Select, Space, Table, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KpiCard } from '../../components/KpiCard';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function EstimateListPage() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData>();

  useEffect(() => {
    void Promise.all([platformClient.listCases(), platformClient.getDashboard()])
      .then(([loadedCases, loadedDashboard]) => {
        setCases(loadedCases);
        setDashboard(loadedDashboard);
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'));
  }, []);

  const customerOptions = useMemo(
    () => Array.from(new Set(cases.map((item) => item.customerName))).map((value) => ({ value })),
    [cases]
  );
  const columns = [
    { title: '案件番号', dataIndex: 'caseNo', render: (id: string) => <Link to={`/estimates/${id}/calculation`}>{id}</Link> },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    { title: '数量候補', dataIndex: 'expectedQuantity', render: (value?: number) => value?.toLocaleString() ?? '-' },
    { title: '概算版数', render: () => '現行' },
    { title: 'ステータス', dataIndex: 'statusLabel', render: (status: string) => <StatusTag status={status} /> },
    { title: '更新日', dataIndex: 'updatedAt', render: (value?: string) => value?.slice(0, 10) ?? '-' },
    { title: '担当', render: () => '山田 太郎' },
    {
      title: 'アクション',
      render: (_: unknown, record: CaseSummary) => (
        <Dropdown menu={{ items: [{ key: 'open', label: '詳細を開く' }, { key: 'copy', label: '複製' }] }}>
          <Button icon={<MoreOutlined />} onClick={() => navigate(`/estimates/${record.caseNo}/calculation`)} />
        </Dropdown>
      )
    }
  ];

  return (
    <div className="page">
      <PageHeader
        title="案件・見積一覧"
        breadcrumb={['QuoteFlow', '見積案件', '見積案件一覧']}
        actions={
          <>
            <Button icon={<ExportOutlined />}>エクスポート</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件作成</Button>
          </>
        }
      />
      <div className="four-grid">
        {(dashboard?.kpis ?? []).slice(0, 4).map((item) => <KpiCard key={item.title} title={item.title} value={item.value} />)}
      </div>
      <Card className="qf-card filter-card">
        <Form layout="inline">
          <Form.Item label="ステータス"><Select style={{ width: 150 }} options={['概算待ち', '校正中', '最終見積待ち'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item label="顧客"><Select style={{ width: 180 }} options={customerOptions} /></Form.Item>
          <Form.Item label="納期"><DatePicker /></Form.Item>
          <Form.Item label="営業担当"><Select style={{ width: 150 }} options={[{ value: '山田 太郎' }, { value: '佐藤 花子' }]} /></Form.Item>
          <Space><Button>フィルター追加</Button><Button>リセット</Button></Space>
        </Form>
      </Card>
      <div className="two-column">
        <Table rowKey="caseId" className="qf-card" columns={columns} dataSource={cases} pagination={false} />
        <Card className="qf-card" title="最近のアクティビティ">
          {(dashboard?.activities ?? []).map((item) => <p key={`${item.occurredAt}-${item.action}`}><strong>{item.occurredAt}</strong> {item.action}</p>)}
        </Card>
      </div>
    </div>
  );
}
