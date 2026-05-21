import { ExportOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { CaseListFilters, CreateReprintCaseInput, DashboardData, PlatformUser, ProductionDeliveryPackage, ProductionSkuItem } from '@tcp/api-client';
import { CASE_QUOTE_STATUSES, type CaseQuoteStatus, type CaseSummary } from '@tcp/shared';
import { Alert, Button, Card, DatePicker, Dropdown, Form, Modal, Radio, Select, Space, Table, message } from 'antd';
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

type ReprintType = 'FULL' | 'PARTIAL';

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
  const [salesUsersLoadFailed, setSalesUsersLoadFailed] = useState(false);
  const [reprintSource, setReprintSource] = useState<CaseSummary>();
  const [reprintPackage, setReprintPackage] = useState<ProductionDeliveryPackage>();
  const [reprintType, setReprintType] = useState<ReprintType>('FULL');
  const [selectedSkuIds, setSelectedSkuIds] = useState<number[]>([]);
  const [selectedSalesUserId, setSelectedSalesUserId] = useState<number>();
  const [reprintLoading, setReprintLoading] = useState(false);
  const [reprintSubmitting, setReprintSubmitting] = useState(false);
  const quoteStatusOptions = Object.entries(CASE_QUOTE_STATUSES).map(([value, label]) => ({ value: value as CaseQuoteStatus, label }));
  const [filters, setFilters] = useState<EstimateFilters>(() => ({
    ...loadStoredFilters(),
    statusGroup: undefined,
    quoteStatus: (searchParams.get('quoteStatus') as CaseQuoteStatus | null) ?? loadStoredFilters().quoteStatus
  }));
  const [deliveryRange, setDeliveryRange] = useState<[Dayjs, Dayjs] | null>(null);
  const currentUser = loadSession()?.user;
  const canSearchSalesOwner = hasRole(currentUser, ['ADMIN', 'SALES_MANAGER']);
  const salesOwnerOptions = useMemo(
    () => users
      .filter((user) => user.status === 'ACTIVE' && ['SALES', 'SALES_MANAGER'].includes(user.roleCode))
      .map((user) => ({ value: user.userId, label: `${user.displayName} / ${user.roleName ?? user.roleCode}` })),
    [users]
  );
  const reprintTargetRows = useMemo(
    () => (reprintPackage?.skuItems ?? []).filter((item) => !item.excludedFromProduction),
    [reprintPackage]
  );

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
      .then((items) => {
        setUsers(items);
        setSalesUsersLoadFailed(false);
      })
      .catch(() => {
        setUsers([]);
        setSalesUsersLoadFailed(true);
      });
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

  function activeSalesUsers(items: PlatformUser[]) {
    return items.filter((user) => user.status === 'ACTIVE' && ['SALES', 'SALES_MANAGER'].includes(user.roleCode));
  }

  async function openReprintModal(record: CaseSummary) {
    setReprintSource(record);
    setReprintPackage(undefined);
    setReprintType('FULL');
    setSelectedSkuIds([]);
    setSelectedSalesUserId(undefined);
    setReprintLoading(true);
    try {
      const [loadedPackage, loadedUsers] = await Promise.all([
        platformClient.getProductionDeliveryPackage(record.caseId),
        canSearchSalesOwner ? platformClient.listPlatformUsers() : Promise.resolve(users)
      ]);
      if (canSearchSalesOwner) {
        setUsers(loadedUsers);
        setSalesUsersLoadFailed(false);
        const candidates = activeSalesUsers(loadedUsers);
        if (candidates.length === 0) {
          throw new Error('選択可能な営業担当がありません。');
        }
        setSelectedSalesUserId(
          record.salesUserId && candidates.some((user) => user.userId === record.salesUserId)
            ? record.salesUserId
            : undefined
        );
      } else {
        setSelectedSalesUserId(currentUser?.userId);
      }
      const targetRows = loadedPackage.skuItems.filter((item) => !item.excludedFromProduction);
      setReprintPackage(loadedPackage);
      setSelectedSkuIds(targetRows.map((item) => item.skuItemId));
    } catch (caught) {
      setReprintSource(undefined);
      message.error(caught instanceof Error ? caught.message : '再版作成情報の取得に失敗しました');
    } finally {
      setReprintLoading(false);
    }
  }

  async function createReprintCase() {
    if (!reprintSource) {
      return;
    }
    if (!selectedSalesUserId) {
      message.error('営業担当を選択してください');
      return;
    }
    if (reprintType === 'PARTIAL' && selectedSkuIds.length === 0) {
      message.error('部分再版では対象柄を1件以上選択してください');
      return;
    }
    const input: CreateReprintCaseInput = {
      reprintType,
      selectedSkuItemIds: reprintType === 'PARTIAL' ? selectedSkuIds : reprintTargetRows.map((item) => item.skuItemId),
      salesUserId: selectedSalesUserId
    };
    setReprintSubmitting(true);
    try {
      const created = await platformClient.createReprintCase(reprintSource.caseId, input);
      message.success('再版案件を作成しました');
      setReprintSource(undefined);
      setReprintPackage(undefined);
      navigate(`/production/${encodeURIComponent(created.caseNo)}/instruction`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '再版案件の作成に失敗しました');
    } finally {
      setReprintSubmitting(false);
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
              if (key === 'reprint') void openReprintModal(record);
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
                options={salesOwnerOptions}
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
      <Modal
        title="再版作成"
        open={Boolean(reprintSource)}
        onCancel={() => {
          if (!reprintSubmitting) {
            setReprintSource(undefined);
            setReprintPackage(undefined);
          }
        }}
        onOk={() => void createReprintCase()}
        confirmLoading={reprintSubmitting}
        okButtonProps={{
          disabled: reprintLoading || salesUsersLoadFailed || !selectedSalesUserId || (reprintType === 'PARTIAL' && selectedSkuIds.length === 0)
        }}
        okText="再版案件を作成"
        cancelText="キャンセル"
        width={780}
      >
        {reprintLoading ? (
          <Alert type="info" showIcon message="再版元の生産資料を読み込んでいます" />
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Alert
              type="info"
              showIcon
              message={`${reprintSource?.caseNo ?? ''} の確認済み資料をコピーして再版案件を作成します。`}
              description="図案本体の変更や新規柄追加は再版では扱いません。必要な場合は校正ルートで別途管理します。"
            />
            <Form layout="vertical">
              <Form.Item label="再版区分" required>
                <Radio.Group
                  value={reprintType}
                  onChange={(event) => {
                    const next = event.target.value as ReprintType;
                    setReprintType(next);
                    if (next === 'FULL') {
                      setSelectedSkuIds(reprintTargetRows.map((item) => item.skuItemId));
                    }
                  }}
                  options={[
                    { value: 'FULL', label: '完全再版' },
                    { value: 'PARTIAL', label: '部分再版' }
                  ]}
                />
              </Form.Item>
              {canSearchSalesOwner ? (
                <Form.Item label="営業担当" required>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="営業担当を選択"
                    value={selectedSalesUserId}
                    options={salesOwnerOptions}
                    onChange={(value?: number) => setSelectedSalesUserId(value)}
                  />
                </Form.Item>
              ) : (
                <Alert type="success" showIcon message={`営業担当: ${currentUser?.displayName ?? '-'}`} />
              )}
            </Form>
            {reprintType === 'FULL' ? (
              <Alert type="success" showIcon message={`前回生産対象 ${reprintTargetRows.length.toLocaleString()} 件をすべて再版対象にします。`} />
            ) : (
              <Table<ProductionSkuItem>
                size="small"
                rowKey="skuItemId"
                pagination={false}
                dataSource={reprintTargetRows}
                rowSelection={{
                  selectedRowKeys: selectedSkuIds,
                  onChange: (keys) => setSelectedSkuIds(keys.map((key) => Number(key)))
                }}
                columns={[
                  { title: 'スタイル名 / 柄名', dataIndex: 'patternName', render: (value: string | undefined, record: ProductionSkuItem) => value || record.productName || '-' },
                  { title: '商品名', dataIndex: 'productName', render: (value?: string) => value || '-' },
                  { title: '前回数量', dataIndex: 'massProductionQuantity', render: (value?: number) => value?.toLocaleString() ?? '-' }
                ]}
                locale={{ emptyText: '再版対象にできる柄がありません' }}
              />
            )}
          </Space>
        )}
      </Modal>
    </div>
  );
}
