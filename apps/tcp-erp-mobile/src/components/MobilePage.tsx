import { Breadcrumb, Button, Card, Empty, Space, Spin, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

type MobilePageProps = {
  title: string;
  breadcrumb?: string[];
  actions?: ReactNode;
  children: ReactNode;
  loading?: boolean;
  error?: string;
  backTo?: string;
};

export function MobilePage({ title, breadcrumb, actions, children, loading, error, backTo }: MobilePageProps) {
  const navigate = useNavigate();
  return (
    <div className="mobile-page">
      <div className="mobile-page-header">
        <div className="mobile-title-row">
          {backTo ? <Button aria-label="戻る" icon={<ArrowLeftOutlined />} onClick={() => navigate(backTo)} /> : null}
          <div>
            {breadcrumb?.length ? <Breadcrumb items={breadcrumb.map((item) => ({ title: item }))} /> : null}
            <Typography.Title level={2}>{title}</Typography.Title>
          </div>
        </div>
        {actions ? <Space className="mobile-page-actions" wrap>{actions}</Space> : null}
      </div>
      {error ? <Card className="qf-card"><Empty description={error} /></Card> : null}
      {loading ? (
        <Card className="qf-card mobile-loading">
          <Spin />
        </Card>
      ) : (
        children
      )}
    </div>
  );
}
