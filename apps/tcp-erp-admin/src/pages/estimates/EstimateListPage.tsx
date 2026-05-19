import { ExportOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { CaseListFilters, DashboardData, PlatformUser } from '@tcp/api-client';
import { CASE_QUOTE_STATUSES, type CaseQuoteStatus, type CaseSummary } from '@tcp/shared';
import { Button, Card, DatePicker, Dropdown, Form, Select, Space, Table, message } from 'antd';
import type { Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { hasRole } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { loadSession, platformClient } from '../../services/platformClient';

type EstimateFilters = CaseListFilters & {
  deliveryRange?: [string, string];
};

const REPRINT_SOURCE_STATUSES = new Set([
  'PRODUCTION_COMPLETED',
  'SHIPPED',
  'RECEIVED',
  'WAITING_FINAL_ESTIMATE',
  'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK',
  'CUSTOMER_ORDER_NOT_RECEIVED',
  'SALES_DATA_NOT_IMPORTED',
  'WAITING_PURCHASE_POSTING',
  'POSTED',
  'COMPLETED'
]);

function storageKey() {
  return `salesone.estimateFilters.${loadSession()?.user?.loginId ?? 'guest'}`;
}

function loadStoredFilters(): EstimateFilters {
  try {
    return JSON.parse(window.sessionStorage.getItem(storageKey()) ?? '{}') as EstimateFilters;
  } catch {
    return {};
  }
}

export function EstimateListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData>();
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const quoteStatusOptions = Object.entries(CASE_QUOTE_STATUSES).map(([value, label]) => ({ value: value as CaseQuoteStatus, label }));
  const [filters, setFilters] = useState<EstimateFilters>(() => ({
    ...loadStoredFilters(),
    statusGroup: undefined,
    quoteStatus: (searchParams.get('quoteStatus') as CaseQuoteStatus | null) ?? loadStoredFilters().quoteStatus
  }));
  const [deliveryRange, setDeliveryRange] = useState<[Dayjs, Dayjs] | null>(null);
  const currentUser = loadSession()?.user;
  const canSearchSalesOwner = hasRole(currentUser, ['ADMIN', 'SALES_MANAGER']);

  async function loadCases(nextFilters = filters) {
    const deliveryStart = nextFilters.deliveryRange?.[0];
    const deliveryEnd = nextFilters.deliveryRange?.[1];
    const { deliveryRange: _deliveryRange, statusGroup: _statusGroup, ...rest } = nextFilters;
    await platformClient
      .listCases({ ...rest, deliveryStart, deliveryEnd })
      .then((items) => setCases(Array.isArray(items) ? items : []))
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'));
  }

  useEffect(() => {
    const initialQuoteStatus = searchParams.get('quoteStatus') as CaseQuoteStatus | null;
    const initialFilters = {
      ...filters,
      statusGroup: undefined,
      ...(initialQuoteStatus ? { quoteStatus: initialQuoteStatus } : {})
    };
    setFilters(initialFilters);
    void loadCases(initialFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!canSearchSalesOwner) {
      return;
    }
    void platformClient
      .listPlatformUsers()
      .then(setUsers)
      .catch(() => setUsers([]));
  }, [canSearchSalesOwner]);

  useEffect(() => {
    void platformClient
      .getDashboard()
      .then(setDashboard)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : 'サマリー取得に失敗しました'));
  }, []);

  function updateFilter<K extends keyof EstimateFilters>(key: K, value: EstimateFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function applySearch() {
    const normalized = {
      ...filters,
      deliveryRange: deliveryRange?.[0] && deliveryRange[1] ? [deliveryRange[0].format('YYYY-MM-DD'), deliveryRange[1].format('YYYY-MM-DD')] as [string, string] : undefined,
      salesUserId: canSearchSalesOwner ? filters.salesUserId : undefined
    };
    setFilters(normalized);
    window.sessionStorage.setItem(storageKey(), JSON.stringify(normalized));
    await loadCases(normalized);
  }

  const customerOptions = useMemo(
    () => Array.from(new Set(cases.map((item) => item.customerName))).map((value) => ({ value, label: value })),
    [cases]
  );
  const caseOptions = useMemo(
    () => cases.map((item) => ({ value: item.caseNo, label: item.caseNo })),
    [cases]
  );
  async function copyCase(record: CaseSummary) {
    try {
      const copied = await platformClient.copyCase(record.caseId);
      message.success('案件を複製しました');
      navigate(`/estimates/${encodeURIComponent(copied.caseNo)}/edit`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '案件複製に失敗しました');
    }
  }

  async function createReprintCase(record: CaseSummary) {
    try {
      const created = await platformClient.createReprintCase(record.caseId);
      message.success('再版案件を作成しました');
      navigate(`/production/${encodeURIComponent(created.caseNo)}/instruction`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '再版案件の作成に失敗しました');
    }
  }

  const columns = [
    { title: '案件番号', dataIndex: 'caseNo', render: (id: string) => <Link to={`/estimates/${id}/calculation`}>{id}</Link> },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    { title: '数量候補', dataIndex: 'expectedQuantity', render: (value?: number) => value?.toLocaleString() ?? '-' },
    {
      title: '見積ラウンド',
      render: (_: unknown, record: CaseSummary) =>
        record.quoteRoundNo
          ? record.quoteRoundNo === 1 ? '初回見積' : `第${record.quoteRoundNo}回見積`
          : '-'
    },
    { title: '案件状態', dataIndex: 'quoteStatusLabel', render: (status?: string) => status ? <StatusTag status={status} /> : '-' },
    { title: '更新日', dataIndex: 'updatedAt', render: (value?: string) => value?.slice(0, 10) ?? '-' },
    ...(canSearchSalesOwner ? [{ title: '担当', dataIndex: 'salesUserName', render: (value?: string) => value ?? '—' }] : []),
    {
      title: 'アクション',
      render: (_: unknown, record: CaseSummary) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'open', label: '詳細を開く' },
              { key: 'edit', label: '案件更新' },
              { key: 'copy', label: '複製' },
              { key: 'reprint', label: '再版作成', disabled: !REPRINT_SOURCE_STATUSES.has(record.status) }
            ],
            onClick: ({ key }) => {
              if (key === 'copy') void copyCase(record);
              if (key === 'reprint') void createReprintCase(record);
              if (key === 'edit') navigate(`/estimates/${encodeURIComponent(record.caseNo)}/edit`);
              if (key === 'open') navigate(`/estimates/${encodeURIComponent(record.caseNo)}/calculation`);
            }
          }}
        >
          <Button icon={<MoreOutlined />} />
        </Dropdown>
      )
    }
  ];

  return (
    <div className="page">
      <PageHeader
        title="見積案件一覧"
        breadcrumb={['QuoteFlow', '見積案件管理', '見積案件一覧']}
        actions={
          <>
            <Button icon={<ExportOutlined />}>エクスポート</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規見積案件</Button>
          </>
        }
      />
      <Card className="qf-card filter-card">
        <Form layout="inline">
          <Form.Item label="案件状態">
            <Select
              allowClear
              style={{ width: 180 }}
              options={quoteStatusOptions}
              value={filters.quoteStatus}
              onChange={(value?: CaseQuoteStatus) => {
                setFilters((current) => ({ ...current, quoteStatus: value, statusGroup: undefined }));
                const next = new URLSearchParams(searchParams);
                if (value) {
                  next.set('quoteStatus', value);
                } else {
                  next.delete('quoteStatus');
                }
                next.delete('statusGroup');
                setSearchParams(next);
              }}
            />
          </Form.Item>
          <Form.Item label="案件ID">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 160 }}
              options={caseOptions}
              value={filters.caseNo}
              onChange={(value?: string) => updateFilter('caseNo', value)}
            />
          </Form.Item>
          <Form.Item label="顧客">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 180 }}
              options={customerOptions}
              value={filters.customer}
              onChange={(value?: string) => updateFilter('customer', value)}
            />
          </Form.Item>
          <Form.Item label="納期">
            <DatePicker.RangePicker
              style={{ width: 240 }}
              value={deliveryRange}
              onChange={(value) => setDeliveryRange(value?.[0] && value[1] ? [value[0], value[1]] : null)}
            />
          </Form.Item>
          {canSearchSalesOwner ? (
            <Form.Item label="営業担当">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                style={{ width: 170 }}
                value={filters.salesUserId}
                options={users
                  .filter((user) => ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(user.roleCode))
                  .map((user) => ({ value: user.userId, label: `${user.displayName} / ${user.roleName ?? user.roleCode}` }))}
                onChange={(value?: number) => updateFilter('salesUserId', value)}
              />
            </Form.Item>
          ) : null}
          <Space>
            <Button type="primary" onClick={() => void applySearch()}>検索</Button>
            <Button
              onClick={() => {
                setSearchParams({});
                setFilters({});
                setDeliveryRange(null);
                window.sessionStorage.removeItem(storageKey());
                void loadCases({});
              }}
            >
              リセット
            </Button>
          </Space>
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
