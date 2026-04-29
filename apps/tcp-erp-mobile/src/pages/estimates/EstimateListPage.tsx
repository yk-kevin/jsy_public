import { FilePdfOutlined, MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Dropdown, Empty, Input, Select, Space, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { dateOnly, numberFormatter } from '../../components/format';
import { platformClient } from '../../services/platformClient';

export function EstimateListPage() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData>();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([platformClient.listCases(), platformClient.getDashboard()])
      .then(([loadedCases, loadedDashboard]) => {
        setCases(loadedCases);
        setDashboard(loadedDashboard);
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  const statuses = useMemo(
    () => Array.from(new Set(cases.map((item) => item.statusLabel ?? item.status).filter(Boolean))).map((value) => ({ value, label: value })),
    [cases]
  );

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return cases.filter((item) => {
      const text = `${item.caseNo} ${item.customerName} ${item.productName}`.toLowerCase();
      const itemStatus = item.statusLabel ?? item.status;
      return (!keyword || text.includes(keyword)) && (!status || itemStatus === status);
    });
  }, [cases, query, status]);

  return (
    <MobilePage
      title="案件・見積一覧"
      breadcrumb={['QuoteFlow', '見積案件']}
      loading={loading}
      actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件</Button>}
    >
      <div className="mobile-kpi-grid">
        {(dashboard?.kpis ?? []).slice(0, 4).map((item) => (
          <Card className="qf-card mobile-kpi-card" key={item.title}>
            <span>{item.title}</span>
            <strong>{item.value}</strong>
          </Card>
        ))}
      </div>

      <Card className="qf-card" title="検索・フィルター">
        <Space orientation="vertical" className="full-width">
          <Input.Search allowClear placeholder="案件番号・顧客名・商品名" value={query} onChange={(event) => setQuery(event.target.value)} />
          <Select allowClear placeholder="ステータス" value={status} options={statuses} onChange={setStatus} />
        </Space>
      </Card>

      <div className="mobile-card-grid">
        {filtered.map((item) => (
          <EntityCard
            key={item.caseId}
            title={item.caseNo}
            subtitle={`${item.customerName} / ${item.productName}`}
            status={item.statusLabel ?? item.status}
            meta={
              <>
                <span>数量 {item.expectedQuantity ? numberFormatter.format(item.expectedQuantity) : '—'}</span>
                <span>納期 {dateOnly(item.expectedDeliveryDate)}</span>
              </>
            }
            actions={
              <>
                <Button type="primary" onClick={() => navigate(`/estimates/${encodeURIComponent(item.caseNo)}/calculation`)}>原価計算</Button>
                <Button icon={<FilePdfOutlined />} onClick={() => navigate(`/estimates/${encodeURIComponent(item.caseNo)}/quote-preview`)}>見積書</Button>
                <Dropdown
                  menu={{
                    items: [
                      { key: 'final', label: '最終見積・受注' },
                      { key: 'production', label: '下版・生産連絡' },
                      { key: 'purchase', label: '仕入れ・入荷' },
                      { key: 'order', label: '顧客発注書受領' },
                      { key: 'sales', label: '売上データ取込' }
                    ],
                    onClick: ({ key }) => {
                      const encoded = encodeURIComponent(item.caseNo);
                      const map: Record<string, string> = {
                        final: `/final-estimates/${encoded}`,
                        production: `/production/${encoded}/instruction`,
                        purchase: `/purchases/${encoded}/receiving`,
                        order: `/sales/${encoded}/customer-order`,
                        sales: `/sales/${encoded}/import`
                      };
                      navigate(map[key]);
                    }
                  }}
                >
                  <Button icon={<MoreOutlined />}>その他</Button>
                </Dropdown>
              </>
            }
          />
        ))}
        {!filtered.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="案件がありません" /> : null}
      </div>
    </MobilePage>
  );
}
