import type {
  ArtworkData,
  CaseStatus,
  CaseSummary,
  CostCalculation,
  ProofAsset,
  ProofConfirmation,
  ProofConfirmationDecision,
  ProofRequest,
  QuoteConfirmation,
  QuoteConfirmationDecision,
  QuoteDocument,
  QuoteInstruction
} from '@tcp/shared';

export type ApiClientOptions = {
  baseUrl?: string;
  fetcher?: typeof fetch;
  getAuthToken?: () => string | undefined;
  onUnauthorized?: () => void;
};

export type CreateCaseInput = {
  caseNo: string;
  customerId?: number;
  customerName: string;
  customerContactId?: number;
  salesUserId?: number;
  productName: string;
  productCategory?: string;
  expectedQuantity?: number;
  expectedQuantityCandidates?: number[];
  styleCount?: number;
  expectedDeliveryDate?: string;
  expectedDeliveryStartDate?: string;
  expectedDeliveryEndDate?: string;
  salesGroup?: string;
};

export type UpdateCaseInput = CreateCaseInput & {
  remark?: string;
};

export type CaseListFilters = {
  statusGroup?: string;
  caseNo?: string;
  customer?: string;
  deliveryStart?: string;
  deliveryEnd?: string;
  salesUserId?: number;
};

export type CreateQuoteInstructionInput = {
  caseId: number;
  requestedBy?: number;
  productName: string;
  expectedQuantity: number;
  remark?: string;
};

export type SetQuantityTiersInput = {
  quantities: number[];
};

export type TransitionCaseInput = {
  actorUserId?: number;
  targetStatus: CaseStatus;
  reason?: string;
  relatedDocumentType?: string;
  relatedDocumentId?: string;
  remark?: string;
};

export type CreateCostCalculationInput = {
  caseId: number;
  quoteInstructionId: number;
  quantityTier: number;
  salesUnitPrice: number;
  costTotal: number;
};

export type CreateQuoteDocumentInput = {
  caseId: number;
  costCalculationId: number;
  customerName: string;
  productName?: string;
  specSummary?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  remark?: string;
  approvedLowMargin?: boolean;
};

export type RespondQuoteConfirmationInput = {
  decision: Exclude<QuoteConfirmationDecision, 'PENDING'>;
  comment?: string;
};

export type CreateArtworkDataInput = {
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
};

export type CreateProofRequestInput = {
  caseId: number;
  artworkDataId: number;
  managementNo?: string;
  requestDate?: string;
  requestedBy?: number;
  assigneeUserId?: number;
  assigneeName?: string;
  productName: string;
  partSizesText?: string;
  designCount?: number;
  plannedDeliveryDate?: string;
  plannedQuantity?: string;
  directShipFlag?: boolean;
  patternOutputFlag?: boolean;
  machineMode?: string;
  colorSettingNotes?: string;
  proofArrivalDesiredAt?: string;
  requiredQuantity?: string;
  accessoriesNotes?: string;
  proofSpecNotes?: string;
  shippingAddressNotes?: string;
  remark?: string;
};

export type CreateProofAssetInput = {
  caseId: number;
  proofRequestId: number;
  versionNo: number;
  proofPdfUrl: string;
  proofDataUrl?: string;
  remark?: string;
  uploadedBy?: number;
};

export type RespondProofConfirmationInput = {
  decision: Exclude<ProofConfirmationDecision, 'PENDING'>;
  comment?: string;
};

export type PlatformRole = {
  roleCode: string;
  roleName: string;
  description?: string;
  effectiveRoleCode: string;
};

