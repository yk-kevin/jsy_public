import { ArrowRightOutlined } from '@ant-design/icons';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Table, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { StatusTag } from '../components/StatusTag';
import { platformClient } from '../services/platformClient';

type WorkflowCaseListPageProps = {
  title: string;
  routeForCase: (caseNo: string) => string;
  breadcrumbParent?: string;
  statusGroup?: string;
};

export function WorkflowCaseListPage({ title, routeForCase, breadcrumbParent, statusGroup }: WorkflowCaseListPageProps) {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseSummary[]>([]);

  useEffect(() => {
    void platformClient
      .listCases(statusGroup ? { statusGroup } : {})
      .then(setCases)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '案件一覧の取得に失敗しました'));
  }, [statusGroup]);

  return (
    <div className="page">
      <PageHeader title={title} breadcrumb={['SalesOne', breadcrumbParent ?? title, title]} />
      <Card className="qf-card">
        <Table
          rowKey="caseId"
          columns={[
            { title: '案件番号', dataIndex: 'caseNo' },
            { title: '顧客名', dataIndex: 'customerName' },
            { title: '商品', dataIndex: 'productName' },
            { title: 'ステータス', dataIndex: 'statusLabel', render: (status: string) => <StatusTag status={status} /> },
            {
              title: 'アクション',
              render: (_: unknown, record: CaseSummary) => (
                <Button icon={<ArrowRightOutlined />} onClick={() => navigate(routeForCase(record.caseNo))}>
                  開く
                </Button>
              )
            }
          ]}
          dataSource={cases}
        />
      </Card>
    </div>
  );
}
