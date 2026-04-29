import { ExportOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, DatePicker, Dropdown, Form, Select, Space, Table, message } from 'antd';
import type { Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KpiCard } from '../../components/KpiCard';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function EstimateListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData>();
  const [deliveryRange, setDeliveryRange] = useState<[Dayjs, Dayjs] | null>(null);

  useEffect(() => {
    void platformClient
      .listCases()
      .then(setCases)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'));
  }, []);

  useEffect(() => {
    void platformClient
      .getDashboard()
      .then(setDashboard)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : 'サマリー取得に失敗しました'));
  }, []);

  function updateQuery(key: string, value?: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  const customerOptions = useMemo(
    () => Array.from(new Set(cases.map((item) => item.customerName))).map((value) => ({ value, label: value })),
    [cases]
  );
  const caseOptions = useMemo(
    () => cases.map((item) => ({ value: item.caseNo, label: item.caseNo })),
    [cases]
  );
  const statusGroupOptions = [
    { value: 'inProgress', label: '進行中案件' },
    { value: 'estimatePending', label: '概算待ち' },
    { value: 'proofing', label: '校正中' },
    { value: 'finalEstimatePending', label: '最終見積待ち' },
    { value: 'customerOrderPending', label: '顧客発注書未受領' },
    { value: 'salesDataPending', label: '売上データ未取込' }
  ];
  const filteredCases = useMemo(() => {
    const statusGroup = searchParams.get('statusGroup');
    const caseNo = searchParams.get('caseNo');
    const customer = searchParams.get('customer');
    const deliveryStart = deliveryRange?.[0]?.format('YYYY-MM-DD');
    const deliveryEnd = deliveryRange?.[1]?.format('YYYY-MM-DD');
    return cases.filter((item) => {
      const status = String(item.status);
      const matchesStatus =
        !statusGroup ||
        (statusGroup === 'inProgress' && !['COMPLETED', 'LOST_OR_CANCELLED'].includes(status)) ||
        (statusGroup === 'estimatePending' && ['WAITING_ESTIMATE', 'ESTIMATE_PENDING_APPROVAL'].includes(status)) ||
        (statusGroup === 'proofing' && (status.includes('PROOF') || status.includes('PLATEMAKING'))) ||
        (statusGroup === 'finalEstimatePending' && ['WAITING_FINAL_ESTIMATE', 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK'].includes(status)) ||
        (statusGroup === 'customerOrderPending' && status === 'CUSTOMER_ORDER_NOT_RECEIVED') ||
        (statusGroup === 'salesDataPending' && status === 'SALES_DATA_NOT_IMPORTED');
      const matchesCase = !caseNo || item.caseNo === caseNo;
      const matchesCustomer = !customer || item.customerName === customer;
      const itemStart = item.expectedDeliveryStartDate ?? item.expectedDeliveryDate;
      const itemEnd = item.expectedDeliveryEndDate ?? item.expectedDeliveryDate ?? itemStart;
      const matchesDelivery = !deliveryStart || !deliveryEnd || !itemStart || !itemEnd || (itemStart <= deliveryEnd && itemEnd >= deliveryStart);
      return matchesStatus && matchesCase && matchesCustomer && matchesDelivery;
    });
  }, [cases, deliveryRange, searchParams]);

  const columns = [
    { title: '案件番号', dataIndex: 'caseNo', render: (id: string) => <Link to={`/estimates/${id}/calculation`}>{id}</Link> },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    { title: '数量候補', dataIndex: 'expectedQuantity', render: (value?: number) => value?.toLocaleString() ?? '-' },
    { title: '概算版数', render: () => '現行' },
    { title: 'ステータス', dataIndex: 'statusLabel', render: (status: string) => <StatusTag status={status} /> },
    { title: '更新日', dataIndex: 'updatedAt', render: (value?: string) => value?.slice(0, 10) ?? '-' },
    { title: '担当', render: () => '—' },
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
        title="見積案件一覧"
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
          <Form.Item label="ステータス">
            <Select
              allowClear
              style={{ width: 180 }}
              options={statusGroupOptions}
              value={searchParams.get('statusGroup') ?? undefined}
              onChange={(value?: string) => updateQuery('statusGroup', value)}
            />
          </Form.Item>
          <Form.Item label="案件ID">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 160 }}
              options={caseOptions}
              value={searchParams.get('caseNo') ?? undefined}
              onChange={(value?: string) => updateQuery('caseNo', value)}
            />
          </Form.Item>
          <Form.Item label="顧客">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 180 }}
              options={customerOptions}
              value={searchParams.get('customer') ?? undefined}
              onChange={(value?: string) => updateQuery('customer', value)}
            />
          </Form.Item>
          <Form.Item label="納期">
            <DatePicker.RangePicker
              style={{ width: 240 }}
              value={deliveryRange}
              onChange={(value) => setDeliveryRange(value?.[0] && value[1] ? [value[0], value[1]] : null)}
            />
          </Form.Item>
          <Form.Item label="営業担当"><Select style={{ width: 150 }} options={[]} /></Form.Item>
          <Space><Button>フィルター追加</Button><Button onClick={() => { setSearchParams({}); setDeliveryRange(null); }}>リセット</Button></Space>
        </Form>
      </Card>
      <div className="two-column">
        <Table rowKey="caseId" className="qf-card" columns={columns} dataSource={filteredCases} pagination={false} />
        <Card className="qf-card" title="最近のアクティビティ">
          {(dashboard?.activities ?? []).map((item) => <p key={`${item.occurredAt}-${item.action}`}><strong>{item.occurredAt}</strong> {item.action}</p>)}
        </Card>
      </div>
    </div>
  );
}