export type PlatformUser = {
  userId: number;
  userNo: string;
  loginId: string;
  displayName: string;
  roleCode: string;
  roleName: string;
  effectiveRoleCode: string;
  salesGroup?: string;
  managerUserId?: number;
  email?: string;
  department?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CreatePlatformUserInput = {
  userNo?: string;
  loginId: string;
  displayName: string;
  roleCode: string;
  salesGroup?: string;
  managerUserId?: number;
  email?: string;
  department?: string;
  status?: string;
  password?: string;
};

export type LoginInput = {
  loginId: string;
  password: string;
};

export type LoginResult = {
  token: string;
  user: PlatformUser;
};

export type DashboardData = {
  kpis: Array<{ title: string; value: number }>;
  todos: Array<{ no: string; title: string; ownerRole?: string; status: string }>;
  activities: Array<{ actor: string; action: string; color?: string; occurredAt: string }>;
  flowSteps: Array<{ title: string; detail: string; status: string }>;
  flowRows?: Array<{
    caseId: number;
    caseNo: string;
    customerName: string;
    productName: string;
    salesUserId?: number;
    salesUserName?: string;
    status: string;
    statusLabel: string;
    stepIndex: number;
    proofRoundNo: number;
    reproofCount: number;
    firstProofDone: boolean;
    pinned: boolean;
  }>;
  proofSummary?: { total: number; notStarted: number; firstProof: number; reproof: number };
  currentUserId?: number;
};

export type PlatformCustomer = {
  customerId: number;
  customerNo: string;
  customerName: string;
  contactName?: string;
  contactDepartment?: string;
  postalCode?: string;
  email?: string;
  phone?: string;
  address?: string;
  paymentTerms?: string;
  salesOwner?: string;
  salesCustomerCode?: string;
  customerShortName?: string;
  deliveryDestinationCode?: string;
  deliveryDestinationShortName?: string;
  paymentType?: string;
  salesPersonCode?: string;
  status: string;
  remark?: string;
};

export type PlatformCustomerContact = {
  contactId: number;
  customerId: number;
  customerName: string;
  contactName: string;
  department?: string;
  positionName?: string;
  email?: string;
  phone?: string;
  remark?: string;
  status: string;
};

export type PlatformProductType = {
  productTypeId: number;
  productTypeName: string;
  status: string;
};

export type PlatformProduct = {
  productId: number;
  productCode: string;
  productCategory: string;
  productName: string;
  sizeText?: string;
  material?: string;
  printMethod?: string;
  processMethod?: string;
  defaultProductionRoute?: string;
  itemName1?: string;
  itemName2?: string;
  defaultPackingType?: string;
  qtyPerCase?: number;
  status: string;
};

export type PlatformFactory = {
  factoryId: number;
  factoryCode: string;
  factoryName: string;
  factoryType: string;
  contactName?: string;
  postalCode?: string;
  phone?: string;
  email?: string;
  address?: string;
  notificationMethod?: string;
  faxRequired: boolean;
  systemNotificationSupported: boolean;
  overseasImportCostRequired: boolean;
  status: string;
};

export type PlatformPart = {
  partId: number;
  partCode: string;
  partName: string;
  parentPartId?: number;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformMaterial = {
  materialId: number;
  materialCode: string;
  materialName: string;
  materialCategory?: string;
  parentMaterialId?: number;
  defaultUnit?: string;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformProcess = {
  processId: number;
  processCode: string;
  processName: string;
  processCategory?: string;
  defaultUnit?: string;
  status: string;
  remark?: string;
};

export type PlatformSizeOption = {
  sizeOptionId: number;
  sizeCode: string;
  sizeText: string;
  verticalMm?: number;
  horizontalMm?: number;
  heightMm?: number;
  status: string;
  remark?: string;
};

export type PlatformPrintSpec = {
  printSpecId: number;
  printSpecCode: string;
  printSpecText: string;
  frontColor?: string;
  backColor?: string;
  status: string;
  remark?: string;
};

export type PlatformPartMaterialOption = {
  optionId: number;
  optionCode: string;
  partId: number;
  partName: string;
  materialId: number;
  materialName: string;
  materialCategory?: string;
  defaultSizeOptionId?: number;
  defaultSizeText?: string;
  defaultPrintSpecId?: number;
  defaultPrintSpecText?: string;
  defaultProcessorName?: string;
  defaultUnit?: string;
  requiresSize: boolean;
  requiresPrint: boolean;
  requiresProcess: boolean;
  defaultOrderQtyFormula?: string;
  defaultUnitPrice?: number;
  status: string;
  remark?: string;
  sizeOptions: PlatformSizeOption[];
  printOptions: PlatformPrintSpec[];
  processOptions: PlatformProcess[];
  processorOptions: PlatformPartMaterialProcessorOption[];
};

export type PlatformPartMaterialProcessorOption = {
  optionProcessorId: number;
  processorId: number;
  processorName: string;
  supplierPriceId?: number;
  unit?: string;
  currency?: string;
  unitPrice?: number;
  isDefault: boolean;
  status: string;
  remark?: string;
  priceOptions: PlatformPartMaterialPriceOption[];
};

export type PlatformPartMaterialPriceOption = {
  supplierPriceId: number;
  sizeOptionId?: number;
  sizeText?: string;
  printSpecId?: number;
  printSpecText?: string;
  processId?: number;
  processName?: string;
  unit: string;
  currency: string;
  unitPrice: number;
  validFrom?: string;
  validTo?: string;
};

export type PlatformSupplierPrice = {
  supplierPriceId: number;
  supplierId: number;
  supplierName: string;
  partMaterialOptionId?: number;
  optionCode?: string;
  partId?: number;
  partName?: string;
  materialId?: number;
  materialName?: string;
  sizeOptionId?: number;
  sizeText?: string;
  printSpecId?: number;
  printSpecText?: string;
  processId?: number;
  processName?: string;
  unit: string;
  currency: string;
  unitPrice: number;
  validFrom?: string;
  validTo?: string;
  status: string;
  remark?: string;
};

export type PlatformFile = {
  fileId: number;
  bucketName: string;
  objectKey: string;
  originalFileName: string;
  contentType?: string;
  fileSize: number;
  businessDomain?: string;
  businessType?: string;
  businessId?: string;
  uploadedBy?: number;
  uploadedAt?: string;
};

export type BusinessFile = {
  id: number;
  bizType: string;
  bizId: string;
  caseId?: number;
  fileType: string;
  fileName: string;
  fileUrl?: string;
  fileSize?: number;
  mimeType?: string;
  storageProvider?: string;
  storageKey?: string;
  uploadedBy?: number;
  uploadedAt?: string;
  remark?: string;
};

export type EstimateDetail = {
  caseBrief: {
    caseId: number;
    caseNo: string;
    customerName: string;
    salesUserName?: string;
    productName: string;
    productCategory?: string;
    status: string;
    expectedQuantity?: number;
    expectedQuantityCandidates?: number[];
    styleCount?: number;
    expectedDeliveryDate?: string;
  };
  versions: Array<{ quoteVersionId: number; versionNo: string; status: string; changedBy?: string; changeSummary?: string; createdAt?: string }>;
  currentVersion: { quoteVersionId: number; versionNo: string; status: string; changedBy?: string; changeSummary?: string; createdAt?: string };
  quantityTiers: Array<{ quantityTierId: number; quantity: number; unitPrice: number; amount: number; previousDiffRate?: string }>;
  costItems: Array<{ costItemId: number; itemCategory: string; vendorName?: string; amount: number; note?: string }>;
  quoteDocuments: Array<{
    quoteDocumentId: number;
    caseId: number;
    quoteVersionId?: number;
    customerName: string;
    productName: string;
    quantity?: number;
    unitPrice?: number;
    totalAmount: number;
    status: string;
    confirmationToken: string;
    remark?: string;
    sourceGridWorkbookId?: number;
    sourceGridSheetName?: string;
    sourceGridTemplateVersionId?: number;
  }>;
  feedback: Array<{ feedbackId: number; decision: string; comment?: string; registeredAt?: string }>;
};

export type CostTemplate = {
  id: number;
  name: string;
  productType?: string;
  isDefault: boolean;
  status: string;
};

export type CaseCostWorkbook = {
  id: number;
  caseId: number;
  templateId: number;
  status: string;
  sheets: CostSheet[];
};

export type CostSheet = {
  id: number;
  sheetName: string;
  quantity: number;
  status: string;
  recommended: boolean;
  summary: CostSheetSummary;
  rows: CostRow[];
  packaging: string[];
  patternBreakdown: string[];
  calculationCheck: { status: string; message: string };
};

export type CostSheetSummary = {
  unitPrice: number;
  salesTotal: number;
  costTotal?: number;
  costUnit?: number;
  marginRate?: number;
};

export type CostRow = {
  id: number;
  partId?: number;
  part: string;
  materialId?: number;
  material?: string;
  size?: string;
  printColor?: string;
  processId?: number;
  process?: string;
  supplierId?: number;
  supplier?: string;
  supplierPriceId?: number;
  orderQuantity: number;
  unitCost: number;
  amount: number;
  note?: string;
};

export type GridTemplate = {
  templateVersionId: number;
  templateName: string;
  productType?: string;
  versionNo: string;
  status: string;
  visibility: string;
  ownerUserId?: number;
  parentTemplateVersionId?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type GridTemplateDetail = {
  template: GridTemplate;
  sheets: GridTemplateSheet[];
  mappings?: GridTemplateOutputMapping[];
};

export type UpdateGridTemplateInput = {
  templateName?: string;
  productType?: string;
  versionNo?: string;
  visibility?: string;
  sheets?: GridTemplateSheetUpdateInput[];
  mappings?: GridTemplateOutputMappingUpdateInput[];
};

export type GridTemplateSheetUpdateInput = {
  id: number;
  sheetName?: string;
  sheetRole?: string;
  rows?: GridTemplateRowUpdateInput[];
  columns?: GridTemplateColumnUpdateInput[];
  cells?: GridTemplateCellUpdateInput[];
};

export type GridTemplateRowUpdateInput = {
  id?: number;
  rowKey?: string;
  rowNo?: number;
  label?: string;
};

export type GridTemplateColumnUpdateInput = {
  id?: number;
  columnKey?: string;
  columnRef?: string;
  label?: string;
  valueType?: string;
  sourceType?: string;
  sourceField?: string;
};

export type GridTemplateCellUpdateInput = {
  id?: number;
  rowKey?: string;
  columnKey?: string;
  cellRef?: string;
  cellRole?: string;
  valueType?: string;
  defaultValue?: string;
  formulaText?: string;
  editable?: boolean;
  sensitive?: boolean;
};

export type GridTemplateOutputMappingUpdateInput = {
  mappingId: number;
  targetScope?: string;
  targetField?: string;
  sourceSheetName?: string;
  sourceCellRef?: string;
  valueType?: string;
  sensitive?: boolean;
};

export type GridTemplateOutputMapping = {
  mappingId: number;
  templateVersionId?: number;
  targetScope: string;
  targetField: string;
  sourceSheetName?: string;
  sourceCellRef: string;
  valueType: string;
  sensitive: boolean;
  sortOrder?: number;
};

export type GridTemplateSheet = {
  id: number;
  sheetName: string;
  sheetRole: string;
  rows: GridTemplateRow[];
  columns: GridTemplateColumn[];
  cells: GridTemplateCell[];
};

export type GridTemplateRow = {
  id: number;
  rowKey: string;
  rowNo: number;
  label: string;
};

export type GridTemplateColumn = {
  id: number;
  columnKey: string;
  columnRef: string;
  label: string;
  valueType: string;
  sourceType?: string;
  sourceField?: string;
};

export type GridTemplateCell = {
  id: number;
  rowKey: string;
  columnKey: string;
  cellRef: string;
  cellRole: string;
  valueType: string;
  defaultValue?: string;
  formulaText?: string;
  editable: boolean;
  sensitive: boolean;
};

export type QuoteVersion = {
  quoteVersionId: number;
  versionNo: string;
  status: string;
  changedBy?: string;
  changeSummary?: string;
  createdAt?: string;
};

export type GridWorkbook = {
  id: number;
  caseId: number;
  quoteVersionId: number;
  templateVersionId: number;
  status: string;
  readonly: boolean;
  sheets: GridSheet[];
};

export type GridSheet = {
  id: number;
  sheetName: string;
  sheetRole: string;
  rows: GridRow[];
  columns: GridColumn[];
  cells: GridCell[];
};

export type GridRow = {
  rowKey: string;
  rowNo: number;
  label: string;
};

export type GridColumn = {
  columnKey: string;
  columnRef: string;
  label: string;
  valueType: string;
};

export type GridCell = {
  id: number;
  rowKey: string;
  columnKey: string;
  cellRef: string;
  cellRole: string;
  valueType: string;
  rawValue?: string;
  formulaText?: string;
  calculatedValue?: string;
  errorMessage?: string;
  editable: boolean;
  sensitive: boolean;
  overridden: boolean;
};

export type QuoteRecipient = {
  name?: string;
  email?: string;
  department?: string;
};

export type QuoteLine = {
  id?: number;
  sourceSheetId?: number;
  sourceGridWorkbookId?: number;
  sourceGridSheetName?: string;
  sourceQuantityCellRef?: string;
  sourceUnitPriceCellRef?: string;
  sourceAmountCellRef?: string;
  enabled: boolean;
  spec?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type QuoteSendHistory = {
  id: number;
  sentAt: string;
  recipientName?: string;
  recipientEmail?: string;
  attachmentType: string;
  sentBy?: string;
  sendMethod?: string;
};

export type QuoteDocumentDraft = {
  id?: number;
  caseId: number;
  quoteVersionId?: number;
  quoteDocumentId?: number;
  quoteNo?: string;
  status: string;
  sourceGridWorkbookId?: number;
  sourceGridSheetName?: string;
  sourceGridTemplateVersionId?: number;
  quoteDate?: string;
  validUntilText?: string;
  deliveryDateText?: string;
  deliveryPlaceText?: string;
  paymentTermsText?: string;
  taxNoteText?: string;
  displayProductName?: string;
  bodySpecText?: string;
  backingSpecText?: string;
  assemblyMethodText?: string;
  remarks?: string;
  lines: QuoteLine[];
  recipient: QuoteRecipient;
  sendHistory?: QuoteSendHistory[];
};

export type ProofListItem = {
  proofRequestId: number;
  proofNo: string;
  caseNo: string;
  customerName: string;
  productName: string;
  plannedDeliveryDate?: string;
  status: string;
  assigneeName?: string;
  factoryName?: string;
  roundNo?: number;
  reproofCount?: number;
  firstProofDone?: boolean;
  reproofReasonTypes?: string;
};

export type ProofDetail = {
  main: {
    proofRequestId: number;
    proofNo: string;
    caseId: number;
    caseNo: string;
    customerName: string;
    productName: string;
    requestDate?: string;
    plannedDeliveryDate?: string;
    plannedQuantity?: string;
    colorSettingNotes?: string;
    shippingAddressNotes?: string;
    remark?: string;
    status: string;
    assigneeName?: string;
    roundNo: number;
    parentProofNo?: string;
    reproofReasonTypes?: string;
    reproofComment?: string;
  };
  handoff: { proofHandoffId: number; prepressStatus: string; factoryShareStatus: string; sharedAt?: string; assigneeName?: string };
  handoffFiles: Array<{ id: number; fileRole: string; fileName: string; ownerName?: string; status: string }>;
  receiving: { proofReceivingId: number; receivedDate?: string; receiverName?: string; receivedQuantity?: number; appearanceResult?: string; trackingNo?: string; deliveryCompany?: string; shippedDate?: string; arrivedDate?: string; status: string; remark?: string };
  sorting: Array<{ sortingId: number; destinationName: string; quantity: number; deliveryMethod?: string; status: string }>;
  feedback: Array<{ sampleFeedbackId: number; decision: string; reasons?: string; comment?: string; registeredAt?: string }>;
  rounds?: Array<{ proofRequestId: number; proofNo: string; roundNo: number; status: string; parentProofNo?: string; reproofReasonTypes?: string; reproofComment?: string }>;
};
export type ReproofResult = { proofRequestId: number; proofNo: string; roundNo: number; parentProofNo?: string; proof: ProofDetail };

export type FinalEstimate = {
  finalEstimateId: number;
  caseId: number;
  caseNo: string;
  customerName: string;
  productName: string;
  productionRoute?: string;
  shippingScheduledDate?: string;
  status: string;
  finalQuantity: number;
  unitPrice: number;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  remark?: string;
};

export type PlateRelease = { plateReleaseId: number; caseId: number; approvalContent?: string; finalSpec?: string; massQuantity?: number; deliverySchedule?: string; productionRoute?: string; factoryName?: string; status: string };
export type ProductionInstruction = { productionInstructionId: number; caseId: number; notificationMethod?: string; status: string; factoryName?: string; sentAt?: string; faxMarkedAt?: string };
export type ProductionStatusHistory = { id: number; caseId: number; productionInstructionId: number; fromStatus?: string; toStatus: string; action: string; operator?: number; operatedAt?: string; remark?: string };
export type PurchaseReceiving = { purchaseReceivingId: number; caseId: number; factoryName?: string; shippedDate?: string; receivedDate?: string; receivedQuantity?: number; inspectionResult?: string; purchaseOrderChecked: boolean; finalChecked: boolean; status: string; voucherNo?: string; importStatus?: string; importedAt?: string };
export type CustomerOrder = { customerOrderId: number; caseId: number; caseNo: string; customerName: string; finalTotalAmount?: number; orderNo?: string; receivedStatus: string; receivedDate?: string; customerContactName?: string; amountChecked: boolean; quantityChecked: boolean; fileId?: number; remark?: string };
export type SalesImport = { salesImportId: number; caseId: number; caseNo: string; customerName: string; customerOrderNo?: string; finalTotalAmount?: number; salesVoucherNo?: string; importStatus: string; aladdinPostingStatus?: string; importedAt?: string };
export type SalesExportHistory = { exportHistoryId: number; caseId: number; customerOrderId?: number; salesImportId?: number; fileName: string; fileUrl?: string; exportType: string; exportStatus: string; amount?: number; taxAmount?: number; totalAmount?: number; exportedBy?: number; exportedAt?: string; aladdinImportStatus?: string; aladdinVoucherNo?: string; remark?: string };
export type SalesImportPreview = {
  headers: string[];
  checks: Array<{ key: string; label: string; ok: boolean; detail: string }>;
  missingFields: string[];
  detail: Record<string, string | number>;
  amountValid: boolean;
};
export type CompletionCheck = { completionCheckId: number; checkName: string; detail?: string; status: string };
export type CaseCompletion = { caseId: number; canComplete: boolean; caseStatus: string; checks: Array<{ name: string; passed: boolean; status: string; detail?: string }> };

const jsonHeaders = { 'content-type': 'application/json' };

export class TcpApiClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;
  private readonly getAuthToken?: () => string | undefined;
  private readonly onUnauthorized?: () => void;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? '';
    this.fetcher = options.fetcher ?? ((input, init) => globalThis.fetch(input, init));
    this.getAuthToken = options.getAuthToken;
    this.onUnauthorized = options.onUnauthorized;
  }

  async listCases(filters: CaseListFilters = {}): Promise<CaseSummary[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value) !== '') {
        params.set(key, String(value));
      }
    });
    const query = params.toString();
    return this.request(`/api/core/v1/cases${query ? `?${query}` : ''}`);
  }

  async createCase(input: CreateCaseInput): Promise<CaseSummary> {
    return this.request('/api/core/v1/cases', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateCase(caseId: number, input: UpdateCaseInput): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async copyCase(caseId: number): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}/copy`, { method: 'POST' });
  }

  async getCase(caseId: number): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}`);
  }

  async getCaseByNo(caseNo: string): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/by-no/${encodeURIComponent(caseNo)}`);
  }

  async getDashboard(): Promise<DashboardData> {
    return this.request('/api/core/v1/dashboard');
  }

  async transitionCase(caseId: number, input: TransitionCaseInput): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}/transitions`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteInstructions(caseId: number): Promise<QuoteInstruction[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/instructions`);
  }

  async createQuoteInstruction(input: CreateQuoteInstructionInput): Promise<QuoteInstruction> {
    return this.request('/api/quote/v1/instructions', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listCostCalculations(caseId: number): Promise<CostCalculation[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/cost-calculations`);
  }

  async createCostCalculation(input: CreateCostCalculationInput): Promise<CostCalculation> {
    return this.request('/api/quote/v1/cost-calculations', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteDocuments(caseId: number): Promise<QuoteDocument[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-documents`);
  }

  async createQuoteDocument(input: CreateQuoteDocumentInput): Promise<QuoteDocument> {
    return this.request('/api/quote/v1/quote-documents', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getQuoteConfirmation(token: string): Promise<QuoteConfirmation> {
    return this.request(`/api/quote/v1/customer-confirmations/${token}`);
  }

  async respondQuoteConfirmation(
    token: string,
    input: RespondQuoteConfirmationInput
  ): Promise<QuoteConfirmation> {
    return this.request(`/api/quote/v1/customer-confirmations/${token}/responses`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listArtworkData(caseId: number): Promise<ArtworkData[]> {
    return this.request(`/api/production/v1/cases/${caseId}/artwork-data`);
  }

  async createArtworkData(input: CreateArtworkDataInput): Promise<ArtworkData> {
    return this.request('/api/production/v1/artwork-data', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProofRequests(caseId: number): Promise<ProofRequest[]> {
    return this.request(`/api/production/v1/cases/${caseId}/proof-requests`);
  }

  async createProofRequest(input: CreateProofRequestInput): Promise<ProofRequest> {
    return this.request('/api/production/v1/proof-requests', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProofAssets(caseId: number): Promise<ProofAsset[]> {
    return this.request(`/api/production/v1/cases/${caseId}/proof-assets`);
  }

  async createProofAsset(input: CreateProofAssetInput): Promise<ProofAsset> {
    return this.request('/api/production/v1/proof-assets', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getProofConfirmation(token: string): Promise<ProofConfirmation> {
    return this.request(`/api/production/v1/proof-confirmations/${token}`);
  }

  async respondProofConfirmation(
    token: string,
    input: RespondProofConfirmationInput
  ): Promise<ProofConfirmation> {
    return this.request(`/api/production/v1/proof-confirmations/${token}/responses`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listPlatformRoles(): Promise<PlatformRole[]> {
    return this.request('/api/platform/v1/roles');
  }

  async listPlatformUsers(): Promise<PlatformUser[]> {
    return this.request('/api/platform/v1/users');
  }

  async createPlatformUser(input: CreatePlatformUserInput): Promise<PlatformUser> {
    return this.request('/api/platform/v1/users', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createPlatformUsersBatch(input: CreatePlatformUserInput[]): Promise<{ createdCount: number; users: PlatformUser[] }> {
    return this.request('/api/platform/v1/users/batch', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ users: input })
    });
  }

  async login(input: LoginInput): Promise<LoginResult> {
    return this.request('/api/platform/v1/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getCurrentPlatformUser(loginId?: string): Promise<PlatformUser> {
    return this.request('/api/platform/v1/auth/me');
  }

  async listCustomers(): Promise<PlatformCustomer[]> {
    return this.request('/api/platform/v1/masters/customers');
  }

  async createCustomer(input: Partial<PlatformCustomer>): Promise<PlatformCustomer> {
    return this.request('/api/platform/v1/masters/customers', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listCustomerContacts(customerId?: number): Promise<PlatformCustomerContact[]> {
    return customerId
      ? this.request(`/api/platform/v1/masters/customers/${customerId}/contacts`)
      : this.request('/api/platform/v1/masters/customer-contacts');
  }

  async createCustomerContact(input: Partial<PlatformCustomerContact> & { customerId: number; contactName: string }): Promise<PlatformCustomerContact> {
    return this.request('/api/platform/v1/masters/customer-contacts', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProducts(): Promise<PlatformProduct[]> {
    return this.request('/api/platform/v1/masters/products');
  }

  async createProduct(input: Partial<PlatformProduct>): Promise<PlatformProduct> {
    return this.request('/api/platform/v1/masters/products', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProductTypes(): Promise<PlatformProductType[]> {
    return this.request('/api/platform/v1/masters/product-types');
  }

  async createProductType(input: Partial<PlatformProductType> & { productTypeName: string }): Promise<PlatformProductType> {
    return this.request('/api/platform/v1/masters/product-types', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listFactories(): Promise<PlatformFactory[]> {
    return this.request('/api/platform/v1/masters/factories');
  }

  async createFactory(input: Partial<PlatformFactory>): Promise<PlatformFactory> {
    return this.request('/api/platform/v1/masters/factories', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listParts(): Promise<PlatformPart[]> {
    return this.request('/api/platform/v1/masters/parts');
  }

  async createPart(input: Partial<PlatformPart> & { partName: string }): Promise<PlatformPart> {
    return this.request('/api/platform/v1/masters/parts', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listMaterials(): Promise<PlatformMaterial[]> {
    return this.request('/api/platform/v1/masters/materials');
  }

  async createMaterial(input: Partial<PlatformMaterial> & { materialName: string }): Promise<PlatformMaterial> {
    return this.request('/api/platform/v1/masters/materials', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProcesses(): Promise<PlatformProcess[]> {
    return this.request('/api/platform/v1/masters/processes');
  }

  async createProcess(input: Partial<PlatformProcess> & { processName: string }): Promise<PlatformProcess> {
    return this.request('/api/platform/v1/masters/processes', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listSizeOptions(): Promise<PlatformSizeOption[]> {
    return this.request('/api/platform/v1/masters/size-options');
  }

  async createSizeOption(input: Partial<PlatformSizeOption> & { sizeText: string }): Promise<PlatformSizeOption> {
    return this.request('/api/platform/v1/masters/size-options', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listPrintSpecs(): Promise<PlatformPrintSpec[]> {
    return this.request('/api/platform/v1/masters/print-specs');
  }

  async createPrintSpec(input: Partial<PlatformPrintSpec> & { printSpecText: string }): Promise<PlatformPrintSpec> {
    return this.request('/api/platform/v1/masters/print-specs', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listPartMaterialOptions(): Promise<PlatformPartMaterialOption[]> {
    return this.request('/api/platform/v1/masters/part-material-options');
  }

  async createPartMaterialOption(
    input: Partial<PlatformPartMaterialOption> & {
      partId: number;
      materialId: number;
      sizeOptionIds?: number[];
      printSpecIds?: number[];
      processIds?: number[];
      processorIds?: number[];
    }
  ): Promise<PlatformPartMaterialOption> {
    return this.request('/api/platform/v1/masters/part-material-options', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listSupplierPrices(): Promise<PlatformSupplierPrice[]> {
    return this.request('/api/platform/v1/masters/supplier-prices');
  }

  async createSupplierPrice(input: Partial<PlatformSupplierPrice> & { supplierId: number; unitPrice: number }): Promise<PlatformSupplierPrice> {
    return this.request('/api/platform/v1/masters/supplier-prices', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async uploadFile(file: File, meta: { businessDomain?: string; businessType?: string; businessId?: string } = {}): Promise<PlatformFile> {
    const formData = new FormData();
    formData.append('file', file);
    Object.entries(meta).forEach(([key, value]) => {
      if (value) {
        formData.append(key, value);
      }
    });
    return this.request('/api/platform/v1/files', {
      method: 'POST',
      body: formData
    });
  }

  async uploadBusinessFile(file: File, meta: { bizType: string; bizId: string; caseId?: number; fileType: string; remark?: string }): Promise<BusinessFile> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bizType', meta.bizType);
    formData.append('bizId', meta.bizId);
    formData.append('fileType', meta.fileType);
    if (meta.caseId !== undefined) {
      formData.append('caseId', String(meta.caseId));
    }
    if (meta.remark) {
      formData.append('remark', meta.remark);
    }
    return this.request('/api/files/upload', {
      method: 'POST',
      body: formData
    });
  }

  async listBusinessFiles(bizType: string, bizId: string): Promise<BusinessFile[]> {
    return this.request(`/api/files?bizType=${encodeURIComponent(bizType)}&bizId=${encodeURIComponent(bizId)}`);
  }

  async deleteBusinessFile(fileId: number): Promise<void> {
    await this.requestNoContent(`/api/files/${fileId}`, { method: 'DELETE' });
  }

  async getEstimateDetail(caseId: number): Promise<EstimateDetail> {
    return this.request(`/api/quote/v1/cases/${caseId}/estimate-detail`);
  }

  async listCostTemplates(): Promise<CostTemplate[]> {
    return this.request('/api/quote/v1/cost-templates');
  }

  async listCostGridTemplates(): Promise<GridTemplate[]> {
    return this.request('/api/quote/v1/cost-grid-templates');
  }

  async getCostGridTemplate(templateVersionId: number): Promise<GridTemplateDetail> {
    return this.request(`/api/quote/v1/cost-grid-templates/${templateVersionId}`);
  }

  async updateCostGridTemplate(templateVersionId: number, input: UpdateGridTemplateInput): Promise<GridTemplateDetail> {
    return this.request(`/api/quote/v1/cost-grid-templates/${templateVersionId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteVersions(caseId: number): Promise<QuoteVersion[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions`);
  }

  async createQuoteVersion(caseId: number, input: { sourceVersionId?: number; versionNo?: string; changeSummary?: string } = {}): Promise<QuoteVersion> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async lockQuoteVersion(caseId: number, quoteVersionId: number): Promise<QuoteVersion> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions/${quoteVersionId}/lock`, {
      method: 'POST'
    });
  }

  async setCaseQuantityTiers(caseId: number, quantities: number[]): Promise<EstimateDetail['quantityTiers']> {
    return this.request(`/api/quote/v1/cases/${caseId}/quantity-tiers`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ quantities })
    });
  }

  async getGridWorkbookByVersion(caseId: number, quoteVersionId: number): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions/${quoteVersionId}/grid-workbook`);
  }

  async createGridWorkbook(caseId: number, quoteVersionId: number, input: { templateVersionId?: number }): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions/${quoteVersionId}/grid-workbook`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getGridWorkbook(workbookId: number): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}`);
  }

  async updateGridWorkbookCells(workbookId: number, cells: Array<{ sheetName: string; cellRef: string; rawValue?: string; formulaText?: string }>): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/cells`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify({ cells })
    });
  }

  async addGridWorkbookRow(workbookId: number, input: { sheetName: string; label?: string }): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/rows`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteGridWorkbookRow(workbookId: number, input: { sheetName: string; rowKey: string }): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/rows`, {
      method: 'DELETE',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveGridWorkbookAsTemplate(workbookId: number, input: { templateName: string; productType?: string }): Promise<GridTemplate> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/save-as-template`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async publishCostGridTemplate(templateVersionId: number): Promise<GridTemplate> {
    return this.request(`/api/quote/v1/cost-grid-templates/${templateVersionId}/publish`, { method: 'POST' });
  }

  async generateQuoteDocumentFromGridWorkbook(workbookId: number, input: { sheetName?: string }): Promise<EstimateDetail['quoteDocuments'][number]> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/quote-document`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getCaseCostWorkbook(caseId: number): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cases/${caseId}/cost-workbook`);
  }

  async uploadCostExcel(caseId: number, file: File, templateId?: number): Promise<CaseCostWorkbook> {
    const formData = new FormData();
    formData.append('file', file);
    if (templateId !== undefined) {
      formData.append('templateId', String(templateId));
    }
    return this.request(`/api/quote/v1/cases/${caseId}/cost-workbook/excel`, {
      method: 'POST',
      body: formData
    });
  }

  async parseCostWorkbook(caseId: number, templateId?: number): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cases/${caseId}/cost-workbook/parse`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ templateId })
    });
  }

  async saveCaseCostWorkbook(workbook: CaseCostWorkbook): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cost-workbooks/${workbook.id}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(workbook)
    });
  }

  async recalculateCaseCostWorkbook(workbookId: number, input: { templateId?: number } = {}): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cost-workbooks/${workbookId}/recalculate`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveAsCostTemplate(workbookId: number): Promise<CostTemplate> {
    return this.request(`/api/quote/v1/cost-workbooks/${workbookId}/templates`, { method: 'POST' });
  }

  async exportCaseCostExcel(workbookId: number, sheetId?: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/cost-workbooks/${workbookId}/export`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ sheetId })
    });
  }

  async copyCostSheet(sheetId: number, sourceSheetId: number): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cost-sheets/${sheetId}/copy`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ sourceSheetId })
    });
  }

  async updateCostSheetCell(sheetId: number, rowId: number, input: { field: keyof CostRow; value: string | number }): Promise<CaseCostWorkbook> {
    return this.request(`/api/quote/v1/cost-sheets/${sheetId}/rows/${rowId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async generateEstimateQuoteFromWorkbook(workbookId: number, input: { caseId: number; sheetId?: number }): Promise<EstimateDetail['quoteDocuments'][number]> {
    return this.request(`/api/quote/v1/cost-workbooks/${workbookId}/quote-document`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getQuoteDocumentDraft(caseId: number): Promise<QuoteDocumentDraft> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-draft`);
  }

  async getQuoteDocumentDraftByVersion(caseId: number, quoteVersionId: number): Promise<QuoteDocumentDraft> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions/${quoteVersionId}/quote-draft`);
  }

  async saveQuoteDocumentDraft(caseId: number, draft: QuoteDocumentDraft): Promise<QuoteDocumentDraft> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-draft`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(draft)
    });
  }

  async generateQuoteDocumentFromDraft(caseId: number, draft: QuoteDocumentDraft): Promise<QuoteDocumentDraft> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-draft/generate`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(draft)
    });
  }

  async exportQuoteExcel(quoteDraftId: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/quote-drafts/${quoteDraftId}/excel`, { method: 'POST' });
  }

  async exportQuotePdf(quoteDraftId: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/quote-drafts/${quoteDraftId}/pdf`, { method: 'POST' });
  }

  async sendQuoteToCustomer(quoteDraftId: number, input: { attachmentType: string; recipientName?: string; recipientEmail: string }): Promise<QuoteSendHistory> {
    return this.request(`/api/quote/v1/quote-drafts/${quoteDraftId}/send`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteSendHistory(quoteDraftId: number): Promise<QuoteSendHistory[]> {
    return this.request(`/api/quote/v1/quote-drafts/${quoteDraftId}/send-history`);
  }

  async registerQuoteFeedback(input: { caseId: number; quoteDocumentId?: number; decision: string; comment?: string }): Promise<EstimateDetail> {
    return this.request('/api/quote/v1/quote-feedback', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async generateQuotePdf(quoteDocumentId: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/quote-documents/${quoteDocumentId}/pdf`, { method: 'POST' });
  }

  async getFinalEstimate(caseId: number): Promise<FinalEstimate> {
    return this.request(`/api/quote/v1/cases/${caseId}/final-estimate`);
  }

  async sendFinalEstimate(finalEstimateId: number): Promise<FinalEstimate> {
    return this.request(`/api/quote/v1/final-estimates/${finalEstimateId}/send`, { method: 'POST' });
  }

  async registerFinalFeedback(input: { finalEstimateId: number; caseId: number; decision: string; comment?: string }): Promise<FinalEstimate> {
    return this.request('/api/quote/v1/final-feedback', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async generateFinalQuotePdf(caseId: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/final-quotes/${caseId}/pdf`, { method: 'POST' });
  }

  async listProofs(): Promise<ProofListItem[]> {
    return this.request('/api/production/v1/proofs');
  }

  async getProof(proofNo: string): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}`);
  }

  async sendProofToPrepress(proofRequestId: number): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/send-prepress`, { method: 'POST' });
  }

  async shareProofToFactory(proofRequestId: number): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/share-factory`, { method: 'POST' });
  }

  async registerSampleFeedback(proofReceivingId: number, input: { decision: string; reasons?: string; comment?: string }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-receivings/${proofReceivingId}/feedback`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createReproof(proofNo: string, input: { reasonTypes: string[]; comment?: string; copyFiles?: boolean; desiredDueDate?: string; sampleCount?: number; colorCount?: number }): Promise<ReproofResult> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/reproof`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getPlateRelease(caseId: number): Promise<PlateRelease> {
    return this.request(`/api/production/v1/plate-releases/${caseId}`);
  }

  async createPlateRelease(input: Partial<PlateRelease> & { caseId: number; proofRequestId?: number; factoryId?: number }): Promise<PlateRelease> {
    return this.request('/api/production/v1/plate-releases', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getProductionInstruction(caseId: number): Promise<ProductionInstruction> {
    return this.request(`/api/production/v1/production-instructions/${caseId}`);
  }

  async sendProductionInstruction(instructionId: number): Promise<ProductionInstruction> {
    return this.request(`/api/production/v1/production-instructions/${instructionId}/send`, { method: 'POST' });
  }

  async updateProductionStatus(instructionId: number, input: { toStatus: string; action: string; remark?: string }): Promise<ProductionInstruction> {
    return this.request(`/api/production/v1/production-instructions/${instructionId}/status`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getProductionStatusHistory(instructionId: number): Promise<ProductionStatusHistory[]> {
    return this.request(`/api/production/v1/production-instructions/${instructionId}/status-history`);
  }

  async getPurchaseReceiving(caseId: number): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/receiving`);
  }

  async savePurchaseReceiving(caseId: number): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/receiving`, { method: 'POST' });
  }

  async importPurchase(caseId: number): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/import`, { method: 'POST' });
  }

  async getCustomerOrder(caseId: number): Promise<CustomerOrder> {
    return this.request(`/api/delivery-finance/v1/customer-orders/${caseId}`);
  }

  async receiveCustomerOrder(caseId: number, input: { orderNo?: string; customerContactName?: string; amountChecked?: boolean; quantityChecked?: boolean; fileId?: number; remark?: string }): Promise<CustomerOrder> {
    return this.request(`/api/delivery-finance/v1/customer-orders/${caseId}/receive`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getSalesImport(caseId: number): Promise<SalesImport> {
    return this.request(`/api/delivery-finance/v1/sales-imports/${caseId}`);
  }

  async getSalesImportPreview(caseId: number, salesDate?: string): Promise<SalesImportPreview> {
    const query = salesDate ? `?salesDate=${encodeURIComponent(salesDate)}` : '';
    return this.request(`/api/sales-imports/${caseId}/preview${query}`);
  }

  async importSales(caseId: number): Promise<SalesImport> {
    return this.request(`/api/delivery-finance/v1/sales-imports/${caseId}/import`, { method: 'POST' });
  }

  async listSalesExportHistory(caseId: number): Promise<SalesExportHistory[]> {
    return this.request(`/api/sales-imports/${caseId}/exports`);
  }

  async createSalesExportHistory(caseId: number, input: { fileName: string; fileUrl?: string; exportType?: string; exportStatus?: string; amount?: number; taxAmount?: number; totalAmount?: number; aladdinImportStatus?: string; aladdinVoucherNo?: string; remark?: string }): Promise<SalesExportHistory> {
    return this.request(`/api/sales-imports/${caseId}/exports`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getCompletionChecks(caseId: number): Promise<CompletionCheck[]> {
    return this.request(`/api/delivery-finance/v1/completion-checks/${caseId}`);
  }

  async getCaseCompletion(caseId: number): Promise<CaseCompletion> {
    return this.request(`/api/cases/${caseId}/completion-checks`);
  }

  async completeCase(caseId: number): Promise<CaseCompletion> {
    return this.request(`/api/cases/${caseId}/complete`, { method: 'POST' });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    const token = this.getAuthToken?.();
    if (token && !headers.has('authorization')) {
      headers.set('authorization', `Bearer ${token}`);
    }
    const response = await this.fetcher(`${this.baseUrl}${path}`, { ...init, headers });
    if (response.status === 401) {
      this.onUnauthorized?.();
    }
    if (!response.ok) {
      let message = `TCP API request failed: ${response.status}`;
      try {
        const body = (await response.json()) as { message?: string };
        message = body.message ?? message;
      } catch {
        // Keep the generic status message when the response is not JSON.
      }
      throw new Error(message);
    }
    return response.json() as Promise<T>;
  }

  private async requestNoContent(path: string, init?: RequestInit): Promise<void> {
    const headers = new Headers(init?.headers);
    const token = this.getAuthToken?.();
    if (token && !headers.has('authorization')) {
      headers.set('authorization', `Bearer ${token}`);
    }
    const response = await this.fetcher(`${this.baseUrl}${path}`, { ...init, headers });
    if (response.status === 401) {
      this.onUnauthorized?.();
    }
    if (!response.ok) {
      throw new Error(`TCP API request failed: ${response.status}`);
    }
  }
}
