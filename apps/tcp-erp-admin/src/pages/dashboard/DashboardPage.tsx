import { PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Statistic, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessFlowOverview } from '../../components/BusinessFlowOverview';
import { PageHeader } from '../../components/PageHeader';
import { KpiCard } from '../../components/KpiCard';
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

  return (
    <div className="page">
      <PageHeader
        title="販売管理システム"
        breadcrumb={['SalesOne', 'ダッシュボード']}
        sticky
        actionsPlacement="title"
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規見積案件</Button>}
      />

      <div className="kpi-grid">
        {(dashboard?.kpis ?? []).map((item) => {
          return (
            <KpiCard
              key={item.title}
              title={item.title}
              value={item.value}
              suffix="件"
              onClick={item.quoteStatus ? () => navigate(`/estimates?quoteStatus=${item.quoteStatus}`) : undefined}
            />
          );
        })}
      </div>

      <div className="dashboard-section-title">下版・生産・仕入</div>
      <div className="kpi-grid">
        {(dashboard?.productionKpis ?? []).map((item) => (
          <KpiCard
            key={item.title}
            title={item.title}
            value={item.value}
            suffix="件"
            onClick={() => navigate(`/production/instructions?statusGroup=${item.statusGroup}`)}
          />
        ))}
      </div>

      <div className="proof-summary-grid">
        <Card className="qf-card"><Statistic title="校正対象" value={dashboard?.proofSummary?.total ?? 0} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="未校正" value={dashboard?.proofSummary?.notStarted ?? 0} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="第1回校正" value={dashboard?.proofSummary?.firstProof ?? 0} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="再校正" value={dashboard?.proofSummary?.reproof ?? 0} suffix="件" /></Card>
      </div>

      <BusinessFlowOverview cases={inProgressCases} flowRows={dashboard?.flowRows} />
    </div>
  );
}
