export const CASE_STATUSES = {
  INQUIRY_DRAFT: '問い合わせ下書き',
  WAITING_SPEC_INPUT: '仕様入力待ち',
  WAITING_ESTIMATE: '概算原価確認待ち',
  ESTIMATE_PENDING_APPROVAL: '概算見積承認待ち',
  ESTIMATE_PENDING_CUSTOMER_CONFIRMATION: '概算見積顧客確認待ち',
  WAITING_ARTWORK: '入稿待ち',
  ARTWORK_REGISTERED: '入稿登録済み',
  PROOF_REQUEST_CREATED: '校正依頼準備中',
  PLATEMAKING_IN_PROGRESS: '制版処理中',
  PROOF_PDF_READY: '校正PDF完成',
  PROOF_SAMPLE_IN_PROGRESS: '校正品制作中',
  PROOF_SAMPLE_SHIPPED: '校正品発送済み',
  PROOF_SAMPLE_RECEIVING: '校正品受入・フィードバック登録中',
  CUSTOMER_PROOF_CONFIRMING: '顧客校正確認中',
  REPROOF_REQUIRED: '再校正必要',
  PROOF_APPROVED: '校了',
  SPEC_CHANGE_RECALCULATION: '仕様変更・再計算待ち',
  WAITING_PLATE_RELEASE: '下版待ち',
  PLATE_RELEASED_BOM_LOCKED: '下版済み/BOMロック済み',
  WAITING_PRODUCTION_ORDER: '生産指示待ち',
  PRODUCTION_INSTRUCTION_SENT: '生産連絡済み',
  PRODUCTION_IN_PROGRESS: '生産中',
  PRODUCTION_COMPLETED: '生産完了',
  SHIPPED: '出荷済み',
  RECEIVED: '入荷済み',
  WAITING_FINAL_ESTIMATE: '最終見積待ち',
  FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK: '最終見積顧客確認待ち',
  CUSTOMER_ORDER_NOT_RECEIVED: '顧客発注書未受領',
  WAITING_PURCHASE_POSTING: '仕入計上待ち',
  SALES_DATA_NOT_IMPORTED: '売上データ未取込',
  POSTED: '計上済み',
  COMPLETED: '完結済み',
  LOST_OR_CANCELLED: '失注/キャンセル'
} as const;

export type CaseStatus = keyof typeof CASE_STATUSES;

export const CASE_QUOTE_STATUSES = {
  FIRST_QUOTE_IN_PROGRESS: '初回見積中',
  REQUOTE_IN_PROGRESS: '再見積中',
  FINAL_QUOTE_IN_PROGRESS: '最終見積中',
  QUOTE_CONFIRMED: '入稿',
  QUOTE_TERMINATED: '見積終了'
} as const;

export type CaseQuoteStatus = keyof typeof CASE_QUOTE_STATUSES;

export type CaseType = 'NEW' | 'REPRINT';

export const CUSTOMER_ORDER_RECEIVED_STATUSES = ['未受領', '受領済', '後日提出予定', '不要'] as const;

export type CustomerOrderReceivedStatus = (typeof CUSTOMER_ORDER_RECEIVED_STATUSES)[number];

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
  productId?: number;
  specTemplateId?: number;
  salesUserId?: number;
  salesUserName?: string;
  caseType?: CaseType;
  sourceCaseId?: number;
  sourceCaseNo?: string;
  reprintRootCaseId?: number;
  reprintRootCaseNo?: string;
  reprintNo?: number;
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
  latestProofNo?: string;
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
