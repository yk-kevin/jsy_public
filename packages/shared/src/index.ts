export const CASE_STATUSES = {
  INQUIRY_DRAFT: '询价草稿',
  WAITING_SPEC_INPUT: '待规格录入',
  WAITING_ESTIMATE: '待概算核价',
  ESTIMATE_PENDING_APPROVAL: '概算报价待审批',
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION: '概算报价待客户确认',
  WAITING_ARTWORK: '待入稿',
  ARTWORK_REGISTERED: '入稿已登记',
  PROOF_REQUEST_CREATED: '打样请求草稿',
  PLATEMAKING_IN_PROGRESS: '制版处理中',
  PROOF_PDF_READY: '校正PDF完成',
  PROOF_SAMPLE_IN_PROGRESS: '校正品制作中',
  PROOF_SAMPLE_SHIPPED: '校正品已発送',
  PROOF_SAMPLE_RECEIVING: '校正品受入・客户反馈待登记',
  CUSTOMER_PROOF_CONFIRMING: '客户校正确认中',
  REPROOF_REQUIRED: '再校正',
  PROOF_APPROVED: '校了',
  SPEC_CHANGE_RECALCULATION: '规格变更待重算',
  WAITING_PLATE_RELEASE: '待下版',
  PLATE_RELEASED_BOM_LOCKED: '已下版/BOM已锁定',
  WAITING_PRODUCTION_ORDER: '待生产下达',
  PRODUCTION_INSTRUCTION_SENT: '生産連絡済み',
  PRODUCTION_IN_PROGRESS: '生产中',
  PRODUCTION_COMPLETED: '生産完了',
  SHIPPED: '已出荷',
  RECEIVED: '已入荷',
  WAITING_FINAL_ESTIMATE: '待最終見積',
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK: '最終見積待客户反馈登记',
  CUSTOMER_ORDER_NOT_RECEIVED: '顧客発注書未受领',
  WAITING_PURCHASE_POSTING: '待仕入计上',
  SALES_DATA_NOT_IMPORTED: '売上数据未取込',
  POSTED: '已计上',
  COMPLETED: '已完结',
  LOST_OR_CANCELLED: '失注/取消'
} as const;

export type CaseStatus = keyof typeof CASE_STATUSES;

export const CASE_QUOTE_STATUSES = {
  FIRST_QUOTE_IN_PROGRESS: '首轮报价中',
  REQUOTE_IN_PROGRESS: '再报价中',
  FINAL_QUOTE_IN_PROGRESS: '最终报价中',
  QUOTE_CONFIRMED: '报价已确定',
  QUOTE_TERMINATED: '报价终止'
} as const;

export type CaseQuoteStatus = keyof typeof CASE_QUOTE_STATUSES;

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
  customerId?: number;
  customerName: string;
  customerContactId?: number;
  salesUserId?: number;
  salesUserName?: string;
  productName: string;
  productCategory?: string;
  status: CaseStatus;
  statusLabel: string;
  quoteStatus?: CaseQuoteStatus;
  quoteStatusLabel?: string;
  quoteRoundNo?: number;
  expectedQuantity?: number;
  actualQuantity?: number;
  expectedQuantityCandidates?: number[];
  styleCount?: number;
  expectedDeliveryDate?: string;
  expectedDeliveryStartDate?: string;
  expectedDeliveryEndDate?: string;
  salesGroup?: string;
  currentQuoteVersionNo?: string;
  quoteVersionCount?: number;
  latestQuoteNo?: string;
  latestProofRoundNo?: number;
  reproofCount?: number;
  firstProofDone?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type QuoteInstruction = {
  quoteInstructionId: number;
  caseId: number;
  requestedBy?: number;
  productName: string;
  expectedQuantity: number;
  remark?: string;
  createdAt?: string;
};

export type QuoteStatus =
  | 'DRAFT'
  | 'CALCULATED'
  | 'PENDING_CUSTOMER_CONFIRMATION'
  | 'CUSTOMER_CONFIRMED'
  | 'CUSTOMER_REJECTED'
  | 'CHANGE_REQUESTED';

export type CostCalculation = {
  costCalculationId: number;
  caseId: number;
  quoteInstructionId: number;
  quantityTier: number;
  salesUnitPrice: number;
  salesAmount: number;
  costTotal: number;
  grossProfit: number;
  grossMarginRate: number;
  status: QuoteStatus;
  createdAt?: string;
};

export type QuoteDocument = {
  quoteDocumentId: number;
  caseId: number;
  quoteVersionId?: number;
  costCalculationId: number;
  customerName: string;
  productName?: string;
  specSummary?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  status: QuoteStatus;
  confirmationToken: string;
  remark?: string;
  sourceGridWorkbookId?: number;
  sourceGridSheetName?: string;
  sourceGridTemplateVersionId?: number;
  createdAt?: string;
};

export type QuoteConfirmationDecision =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CHANGE_REQUESTED';

export type QuoteConfirmation = {
  quoteDocumentId: number;
  caseId: number;
  token: string;
  customerName?: string;
  productName?: string;
  specSummary?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  decision: QuoteConfirmationDecision;
  comment?: string;
  respondedAt?: string;
};

export type ArtworkData = {
  artworkDataId: number;
  caseId: number;
  productName: string;
  designCount?: number;
  expectedQuantity?: number;
  artworkDataUrl: string;
  proofColorNotes?: string;
  proofQuantityNotes?: string;
  deliveryScheduleNotes?: string;
  customerComment?: string;
  registeredBy?: number;
  registeredAt?: string;
  createdAt?: string;
};

export type ProofStatus =
  | 'REQUESTED'
  | 'PLATEMAKING_IN_PROGRESS'
  | 'PENDING_CUSTOMER_CONFIRMATION'
  | 'CUSTOMER_APPROVED'
  | 'CHANGE_REQUESTED'
  | 'SPEC_CHANGE_REQUESTED';

export type ProofRequest = {
  proofRequestId: number;
  caseId: number;
  artworkDataId: number;
  managementNo?: string;
  requestDate?: string;
  requestedBy?: number;
  assigneeName?: string;
  productName: string;
  partSizesText?: string;
  designCount?: number;
  plannedDeliveryDate?: string;
  plannedQuantity?: string;
  directShipFlag: boolean;
  patternOutputFlag: boolean;
  machineMode?: string;
  colorSettingNotes?: string;
  proofArrivalDesiredAt?: string;
  requiredQuantity?: string;
  accessoriesNotes?: string;
  proofSpecNotes?: string;
  shippingAddressNotes?: string;
  remark?: string;
  status: ProofStatus;
  createdAt?: string;
};

export type ProofAsset = {
  proofAssetId: number;
  caseId: number;
  proofRequestId: number;
  versionNo: number;
  proofPdfUrl: string;
  proofDataUrl?: string;
  remark?: string;
  status: ProofStatus;
  confirmationToken: string;
  uploadedBy?: number;
  uploadedAt?: string;
  createdAt?: string;
};

export type ProofConfirmationDecision =
  | 'PENDING'
  | 'APPROVED'
  | 'CHANGE_REQUESTED'
  | 'SPEC_CHANGE_REQUESTED';

export type ProofConfirmation = {
  proofAssetId: number;
  proofRequestId: number;
  caseId: number;
  token: string;
  productName: string;
  proofPdfUrl: string;
  proofDataUrl?: string;
  versionNo: number;
  decision: ProofConfirmationDecision;
  comment?: string;
  respondedAt?: string;
};
