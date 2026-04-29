import { ArrowRightOutlined, FileSearchOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Empty, Space, Timeline, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessFlowOverview } from '../../components/BusinessFlowOverview';
import { PageHeader } from '../../components/PageHeader';
import { KpiCard } from '../../components/KpiCard';
import { SectionCard } from '../../components/SectionCard';
import { platformClient } from '../../services/platformClient';

export function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<DashboardData>();
  const [cases, setCases] = useState<CaseSummary[]>([]);

  useEffect(() => {
    void platformClient
      .getDashboard()
      .then(setDashboard)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : 'ダッシュボード取得に失敗しました'));
    void platformClient
      .listCases()
      .then(setCases)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '進行中案件の取得に失敗しました'));
  }, []);

  const inProgressCases = useMemo(
    () => cases.filter((item) => !['COMPLETED', 'LOST_OR_CANCELLED'].includes(String(item.status))),
    [cases]
  );
  const kpiStatusGroup: Record<string, string> = {
    進行中案件: 'inProgress',
    概算待ち: 'estimatePending',
    校正中: 'proofing',
    最終見積待ち: 'finalEstimatePending',
    顧客発注書未受領: 'customerOrderPending',
    売上データ未取込: 'salesDataPending'
  };

  return (
    <div className="page">
      <PageHeader
        title="ダッシュボード"
        breadcrumb={['QuoteFlow', 'ダッシュボード']}
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件作成</Button>}
      />

      <div className="kpi-grid">
        {(dashboard?.kpis ?? []).map((item) => {
          const statusGroup = kpiStatusGroup[item.title];
          return (
            <KpiCard
              key={item.title}
              title={item.title}
              value={item.value}
              suffix="件"
              onClick={statusGroup ? () => navigate(`/estimates?statusGroup=${statusGroup}`) : undefined}
            />
          );
        })}
      </div>

      <BusinessFlowOverview cases={inProgressCases} />

      <div className="two-column">
        <div className="page">
          <SectionCard title="今日の対応事項">
            <div className="task-list">
              {(dashboard?.todos ?? []).map((item) => (
                <div className="task-row" key={item.no}>
                  <FileSearchOutlined />
                  <div>
                    <strong>{item.no} {item.title}</strong>
                    <span>{item.ownerRole ?? '—'} / {item.status}</span>
                  </div>
                  <Button type="link" icon={<ArrowRightOutlined />} onClick={() => navigate(`/estimates/${encodeURIComponent(item.no)}/calculation`)}>開く</Button>
                </div>
              ))}
              {!dashboard?.todos?.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="対応事項はありません" /> : null}
            </div>
          </SectionCard>
          <SectionCard title="最近のアクティビティ">
            {dashboard?.activities?.length ? <Timeline items={dashboard.activities.map((item) => ({ content: `${item.occurredAt} ${item.actor} - ${item.action}` }))} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="アクティビティはありません" />}
          </SectionCard>
        </div>
        <div className="page">
          <Card className="qf-card" title="納期注意">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="納期注意はありません" />
          </Card>
          <Card className="qf-card" title="未処理アラート">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未処理アラートはありません" />
          </Card>
          <Card className="qf-card" title="クイックアクション">
            <Space wrap>
              <Button>校正依頼</Button>
              <Button>売上データ出力</Button>
            </Space>
          </Card>
        </div>
      </div>
    </div>
  );
}
