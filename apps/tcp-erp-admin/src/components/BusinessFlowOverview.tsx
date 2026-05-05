import type { CaseSummary } from '@tcp/shared';
import { Card, Empty, Space, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { StatusTag } from './StatusTag';

const flowSteps = ['見積中', '校正中', '下版・生産連絡', '生産中', '生産完了', '最終見積', '計上済み'];

const statusStepIndex: Record<string, number> = {
  INQUIRY_DRAFT: 0,
  WAITING_SPEC_INPUT: 0,
  WAITING_ESTIMATE: 0,
  ESTIMATE_PENDING_APPROVAL: 0,
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION: 0,
  SPEC_CHANGE_RECALCULATION: 0,
  WAITING_ARTWORK: 1,
  ARTWORK_REGISTERED: 1,
  PROOF_REQUEST_CREATED: 1,
  PLATEMAKING_IN_PROGRESS: 1,
  PROOF_PDF_READY: 1,
  PROOF_SAMPLE_IN_PROGRESS: 1,
  PROOF_SAMPLE_SHIPPED: 1,
  CUSTOMER_PROOF_CONFIRMING: 1,
  PROOF_SAMPLE_RECEIVING: 1,
  REPROOF_REQUIRED: 1,
  PROOF_APPROVED: 2,
  WAITING_PLATE_RELEASE: 2,
  PLATE_RELEASED_BOM_LOCKED: 2,
  WAITING_PRODUCTION_ORDER: 2,
  PRODUCTION_INSTRUCTION_SENT: 2,
  PRODUCTION_IN_PROGRESS: 3,
  PRODUCTION_COMPLETED: 4,
  RECEIVED: 4,
  SHIPPED: 4,
  WAITING_PURCHASE_POSTING: 4,
  WAITING_FINAL_ESTIMATE: 4,
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK: 5,
  CUSTOMER_ORDER_NOT_RECEIVED: 5,
  SALES_DATA_NOT_IMPORTED: 5,
  POSTED: 6,
  COMPLETED: 6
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
  return flowSteps[index] ?? flowSteps[0];
}

function stepClass(index: number, activeIndex: number) {
  if (index < activeIndex) return 'is-done';
  if (index === activeIndex) return 'is-active';
  return 'is-todo';
}

function proofLabel(roundNo: number, reproofCount: number, firstProofDone: boolean) {
  if (reproofCount > 0) return `再校正 ${reproofCount}件`;
  if (roundNo > 1) return `第${roundNo}回校正`;
  if (firstProofDone || roundNo === 1) return '初回校正';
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
      statusLabel: flowLabel(currentIndex(caseItem)),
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
                    {flowSteps.map((step, index) => (
                      <span className={stepClass(index, activeIndex)} key={step}>{step}</span>
                    ))}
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
