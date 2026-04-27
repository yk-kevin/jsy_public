import { ArrowRightOutlined, FileSearchOutlined, PlusOutlined } from '@ant-design/icons';
import type { DashboardData } from '@tcp/api-client';
import { Button, Card, Space, Tag, Timeline, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessFlowOverview } from '../../components/BusinessFlowOverview';
import { PageHeader } from '../../components/PageHeader';
import { KpiCard } from '../../components/KpiCard';
import { SectionCard } from '../../components/SectionCard';
import { platformClient } from '../../services/platformClient';

export function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<DashboardData>();

  useEffect(() => {
    void platformClient
      .getDashboard()
      .then(setDashboard)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : 'ダッシュボード取得に失敗しました'));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="ダッシュボード"
        breadcrumb={['QuoteFlow', 'ダッシュボード']}
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimates/new')}>新規案件作成</Button>}
      />

      <div className="kpi-grid">
        {(dashboard?.kpis ?? ['進行中案件', '概算待ち', '校正中', '最終見積待ち', '顧客発注書未受領', '売上データ未取込'].map((title) => ({ title, value: 0 }))).map((item) => (
          <KpiCard key={item.title} title={item.title} value={item.value} suffix="件" />
        ))}
      </div>

      <BusinessFlowOverview />

      <div className="two-column">
        <div className="page">
          <SectionCard title="今日の対応事項">
            <div className="task-list">
              {(dashboard?.todos ?? []).map((item) => (
                <div className="task-row" key={item.no}>
                  <FileSearchOutlined />
                  <div>
                    <strong>{item.no} {item.title}</strong>
                    <span>{item.ownerRole ?? '営業部'} / {item.status}</span>
                  </div>
                  <Button type="link" icon={<ArrowRightOutlined />} onClick={() => navigate('/estimates/QF-2025-00568/calculation')}>開く</Button>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="最近のアクティビティ">
            <Timeline items={(dashboard?.activities ?? []).map((item) => ({ content: `${item.occurredAt} ${item.actor} - ${item.action}` }))} />
          </SectionCard>
        </div>
        <div className="page">
          <Card className="qf-card" title="納期注意">
            <Space orientation="vertical">
              <Tag color="orange">QF-2025-00568 回答期限 2025/05/30</Tag>
              <Tag color="blue">PR-2025-00128 希望納期 2025/06/02</Tag>
            </Space>
          </Card>
          <Card className="qf-card" title="未処理アラート">
            <ul className="compact-list">
              {['低毛利承認 2件', '工場共有待ち 4件', '売上取込失敗 1件'].map((item) => <li key={item}>{item}</li>)}
            </ul>
          </Card>
          <Card className="qf-card" title="クイックアクション">
            <Space wrap>
              <Button>案件作成</Button>
              <Button>校正依頼</Button>
              <Button>売上取込</Button>
            </Space>
          </Card>
        </div>
      </div>
    </div>
  );
}
