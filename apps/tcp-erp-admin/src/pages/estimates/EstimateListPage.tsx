import { ExportOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { CaseListFilters, DashboardData, PlatformUser } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, DatePicker, Dropdown, Form, Select, Space, Table, message } from 'antd';
import type { Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { hasRole } from '../../auth/permissions';
import { KpiCard } from '../../components/KpiCard';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { loadSession, platformClient } from '../../services/platformClient';

type EstimateFilters = CaseListFilters & {
  deliveryRange?: [string, string];
};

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
  const [filters, setFilters] = useState<EstimateFilters>(() => ({
    ...loadStoredFilters(),
    statusGroup: searchParams.get('statusGroup') ?? loadStoredFilters().statusGroup
  }));
  const [deliveryRange, setDeliveryRange] = useState<[Dayjs, Dayjs] | null>(null);
  const currentUser = loadSession()?.user;
  const canSearchSalesOwner = hasRole(currentUser, ['ADMIN', 'SALES_MANAGER']);

  async function loadCases(nextFilters = filters) {
    const deliveryStart = nextFilters.deliveryRange?.[0];
    const deliveryEnd = nextFilters.deliveryRange?.[1];
    const { deliveryRange: _deliveryRange, ...rest } = nextFilters;
    await platformClient
      .listCases({ ...rest, deliveryStart, deliveryEnd })
      .then((items) => setCases(Array.isArray(items) ? items : []))
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'));
  }

  useEffect(() => {
    const initialStatusGroup = searchParams.get('statusGroup');
    const initialFilters = initialStatusGroup ? { ...filters, statusGroup: initialStatusGroup } : filters;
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

  function updateQuery(key: string, value?: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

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
  const statusGroupOptions = [
    { value: 'inProgress', label: '進行中案件' },
    { value: 'estimatePending', label: '概算待ち' },
    { value: 'proofing', label: '校正中' },
    { value: 'finalEstimatePending', label: '最終見積待ち' },
    { value: 'customerOrderPending', label: '顧客発注書未受領' },
    { value: 'salesDataPending', label: '売上データ未取込' }
  ];
  async function copyCase(record: CaseSummary) {
    try {
      const copied = await platformClient.copyCase(record.caseId);
      message.success('案件を複製しました');
      navigate(`/estimates/${encodeURIComponent(copied.caseNo)}/edit`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '案件複製に失敗しました');
    }
  }

  const columns = [
    { title: '案件番号', dataIndex: 'caseNo', render: (id: string) => <Link to={`/estimates/${id}/calculation`}>{id}</Link> },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    { title: '数量候補', dataIndex: 'expectedQuantity', render: (value?: number) => value?.toLocaleString() ?? '-' },
    {
      title: '概算版数',
      render: (_: unknown, record: CaseSummary) =>
        record.currentQuoteVersionNo ? `${record.currentQuoteVersionNo}${record.quoteVersionCount ? ` / ${record.quoteVersionCount}版` : ''}` : '未作成'
    },
    { title: 'ステータス', dataIndex: 'statusLabel', render: (status: string) => <StatusTag status={status} /> },
    { title: '更新日', dataIndex: 'updatedAt', render: (value?: string) => value?.slice(0, 10) ?? '-' },
    ...(canSearchSalesOwner ? [{ title: '担当', dataIndex: 'salesUserName', render: (value?: string) => value ?? '—' }] : []),
    {
      title: 'アクション',
      render: (_: unknown, record: CaseSummary) => (
        <Dropdown
          menu={{
            items: [
              { key: 'open', label: '詳細を開く' },
              { key: 'edit', label: '案件更新' },
              { key: 'copy', label: '複製' }
            ],
            onClick: ({ key }) => {
              if (key === 'copy') void copyCase(record);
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
              value={filters.statusGroup}
              onChange={(value?: string) => {
                updateFilter('statusGroup', value);
                updateQuery('statusGroup', value);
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
