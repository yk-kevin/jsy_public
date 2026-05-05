import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Form, Input, Select, Space, Table, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

const defaultStatusGroup = 'plateReleasePending';

const stageByStatus: Record<string, string> = {
  WAITING_PLATE_RELEASE: '下版・生産連絡',
  PLATE_RELEASED_BOM_LOCKED: '下版・生産連絡',
  WAITING_PRODUCTION_ORDER: '下版・生産連絡',
  PRODUCTION_INSTRUCTION_SENT: '下版・生産連絡',
  PRODUCTION_IN_PROGRESS: '生産中',
  PRODUCTION_COMPLETED: '生産完了',
  SHIPPED: '生産完了',
  RECEIVED: '生産完了',
  WAITING_PURCHASE_POSTING: '生産完了',
  WAITING_FINAL_ESTIMATE: '生産完了',
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK: '最終見積',
  CUSTOMER_ORDER_NOT_RECEIVED: '最終見積',
  SALES_DATA_NOT_IMPORTED: '最終見積',
  POSTED: '計上済み',
  COMPLETED: '計上済み'
};

function productionStage(record: CaseSummary) {
  return stageByStatus[record.status] ?? record.statusLabel ?? record.status;
}

function matchesKeyword(record: CaseSummary, keyword: string) {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) return true;
  return [record.caseNo, record.customerName, record.productName]
    .some((value) => value?.toLowerCase().includes(normalized));
}

export function ProductionPurchaseListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [statusGroup, setStatusGroup] = useState<string | undefined>(() => searchParams.get('statusGroup') ?? undefined);
  const [keyword, setKeyword] = useState('');
  const { options: stageOptions, loading: stageLoading } = useDropdownOptions('production.purchase.stage');

  async function loadCases(nextStatusGroup = statusGroup) {
    try {
      const items = await platformClient.listCases({ statusGroup: nextStatusGroup || defaultStatusGroup });
      setCases(Array.isArray(items) ? items : []);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '生産指示・仕入一覧の取得に失敗しました');
    }
  }

  useEffect(() => {
    void loadCases(searchParams.get('statusGroup') ?? undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCases = useMemo(
    () => cases.filter((record) => matchesKeyword(record, keyword)),
    [cases, keyword]
  );

  return (
    <div className="page">
      <PageHeader title="生産指示・仕入一覧" breadcrumb={['QuoteFlow', '生産・仕入管理', '生産指示・仕入一覧']} />
      <Card className="qf-card filter-card">
        <Form layout="inline">
          <Form.Item label="状態">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              loading={stageLoading}
              style={{ width: 200 }}
              options={stageOptions}
              value={statusGroup}
              onChange={(value?: string) => {
                setStatusGroup(value);
                const next = new URLSearchParams(searchParams);
                if (value) {
                  next.set('statusGroup', value);
                } else {
                  next.delete('statusGroup');
                }
                setSearchParams(next);
                void loadCases(value);
              }}
            />
          </Form.Item>
          <Form.Item label="検索">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="ケース番号、顧客名、商品名"
              style={{ width: 260 }}
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Form.Item>
          <Space>
            <Button type="primary" onClick={() => void loadCases()}>検索</Button>
            <Button
              onClick={() => {
                setStatusGroup(undefined);
                setKeyword('');
                setSearchParams({});
                void loadCases(undefined);
              }}
            >
              クリア
            </Button>
          </Space>
        </Form>
      </Card>
      <Card className="qf-card">
        <Table
          rowKey="caseId"
          columns={[
            { title: '案件番号', dataIndex: 'caseNo' },
            { title: '顧客名', dataIndex: 'customerName' },
            { title: '商品', dataIndex: 'productName' },
            { title: '生産段階', render: (_: unknown, record: CaseSummary) => <StatusTag status={productionStage(record)} /> },
            { title: '更新日', dataIndex: 'updatedAt', render: (value?: string) => value?.slice(0, 10) ?? '-' },
            {
              title: 'アクション',
              render: (_: unknown, record: CaseSummary) => (
                <Button icon={<ArrowRightOutlined />} onClick={() => navigate(`/production/${encodeURIComponent(record.caseNo)}/instruction`)}>
                  開く
                </Button>
              )
            }
          ]}
          dataSource={filteredCases}
        />
      </Card>
    </div>
  );
}
