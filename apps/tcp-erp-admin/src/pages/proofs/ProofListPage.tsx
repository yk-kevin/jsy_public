import { MoreOutlined } from '@ant-design/icons';
import type { ProofListItem } from '@tcp/api-client';
import { Button, Card, DatePicker, Select, Space, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

type ProofListPageProps = {
  title?: string;
  breadcrumb?: string[];
};

function routeForProofStage(proof: Pick<ProofListItem, 'proofNo' | 'status'>) {
  const proofNo = encodeURIComponent(proof.proofNo);
  if (proof.status === 'PROOF_SAMPLE_IN_PROGRESS') {
    return `/proofs/${proofNo}/factory`;
  }
  if (['PROOF_SAMPLE_RECEIVING', 'REPROOF_REQUIRED', 'PROOF_APPROVED'].includes(proof.status)) {
    return `/proofs/${proofNo}/receiving`;
  }
  return `/proofs/${proofNo}`;
}

export function ProofListPage({
  title = '校正依頼一覧',
  breadcrumb = ['QuoteFlow', '校正管理', '校正依頼一覧']
}: ProofListPageProps = {}) {
  const navigate = useNavigate();
  const [proofs, setProofs] = useState<ProofListItem[]>([]);
  const [factories, setFactories] = useState<{ value: number; label: string }[]>([]);
  const [status, setStatus] = useState<string>();
  const [roundGroup, setRoundGroup] = useState<string>();
  const [factoryName, setFactoryName] = useState<string>();
  const [plannedDate, setPlannedDate] = useState<string>();
  const { options: statusOptions } = useDropdownOptions('proof.status');
  const { options: roundGroupOptions } = useDropdownOptions('proof.round_group');

  useEffect(() => {
    void Promise.all([platformClient.listProofs(), platformClient.listFactories()])
      .then(([items, factoryRows]) => {
        setProofs(Array.isArray(items) ? items : []);
        setFactories((Array.isArray(factoryRows) ? factoryRows : []).filter((item) => item.status === 'ACTIVE').map((item) => ({ value: item.factoryId, label: item.factoryName })));
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼一覧の取得に失敗しました'));
  }, []);

  const filteredProofs = proofs.filter((proof) => {
    if (status && proof.status !== status) return false;
    if (roundGroup === 'FIRST_PROOF' && proof.roundNo !== 1) return false;
    if (roundGroup === 'REPROOF' && (proof.roundNo ?? 0) < 2) return false;
    if (factoryName && proof.factoryName !== factoryName) return false;
    if (plannedDate && proof.plannedDeliveryDate !== plannedDate) return false;
    return true;
  });

  function nextOwner(record: ProofListItem) {
    if (record.status === 'PLATEMAKING_IN_PROGRESS') return '制版';
    if (record.status === 'PROOF_SAMPLE_IN_PROGRESS') return '工場';
    if (['PROOF_SAMPLE_RECEIVING', 'REPROOF_REQUIRED', 'PROOF_APPROVED'].includes(record.status)) return '営業';
    return '営業';
  }

  function nextAction(record: ProofListItem) {
    if (record.status === 'PROOF_REQUEST_CREATED') return '校正依頼書記入・制版送信';
    if (record.status === 'PLATEMAKING_IN_PROGRESS') return '制版資料補充';
    if (record.status === 'PROOF_SAMPLE_IN_PROGRESS') return '工場サンプル制作';
    if (record.status === 'PROOF_SAMPLE_RECEIVING') return 'サンプル受入・パタンフィードバック';
    if (record.status === 'REPROOF_REQUIRED') return '次回校正依頼作成';
    if (record.status === 'PROOF_APPROVED') return 'サンプル結果確認';
    return '校正依頼書確認';
  }

  const columns = [
    { title: '校正依頼番号', dataIndex: 'proofNo', render: (_proofNo: string, record: ProofListItem) => <Link to={routeForProofStage(record)}>{record.proofNo}</Link> },
    { title: '案件番号', dataIndex: 'caseNo' },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '商品', dataIndex: 'productName' },
    {
      title: '校正ラウンド',
      render: (_: unknown, record: ProofListItem) =>
        record.roundNo ? record.roundNo === 1 ? '初回校正' : `第${record.roundNo}回校正` : '-'
    },
    { title: '希望納期', dataIndex: 'plannedDeliveryDate' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
    { title: '現在担当', render: (_: unknown, record: ProofListItem) => <Tag color={nextOwner(record) === '営業' ? 'green' : nextOwner(record) === '制版' ? 'blue' : 'orange'}>{nextOwner(record)}</Tag> },
    { title: '次作業', render: (_: unknown, record: ProofListItem) => nextAction(record) },
    { title: '制版担当', dataIndex: 'assigneeName', render: (value?: string) => value ?? '-' },
    { title: '工場', dataIndex: 'factoryName' },
    { title: 'アクション', render: (_: unknown, record: ProofListItem) => <Button icon={<MoreOutlined />} onClick={() => navigate(routeForProofStage(record))} /> }
  ];

  return (
    <div className="page">
      <PageHeader title={title} breadcrumb={breadcrumb} />
      <Card className="qf-card filter-card">
        <Space wrap>
          <Select allowClear showSearch optionFilterProp="label" placeholder="ステータス" style={{ width: 200 }} options={statusOptions} value={status} onChange={setStatus} />
          <Select allowClear placeholder="校正ラウンド" style={{ width: 160 }} options={roundGroupOptions} value={roundGroup} onChange={setRoundGroup} />
          <Select allowClear showSearch optionFilterProp="label" placeholder="工場" style={{ width: 200 }} options={factories.map((factory) => ({ value: factory.label, label: factory.label }))} value={factoryName} onChange={setFactoryName} />
          <DatePicker placeholder="希望納期" onChange={(_, dateString) => setPlannedDate(Array.isArray(dateString) ? dateString[0] : dateString || undefined)} />
          <Button onClick={() => { setStatus(undefined); setRoundGroup(undefined); setFactoryName(undefined); setPlannedDate(undefined); }}>リセット</Button>
        </Space>
      </Card>
      <Table rowKey="proofRequestId" className="qf-card" columns={columns} dataSource={filteredProofs} scroll={{ x: 1320 }} />
    </div>
  );
}
