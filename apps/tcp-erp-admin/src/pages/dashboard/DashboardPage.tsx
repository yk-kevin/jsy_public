import { FileSearchOutlined, FormOutlined, PlusOutlined, TableOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Space, Statistic, message } from 'antd';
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
        title="販売管理システム"
        breadcrumb={['SalesOne', 'ダッシュボード']}
      />

      <Card className="qf-card quick-action-bar">
        <Space wrap>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件作成</Button>
          <Button icon={<FileSearchOutlined />} onClick={() => navigate('/estimates')}>見積案件</Button>
          <Button icon={<FormOutlined />} onClick={() => navigate('/proofs')}>校正依頼</Button>
          <Button icon={<TableOutlined />} onClick={() => navigate('/sales/imports')}>売上データ取込</Button>
        </Space>
      </Card>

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
