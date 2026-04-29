import { ArrowRightOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import { Button, Card, Empty, Timeline, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<DashboardData>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void platformClient
      .getDashboard()
      .then(setDashboard)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : 'ダッシュボード取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <MobilePage
      title="ダッシュボード"
      breadcrumb={['QuoteFlow', 'Mobile']}
      loading={loading}
      actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件</Button>}
    >
      <div className="mobile-kpi-grid">
        {(dashboard?.kpis ?? []).map((item) => (
          <Card className="qf-card mobile-kpi-card" key={item.title}>
            <span>{item.title}</span>
            <strong>{item.value}</strong>
          </Card>
        ))}
      </div>

      <Card className="qf-card" title="今日の対応事項">
        <div className="mobile-card-grid">
          {(dashboard?.todos ?? []).map((item) => (
            <EntityCard
              key={item.no}
              title={item.no}
              subtitle={item.title}
              status={item.status}
              meta={<><span>{item.ownerRole ?? '—'}</span></>}
              actions={<Button type="link" icon={<ArrowRightOutlined />} onClick={() => navigate(`/estimates/${encodeURIComponent(item.no)}/calculation`)}>開く</Button>}
            />
          ))}
          {!dashboard?.todos?.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="対応事項はありません" /> : null}
        </div>
      </Card>

      <Card className="qf-card" title="最近のアクティビティ">
        {dashboard?.activities?.length ? (
          <Timeline items={dashboard.activities.map((item) => ({ content: `${item.occurredAt} ${item.actor} - ${item.action}` }))} />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="アクティビティはありません" />
        )}
      </Card>
    </MobilePage>
  );
}
