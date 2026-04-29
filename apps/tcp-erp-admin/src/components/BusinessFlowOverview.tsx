import type { CaseSummary } from '@tcp/shared';
import { Card, Empty, Space, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { StatusTag } from './StatusTag';

const baseFlow = ['見積概算', '顧客フィードバック登録', '校正依頼', '校正品生産', '校正品受入'];
const finalEstimateFlow = ['最終見積', '注文書受領'];
const productionFlow = ['下版', '量産', '入庫', '出荷', '売上計上'];

const flowSteps = [...baseFlow, ...finalEstimateFlow, ...productionFlow];

const statusStepIndex: Record<string, number> = {
  INQUIRY_DRAFT: 0,
  WAITING_SPEC_INPUT: 0,
  WAITING_ESTIMATE: 0,
  ESTIMATE_PENDING_APPROVAL: 0,
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION: 1,
  WAITING_ARTWORK: 2,
  ARTWORK_REGISTERED: 2,
  PROOF_REQUEST_CREATED: 2,
  PLATEMAKING_IN_PROGRESS: 3,
  PROOF_PDF_READY: 3,
  PROOF_SAMPLE_IN_PROGRESS: 3,
  PROOF_SAMPLE_SHIPPED: 3,
  CUSTOMER_PROOF_CONFIRMING: 4,
  PROOF_SAMPLE_RECEIVING: 4,
  REPROOF_REQUIRED: 2,
  SPEC_CHANGE_RECALCULATION: 0,
  PROOF_APPROVED: 5,
  WAITING_FINAL_ESTIMATE: 5,
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK: 5,
  CUSTOMER_ORDER_NOT_RECEIVED: 6,
  WAITING_PLATE_RELEASE: 7,
  PLATE_RELEASED_BOM_LOCKED: 8,
  WAITING_PRODUCTION_ORDER: 8,
  PRODUCTION_INSTRUCTION_SENT: 8,
  PRODUCTION_IN_PROGRESS: 8,
  PRODUCTION_COMPLETED: 9,
  RECEIVED: 9,
  SHIPPED: 10,
  SALES_DATA_NOT_IMPORTED: 11,
  WAITING_PURCHASE_POSTING: 11,
  POSTED: 11
};

type BusinessFlowOverviewProps = {
  cases: CaseSummary[];
  flowRows?: Array<{
    caseId: number;
    caseNo: string;
    customerName: string;
    productName: string;
    salesUserName?: string;
    status: string;
    statusLabel: string;
    stepIndex: number;
    proofRoundNo: number;
    reproofCount: number;
    firstProofDone: boolean;
    pinned: boolean;
  }>;
};

function currentIndex(caseItem: CaseSummary) {
  return statusStepIndex[String(caseItem.status)] ?? 0;
}

function flowLabel(index: number) {
  if (index < baseFlow.length) {
    return baseFlow[index];
  }
  if (index < baseFlow.length + finalEstimateFlow.length) {
    return `最終見積ライン: ${flowSteps[index]}`;
  }
  return `量産ライン: ${flowSteps[index]}`;
}

function stepClass(index: number, activeIndex: number) {
  if (index < activeIndex) return 'is-done';
  if (index === activeIndex) return 'is-active';
  return 'is-todo';
}

function proofLabel(roundNo: number, reproofCount: number, firstProofDone: boolean) {
  if (reproofCount > 0) return `再校正 ${reproofCount}件`;
  if (roundNo > 1) return `第${roundNo}回`;
  if (firstProofDone || roundNo === 1) return '第1回';
  return '未校正';
}

export function BusinessFlowOverview({ cases, flowRows }: BusinessFlowOverviewProps) {
  const rows =
    flowRows?.map((row) => ({
      ...row,
      activeIndex: row.stepIndex,
      proofLabel: proofLabel(row.proofRoundNo, row.reproofCount, row.firstProofDone)
    })) ??
    cases.map((caseItem) => ({
      caseId: caseItem.caseId,
      caseNo: caseItem.caseNo,
      customerName: caseItem.customerName,
      productName: caseItem.productName,
      salesUserName: caseItem.salesUserName,
      status: String(caseItem.status),
      statusLabel: caseItem.statusLabel,
      activeIndex: currentIndex(caseItem),
      pinned: false,
      proofLabel: proofLabel(caseItem.latestProofRoundNo ?? 0, caseItem.reproofCount ?? 0, Boolean(caseItem.firstProofDone))
    }));
  return (
    <Card className="qf-card flow-overview-card" title="進行中案件フロー">
      {rows.length ? (
        <div className="case-flow-list">
          {rows.map((caseItem) => {
            const activeIndex = caseItem.activeIndex;
            return (
              <div className="case-flow-row" key={caseItem.caseId}>
                <div className="case-flow-header">
                  <div>
                    <Link to={`/estimates/${encodeURIComponent(caseItem.caseNo)}/calculation`}>
                      <strong>{caseItem.caseNo}</strong>
                    </Link>
                    <span>{caseItem.customerName} / {caseItem.productName}</span>
                  </div>
                  <Space size={8}>
                    {caseItem.pinned ? <Tag color="geekblue">自分の担当</Tag> : null}
                    <Tag color={caseItem.proofLabel.startsWith('再校正') ? 'orange' : 'default'}>{caseItem.proofLabel}</Tag>
                    <Tag color="blue">{flowLabel(activeIndex)}</Tag>
                    <StatusTag status={caseItem.statusLabel} />
                  </Space>
                </div>
                <div className="case-flow-main">
                  <div className="case-flow-base" aria-label={`${caseItem.caseNo} 基本フロー`}>
                    {baseFlow.map((step, index) => (
                      <span className={stepClass(index, activeIndex)} key={step}>{step}</span>
                    ))}
                  </div>
                  <div className="case-flow-branches">
                    <div aria-label={`${caseItem.caseNo} 最終見積ライン`}>
                      {finalEstimateFlow.map((step, offset) => {
                        const index = baseFlow.length + offset;
                        return <span className={stepClass(index, activeIndex)} key={step}>{step}</span>;
                      })}
                    </div>
                    <div aria-label={`${caseItem.caseNo} 量産ライン`}>
                      {productionFlow.map((step, offset) => {
                        const index = baseFlow.length + finalEstimateFlow.length + offset;
                        return <span className={stepClass(index, activeIndex)} key={step}>{step}</span>;
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="進行中案件はありません" />
      )}
    </Card>
  );
}
