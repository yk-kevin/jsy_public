import { EyeOutlined } from '@ant-design/icons';
import type { ProofListItem } from '@tcp/api-client';
import { Button, Card, Empty, Input, Select, Space, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { dateOnly } from '../../components/format';
import { platformClient } from '../../services/platformClient';

export function ProofListPage() {
  const navigate = useNavigate();
  const [proofs, setProofs] = useState<ProofListItem[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void platformClient
      .listProofs()
      .then(setProofs)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼一覧の取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  const statuses = useMemo(() => Array.from(new Set(proofs.map((item) => item.status))).map((value) => ({ value, label: value })), [proofs]);
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return proofs.filter((item) => {
      const text = `${item.proofNo} ${item.caseNo} ${item.customerName} ${item.productName}`.toLowerCase();
      return (!keyword || text.includes(keyword)) && (!status || item.status === status);
    });
  }, [proofs, query, status]);

  return (
    <MobilePage title="校正依頼一覧" breadcrumb={['QuoteFlow', '校正依頼']} loading={loading}>
      <Card className="qf-card" title="検索・フィルター">
        <Space orientation="vertical" className="full-width">
          <Input.Search allowClear placeholder="校正依頼番号・案件番号・顧客名" value={query} onChange={(event) => setQuery(event.target.value)} />
          <Select allowClear placeholder="ステータス" value={status} options={statuses} onChange={setStatus} />
        </Space>
      </Card>
      <div className="mobile-card-grid">
        {filtered.map((item) => (
          <EntityCard
            key={item.proofRequestId}
            title={item.proofNo}
            subtitle={`${item.customerName} / ${item.productName}`}
            status={item.status}
            meta={<><span>案件 {item.caseNo}</span><span>希望納期 {dateOnly(item.plannedDeliveryDate)}</span><span>担当 {item.assigneeName ?? '—'}</span></>}
            actions={<Button type="primary" icon={<EyeOutlined />} onClick={() => navigate(`/proofs/${encodeURIComponent(item.proofNo)}`)}>開く</Button>}
          />
        ))}
        {!filtered.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="校正依頼がありません" /> : null}
      </div>
    </MobilePage>
  );
}
