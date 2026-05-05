import type { PlatformCustomer } from '@tcp/api-client';
import { Button, Space, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function CustomerMasterPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);

  useEffect(() => {
    platformClient
      .listCustomers()
      .then(setCustomers)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客取得に失敗しました'));
  }, []);

  const columns = [
    { title: '顧客コード', dataIndex: 'customerCode' },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '得意先略称', dataIndex: 'customerShortName', render: (value?: string) => value ?? '-' },
    { title: '既定担当者', render: (_: unknown, record: PlatformCustomer) => record.defaultContact?.contactName ?? '-' },
    { title: '既定納品先', render: (_: unknown, record: PlatformCustomer) => record.defaultAddress?.addressName ?? record.defaultAddress?.address ?? '-' },
    { title: '支払条件', render: (_: unknown, record: PlatformCustomer) => record.billing?.paymentTerms ?? '-' },
    { title: '現金区分', render: (_: unknown, record: PlatformCustomer) => record.billing?.paymentType ?? '-' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
    {
      title: 'アクション',
      fixed: 'right' as const,
      render: (_: unknown, record: PlatformCustomer) => (
        <Space>
          <Button onClick={() => navigate(`/masters/customers/${record.customerId}`)}>詳細編集</Button>
        </Space>
      )
    }
  ];

  return (
    <div className="page">
      <PageHeader
        title="顧客マスタ"
        breadcrumb={['QuoteFlow', 'マスタ管理', '顧客マスタ']}
        actions={<Button type="primary" onClick={() => navigate('/masters/customers/new')}>新規作成</Button>}
      />
      <Table rowKey="customerId" className="qf-card" columns={columns} dataSource={customers} scroll={{ x: 1200 }} />
    </div>
  );
}
