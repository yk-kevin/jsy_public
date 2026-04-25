export const CASE_STATUSES = {
  INQUIRY_DRAFT: '询价草稿',
  WAITING_SPEC_INPUT: '待规格录入',
  WAITING_ESTIMATE: '待概算核价',
  ESTIMATE_PENDING_APPROVAL: '概算报价待审批',
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION: '概算报价待客户确认',
  WAITING_ARTWORK: '待入稿',
  LOST_OR_CANCELLED: '失注/取消'
} as const;

export type CaseStatus = keyof typeof CASE_STATUSES;

export const SERVICE_ENDPOINTS = {
  core: '/api/core/v1',
  quote: '/api/quote/v1',
  production: '/api/production/v1',
  deliveryFinance: '/api/delivery-finance/v1',
  platform: '/api/platform/v1'
} as const;

export type CaseSummary = {
  caseId: number;
  caseNo: string;
  customerName: string;
  productName: string;
  status: CaseStatus;
  statusLabel: string;
  expectedQuantity?: number;
};

export type QuoteInstruction = {
  quoteInstructionId: number;
  caseId: number;
  productName: string;
  expectedQuantity: number;
  remark?: string;
};
