import { ExportOutlined, EyeOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { CaseListFilters, CreateReprintCaseInput, DashboardData, PlatformUser, ProductionDeliveryPackage, ProductionSkuItem } from '@tcp/api-client';
import { CASE_STATUSES, type CaseStatus, type CaseSummary } from '@tcp/shared';
import { Alert, Button, Card, DatePicker, Dropdown, Form, Modal, Select, Space, Table, message } from 'antd';
import type { TableColumnsType } from 'antd';
import type { Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { hasRole } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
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

const estimateStepStatuses = new Set<string>([
  'INQUIRY_DRAFT',
  'WAITING_SPEC_INPUT',
  'WAITING_ESTIMATE',
  'ESTIMATE_PENDING_APPROVAL',
  'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION',
  'SPEC_CHANGE_RECALCULATION'
]);
const prepressStepStatuses = new Set<string>(['PLATEMAKING_IN_PROGRESS', 'PROOF_PDF_READY']);
const factoryStepStatuses = new Set<string>(['PROOF_SAMPLE_IN_PROGRESS', 'PROOF_SAMPLE_SHIPPED']);
const receivingStepStatuses = new Set<string>(['PROOF_SAMPLE_RECEIVING', 'CUSTOMER_PROOF_CONFIRMING', 'REPROOF_REQUIRED', 'PROOF_APPROVED']);
const productionStepStatuses = new Set<string>(['WAITING_PLATE_RELEASE', 'PLATE_RELEASED_BOM_LOCKED', 'WAITING_PRODUCTION_ORDER', 'PRODUCTION_INSTRUCTION_SENT', 'PRODUCTION_IN_PROGRESS']);
const deliveryStepStatuses = new Set<string>(['PRODUCTION_COMPLETED', 'SHIPPED', 'RECEIVED', 'WAITING_PURCHASE_POSTING']);
const salesStepStatuses = new Set<string>(['WAITING_FINAL_ESTIMATE', 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', 'CUSTOMER_ORDER_NOT_RECEIVED', 'SALES_DATA_NOT_IMPORTED', 'POSTED', 'COMPLETED']);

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

function encodedCaseNo(record: CaseSummary) {
  return encodeURIComponent(record.caseNo);
}

function encodedProofNo(record: CaseSummary) {
  return record.latestProofNo ? encodeURIComponent(record.latestProofNo) : undefined;
}

function routeForCaseStep(record: CaseSummary) {
  const status = String(record.status);
  const proofNo = encodedProofNo(record);
  if (prepressStepStatuses.has(status) && proofNo) return `/proofs/${proofNo}/prepress`;
  if (factoryStepStatuses.has(status) && proofNo) return `/proofs/${proofNo}/factory`;
  if (receivingStepStatuses.has(status) && proofNo) return `/proofs/${proofNo}/receiving`;
  if (status === 'PROOF_REQUEST_CREATED' && proofNo) return `/proofs/${proofNo}`;
  if (productionStepStatuses.has(status)) return `/production/${encodedCaseNo(record)}/instruction`;
  if (deliveryStepStatuses.has(status)) return `/production/${encodedCaseNo(record)}/instruction`;
  if (salesStepStatuses.has(status)) return `/finance/${encodedCaseNo(record)}/sales-posting`;
  if (estimateStepStatuses.has(status)) return `/estimates/${encodedCaseNo(record)}/calculation`;
  return `/estimates/${encodedCaseNo(record)}/calculation`;
}

function caseStageLinks(record: CaseSummary) {
  const proofNo = encodedProofNo(record);
  return [
    { key: 'basic', label: '案件基本情報', path: `/estimates/${encodedCaseNo(record)}/edit` },
    { key: 'quote', label: '見積', path: `/estimates/${encodedCaseNo(record)}/calculation` },
    { key: 'proof', label: '校正', path: proofNo ? `/proofs/${proofNo}` : undefined },
    { key: 'production', label: '下版・生産連絡', path: `/production/${encodedCaseNo(record)}/instruction` },
    { key: 'delivery', label: '納品・発送', path: `/production/${encodedCaseNo(record)}/instruction` },
    { key: 'sales', label: '売上', path: `/finance/${encodedCaseNo(record)}/sales-posting` }
  ];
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
  const [previewSku, setPreviewSku] = useState<ProductionSkuItem>();
  const [selectedSalesUserId, setSelectedSalesUserId] = useState<number>();
  const [reprintLoading, setReprintLoading] = useState(false);
  const [reprintSubmitting, setReprintSubmitting] = useState(false);
  const caseStatusOptions = Object.entries(CASE_STATUSES).map(([value, label]) => ({ value: value as CaseStatus, label }));
  const [filters, setFilters] = useState<EstimateFilters>(() => ({
    ...loadStoredFilters(),
    statusGroup: undefined,
    caseStatus: (searchParams.get('caseStatus') as CaseStatus | null) ?? loadStoredFilters().caseStatus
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
    () => reprintPackage?.skuItems ?? [],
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
    const initialCaseStatus = searchParams.get('caseStatus') as CaseStatus | null;
    const initialFilters = {
      ...filters,
      statusGroup: undefined,
      ...(initialCaseStatus ? { caseStatus: initialCaseStatus } : {})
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
    setPreviewSku(undefined);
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
      setReprintPackage(loadedPackage);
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
    const input: CreateReprintCaseInput = {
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

  const tableScrollX = canSearchSalesOwner ? 1394 : 1274;
  const columns: TableColumnsType<CaseSummary> = [
    { title: '案件番号', dataIndex: 'caseNo', width: 158, render: (_id: string, record: CaseSummary) => <Link to={routeForCaseStep(record)}>{record.caseNo}</Link> },
    { title: '顧客名', dataIndex: 'customerName', width: 188 },
    { title: '商品', dataIndex: 'productName', width: 188 },
    { title: '数量候補', dataIndex: 'expectedQuantity', width: 92, align: 'right', render: (value?: number) => value?.toLocaleString() ?? '-' },
    {
      title: '見積ラウンド',
      width: 108,
      render: (_: unknown, record: CaseSummary) =>
        record.quoteRoundNo
          ? record.quoteRoundNo === 1 ? '初回見積' : `第${record.quoteRoundNo}回見積`
          : '-'
    },
    { title: '案件状態', dataIndex: 'statusLabel', width: 158, render: (status?: string) => status ? <StatusTag status={status} /> : '-' },
    {
      title: 'ステップ',
      width: 318,
      render: (_: unknown, record: CaseSummary) => (
        <Space size={[4, 0]} wrap className="estimate-stage-links">
          {caseStageLinks(record).map((step) => (
            <Button
              key={step.key}
              size="small"
              type="link"
              disabled={!step.path}
              onClick={() => step.path && navigate(step.path)}
            >
              {step.label}
            </Button>
          ))}
        </Space>
      )
    },
    {
      title: canSearchSalesOwner ? '更新 / 担当' : '更新日',
      dataIndex: 'updatedAt',
      width: canSearchSalesOwner ? 132 : 112,
      render: (value?: string, record?: CaseSummary) => (
        <span className="estimate-update-meta">
          <span>{value?.slice(0, 10) ?? '-'}</span>
          {canSearchSalesOwner ? <small>{record?.salesUserName ?? '—'}</small> : null}
        </span>
      )
    },
    {
      title: '操作',
      width: 52,
      align: 'center',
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
              if (key === 'open') navigate(routeForCaseStep(record));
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
        title="案件一覧"
        breadcrumb={['SL-Flow', '案件管理', '案件一覧']}
        actions={
          <>
            <Button icon={<ExportOutlined />}>エクスポート</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件</Button>
          </>
        }
      />
      <Card className="qf-card filter-card">
        <Form layout="inline">
          <Form.Item label="案件状態">
            <Select
              allowClear
              style={{ width: 180 }}
              options={caseStatusOptions}
              value={filters.caseStatus}
              onChange={(value?: CaseStatus) => {
                setFilters((current) => ({ ...current, caseStatus: value, statusGroup: undefined }));
                const next = new URLSearchParams(searchParams);
                if (value) {
                  next.set('caseStatus', value);
                } else {
                  next.delete('caseStatus');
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
      <div className="estimate-list-workspace">
        <Card className="qf-card estimate-activity-card" size="small" title="最近のアクティビティ">
          <div className="estimate-activity-list">
            {(dashboard?.activities ?? []).map((item) => (
              <p key={`${item.occurredAt}-${item.action}`}>
                <strong>{item.occurredAt}</strong>
                <span>{item.action}</span>
              </p>
            ))}
          </div>
        </Card>
        <Table
          rowKey="caseId"
          className="qf-card estimate-list-table"
          columns={columns}
          dataSource={cases}
          pagination={false}
          scroll={{ x: tableScrollX }}
          tableLayout="fixed"
        />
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
          disabled: reprintLoading || salesUsersLoadFailed || !selectedSalesUserId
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
            <Alert type="success" showIcon message={`確認済みの柄 ${reprintTargetRows.length.toLocaleString()} 件をすべて再版案件へコピーします。`} />
            <Table<ProductionSkuItem>
              size="small"
              rowKey="skuItemId"
              pagination={false}
              dataSource={reprintTargetRows}
              columns={[
                {
                  title: '柄名',
                  dataIndex: 'patternName',
                  render: (value: string | undefined, record: ProductionSkuItem) => (
                    <Button type="link" icon={<EyeOutlined />} onClick={() => setPreviewSku(record)}>
                      {value || record.productName || '-'}
                    </Button>
                  )
                }
              ]}
              locale={{ emptyText: 'コピーできる柄がありません' }}
            />
          </Space>
        )}
      </Modal>
      <Modal
        title={previewSku?.patternName ?? previewSku?.productName ?? '柄プレビュー'}
        open={Boolean(previewSku)}
        footer={null}
        onCancel={() => setPreviewSku(undefined)}
      >
        <FilePreviewGallery files={previewSku?.plateReleaseFiles ?? []} emptyText="この柄のプレビュー資料はまだ登録されていません" />
      </Modal>
    </div>
  );
}
