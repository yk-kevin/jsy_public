import type {
  ArtworkData,
  CaseQuoteStatus,
  CaseStatus,
  CaseSummary,
  CaseType,
  CostCalculation,
  CustomerOrderReceivedStatus,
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
  productId?: number;
  specTemplateId?: number;
  salesUserId?: number;
  productName: string;
  productCategory?: string;
  expectedQuantity?: number;
  actualQuantity?: number;
  expectedQuantityCandidates?: number[];
  styleCount: number;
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
  caseStatus?: CaseStatus;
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
  salesStaffCode?: string;
  salesGroup?: string;
  managerUserId?: number;
  email?: string;
  department?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

export type PlatformNotification = {
  notificationId: number;
  title: string;
  body?: string;
  businessObjectType: string;
  businessObjectId: string;
  jumpPath: string;
  readAt?: string;
  createdAt: string;
};

export type CreatePlatformUserInput = {
  userNo?: string;
  loginId: string;
  displayName: string;
  roleCode: string;
  salesStaffCode?: string;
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
  kpis: Array<{ title: string; value: number; caseStatus?: CaseStatus }>;
  productionKpis?: Array<{ title: string; value: number; statusGroup: string }>;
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
  customerCode: string;
  customerName: string;
  customerShortName?: string;
  status: string;
  remark?: string;
  billing?: CustomerBillingSettings;
  defaultContact?: PlatformCustomerContact;
  defaultAddress?: CustomerAddress;
  contacts?: PlatformCustomerContact[];
  addresses?: CustomerAddress[];
};

export type CustomerBillingSettings = {
  paymentTerms?: string;
  paymentType?: string;
  status?: string;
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
  isDefaultContact?: boolean;
  remark?: string;
  status: string;
};

export type CustomerDeliveryRequirement = {
  requirementId: number;
  customerId: number;
  requirementType?: string;
  title: string;
  description?: string;
  status: string;
  sortOrder: number;
  materials: BusinessFile[];
};

export type CustomerAddress = {
  addressId: number;
  customerId: number;
  addressCode?: string;
  addressName?: string;
  recipientDepartment?: string;
  recipientName?: string;
  postalCode?: string;
  address?: string;
  phone?: string;
  isDefaultDelivery: boolean;
  status: string;
  remark?: string;
  files?: BusinessFile[];
};

export type CustomerDeliveryAddress = CustomerAddress;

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

export type PlatformSpecTemplate = {
  specTemplateId: number;
  templateCode: string;
  templateName: string;
  customerId: number;
  customerName: string;
  productId: number;
  productCode: string;
  productName: string;
  productCategory?: string;
  costGridTemplateVersionId?: number;
  costGridTemplateName?: string;
  sizeSpec?: string;
  material?: string;
  printMethod?: string;
  packingMethod?: string;
  suppliedMaterials?: string;
  manufacturingNotes?: string;
  finalSpecNote?: string;
  labelTitle?: string;
  productionNote?: string;
  deliveryNote?: string;
  deliveryAddressText?: string;
  deliveryNoteType?: string;
  customCartonLabelRequired: boolean;
  packingInstruction?: string;
  typeDetailText?: string;
  status: string;
  sortOrder: number;
};

export type PlatformLabelTemplateField = {
  labelTemplateFieldId?: number;
  labelTemplateId?: number;
  fieldKey: string;
  fieldLabel: string;
  defaultValue?: string;
  sortOrder: number;
  status: string;
};

export type PlatformLabelTemplate = {
  labelTemplateId: number;
  templateCode: string;
  templateName: string;
  labelPurpose: 'COMMON' | 'SAMPLE' | 'MASS' | string;
  status: string;
  sortOrder: number;
  remark?: string;
  fields: PlatformLabelTemplateField[];
};

export type PlatformFactory = {
  factoryId: number;
  factoryCode: string;
  factoryName: string;
  factoryType: string;
  sortOrder: number;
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
  defaultUnit?: string;
  defaultOrderQtyFormula?: string;
  defaultUnitPrice?: number;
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
  sortOrder: number;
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
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPrintSpec = {
  printSpecId: number;
  printSpecCode: string;
  printSpecText: string;
  frontColor?: string;
  backColor?: string;
  sortOrder: number;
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
  unit?: string;
  currency?: string;
  unitPrice?: number;
  isDefault: boolean;
  status: string;
  remark?: string;
  priceOptions: PlatformPartMaterialPriceOption[];
};

export type PlatformPartMaterialPriceOption = {
  sizeOptionId?: number;
  sizeText?: string;
  printSpecId?: number;
  printSpecText?: string;
  processId?: number;
  processName?: string;
  unit: string;
  currency: string;
  unitPrice: number;
};

export type PlatformPartFactoryCapability = {
  partFactoryCapabilityId?: number;
  processorId: number;
  processorName: string;
  processId?: number;
  processName?: string;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartMaterialAttribute = {
  partMaterialId: number;
  partId: number;
  materialName: string;
  materialSpec?: string;
  unit?: string;
  unitPrice?: number;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartSizeAttribute = {
  partSizeOptionId: number;
  partId: number;
  sizeText: string;
  verticalMm?: number;
  horizontalMm?: number;
  heightMm?: number;
  unit?: string;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartPrintAttribute = {
  partPrintSpecId: number;
  partId: number;
  printSpecText: string;
  frontColor?: string;
  backColor?: string;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartProcessAttribute = {
  partProcessId: number;
  partId: number;
  processName: string;
  processCategory?: string;
  unit?: string;
  unitPrice?: number;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartFactoryCapabilityInput = {
  factoryId: number;
  processName?: string;
  sortOrder: number;
  status: string;
  remark?: string;
};

export type PlatformPartSourceOption = {
  partId: number;
  partCode: string;
  partName: string;
  parentPartId?: number;
  defaultMaterialId?: number;
  defaultMaterialName?: string;
  defaultSizeOptionId?: number;
  defaultSizeText?: string;
  defaultPrintSpecId?: number;
  defaultPrintSpecText?: string;
  defaultProcessorName?: string;
  defaultUnit?: string;
  defaultOrderQtyFormula?: string;
  defaultUnitPrice?: number;
  status: string;
  remark?: string;
  materialOptions: PlatformPartMaterialAttribute[];
  sizeOptions: PlatformPartSizeAttribute[];
  printOptions: PlatformPartPrintAttribute[];
  processOptions: PlatformPartProcessAttribute[];
  processorOptions: PlatformPartFactoryCapability[];
};

export type PlatformPartConfigurationInput = {
  materialIds?: number[];
  sizeOptionIds?: number[];
  printSpecIds?: number[];
  processIds?: number[];
  factoryCapabilities?: Array<{
    factoryId: number;
    processId?: number;
    sortOrder?: number;
    status?: string;
    remark?: string;
  }>;
};

export type PlatformDropdownOption = {
  dropdownOptionId: number;
  categoryKey: string;
  mainMenuLabel?: string;
  subMenuLabel?: string;
  pageLabel?: string;
  fieldLabel?: string;
  optionCode: string;
  optionLabel: string;
  sortOrder: number;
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
    actualQuantity?: number;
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

export type QuoteVersionDetail = {
  version: QuoteVersion;
  quantityTiers: EstimateDetail['quantityTiers'];
  quoteDocuments: EstimateDetail['quoteDocuments'];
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
  sourceType?: string;
  sourceField?: string;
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
    customerId?: number;
    customerName: string;
    productName: string;
    productCategory?: string;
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
  handoff: {
    proofHandoffId: number;
    prepressStatus: string;
    factoryShareStatus: string;
    sharedAt?: string;
    assigneeName?: string;
    sampleFactoryType?: string;
    sampleFactoryId?: number;
    sampleFactoryName?: string;
    productionFactoryType?: string;
    productionFactoryId?: number;
    productionFactoryName?: string;
    factoriesSame?: boolean;
    factorySelectionNote?: string;
    prepressMaterialChecked?: boolean;
    prepressMaterialCheckedAt?: string;
    prepressMaterialCheckedByName?: string;
  };
  handoffFiles: Array<{ id: number; fileRole: string; fileName: string; ownerName?: string; status: string }>;
  receiving: { proofReceivingId: number; receivedDate?: string; receiverName?: string; receivedQuantity?: number; appearanceResult?: string; trackingNo?: string; deliveryCompany?: string; shippedDate?: string; arrivedDate?: string; status: string; remark?: string };
  sorting: Array<{ sortingId: number; destinationName: string; quantity: number; deliveryMethod?: string; status: string }>;
  feedback: Array<{ sampleFeedbackId: number; decision: string; reasons?: string; comment?: string; registeredAt?: string }>;
  sampleItems: ProofSampleItem[];
  sampleShipments: ProofSampleShipment[];
  sampleStockMovements: ProofSampleStockMovement[];
  requestFormRevisions?: ProofRequestFormRevision[];
  suppliedMaterials?: ProofSuppliedMaterial[];
  rounds?: Array<{ proofRequestId: number; proofNo: string; roundNo: number; status: string; parentProofNo?: string; reproofReasonTypes?: string; reproofComment?: string }>;
};
export type ReproofResult = { proofRequestId: number; proofNo: string; roundNo: number; parentProofNo?: string; proof: ProofDetail };

export type ProofRequestFormRevision = {
  revisionId: number;
  proofRequestId: number;
  templateId: number;
  beforeFieldsJson?: string;
  afterFieldsJson: string;
  editedBy?: number;
  editorName?: string;
  editorRole?: string;
  editedAt?: string;
  remark?: string;
};

export type ProofSampleItemFile = {
  id: number;
  fileType: string;
  fileName: string;
  fileUrl?: string;
  remark?: string;
  uploadedAt?: string;
};

export type ProofSampleFeedbackItem = {
  feedbackItemId: number;
  sampleItemId: number;
  decision: string;
  reason?: string;
  comment?: string;
  registeredAt?: string;
};

export type ProofSampleColorCandidate = {
  colorCandidateId?: number;
  sampleItemId?: number;
  colorName: string;
  plannedQuantity: number;
  finalSelected?: boolean;
  sortOrder?: number;
};

export type ProofSampleItem = {
  sampleItemId: number;
  proofRequestId: number;
  caseId: number;
  sourceSampleItemId?: number;
  itemName: string;
  customerRequirement?: string;
  customerFileId?: number;
  plannedQuantity?: number;
  status: string;
  sortOrder: number;
  colorCandidates?: ProofSampleColorCandidate[];
  files: ProofSampleItemFile[];
  feedback?: ProofSampleFeedbackItem;
};

export type ProofSuppliedMaterial = {
  suppliedMaterialId?: number;
  proofRequestId?: number;
  caseId?: number;
  materialName: string;
  orderTarget?: string;
  quantity?: number;
  plannedFromDate?: string;
  plannedToDate?: string;
  detailText?: string;
  checked?: boolean;
  sortOrder?: number;
  updatedAt?: string;
};

export type ProofSampleShipment = {
  shipmentId: number;
  proofRequestId: number;
  sampleItemId: number;
  itemName: string;
  colorCandidateId?: number;
  colorName?: string;
  destinationType: string;
  recipientName: string;
  quantity: number;
  shippedDate?: string;
  trackingNo?: string;
  deliveryCompany?: string;
  remark?: string;
  createdAt?: string;
};

export type ProofSampleStockMovement = {
  movementId: number;
  proofRequestId: number;
  sampleItemId: number;
  itemName: string;
  sourceShipmentId?: number;
  movementType: string;
  destinationName: string;
  quantity: number;
  movedDate?: string;
  operatorName?: string;
  remark?: string;
  createdAt?: string;
};

export type ProofRequestTemplateField = {
  fieldId?: number;
  fieldKey: string;
  fieldLabel: string;
  valueType: string;
  dropdownCategoryKey?: string;
  required: boolean;
  defaultValue?: string;
  placeholderText?: string;
  sortOrder: number;
};

export type ProofRequestTemplateSummary = {
  templateId: number;
  templateName: string;
  ownerUserId?: number;
  visibility: string;
  status: string;
  productCategory?: string;
  defaultForCategory?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ProofRequestTemplateDetail = {
  template: ProofRequestTemplateSummary;
  fields: ProofRequestTemplateField[];
};

export type ProofRequestFormField = {
  fieldKey: string;
  fieldLabel: string;
  valueType: string;
  dropdownCategoryKey?: string;
  required: boolean;
  valueText?: string;
  fileId?: number;
  fileName?: string;
  placeholderText?: string;
  sortOrder: number;
};

export type ProofRequestForm = {
  templateId?: number;
  templateName?: string;
  productCategory?: string;
  defaultForCategory?: boolean;
  fields: ProofRequestFormField[];
};

export type ProductionProductSpecification = {
  specificationId: number;
  packageId: number;
  sourceQuoteVersionId?: number;
  sourceProofRequestId?: number;
  specTemplateId?: number;
  productType?: string;
  patternCount?: number;
  sizeSpec?: string;
  material?: string;
  printMethod?: string;
  packingMethod?: string;
  suppliedMaterials?: string;
  manufacturingNotes?: string;
  finalSpecNote?: string;
};

export type ProductionSkuItem = {
  skuItemId: number;
  packageId: number;
  sourceSampleItemId?: number;
  sourceFeedbackItemId?: number;
  sourceDesignFileId?: number;
  proofSampleAttemptCount?: number;
  proofInternalDistributionQuantity?: number;
  proofCustomerSendQuantity?: number;
	  sortOrder: number;
	  skuCode?: string;
	  janCode?: string;
	  priceLabelCode?: string;
	  characterName?: string;
  patternName?: string;
  productName?: string;
  massProductionQuantity?: number;
  sampleTcpQuantity?: number;
  sampleMovicQuantity?: number;
  sampleLicensorQuantity?: number;
  extraQuantity?: number;
  manufacturingTotalQuantity?: number;
  manufacturingTotalOverrideReason?: string;
  cartonPackingQuantity?: number;
  cartonLabelName?: string;
  isAddedAfterProof: boolean;
  addedReason?: string;
	  excludedFromProduction: boolean;
	  excludedReason?: string;
	  remark?: string;
	  plateReleaseFiles?: BusinessFile[];
	};

	export type ProductionPlateReleasePrintItem = {
	  printItemId: number;
	  packageId: number;
	  itemType: 'BOX' | 'PRICE_LABEL_STICKER' | 'OTHER' | string;
	  itemName: string;
	  customerConfirmationStatus: string;
	  orderMethod?: 'メール' | 'FAX' | string;
	  orderStatus: string;
	  orderedDate?: string;
	  remark?: string;
	  sortOrder: number;
	  evidenceFiles?: BusinessFile[];
	};

	export type ProductionPackageOutputItem = {
	  skuItemId: number;
	  skuCode?: string;
	  patternName?: string;
	  productName?: string;
	  priceLabelCode?: string;
	  massProductionQuantity?: number;
	  manufacturingTotalQuantity?: number;
	  plateReleaseFiles?: BusinessFile[];
	  manufacturingUnitPrice?: number;
	  manufacturingAmount?: number;
	};

	export type ProductionPackageOutput = {
	  target: 'IN_HOUSE_FACTORY' | 'THIRD_PARTY' | string;
	  targetLabel: string;
	  showManufacturingPrice: boolean;
	  labelTitle: string;
	  caseNo: string;
	  customerName: string;
	  productName: string;
	  factoryName?: string;
	  items: ProductionPackageOutputItem[];
	};

export type ProductionRoute = {
  routeId: number;
  packageId: number;
  productionRouteType?: string;
  factoryId?: number;
  factoryName?: string;
  productionResponsibilityType?: string;
  shipmentDestinationType?: string;
  quotationRequired: boolean;
  invoiceRequired: boolean;
  importExportFeeRequired: boolean;
  materialSupplyRequired: boolean;
  assemblyRequired: boolean;
  productionNote?: string;
};

export type ProductionDeliveryAddress = {
  addressId: number;
  packageId: number;
  customerAddressId?: number;
  addressType: string;
  recipientCompany?: string;
  recipientDepartment?: string;
  recipientName?: string;
  postalCode?: string;
  address?: string;
  phone?: string;
  deliveryStartDate?: string;
  deliveryEndDate?: string;
  deliveryQuantity?: number;
  sourceStockMovementId?: number;
  desiredDeliveryDate?: string;
  remark?: string;
};

export type ProductionDeliveryPlanItem = {
  deliveryPlanItemId: number;
  deliveryPlanId: number;
  skuItemId: number;
  quantity: number;
  cartonCount?: number;
  cartonNoFrom?: number;
  cartonNoTo?: number;
  labelRequired: boolean;
  overQuantityConfirmed: boolean;
  overQuantityReason?: string;
  remark?: string;
};

export type ProductionDeliveryPlan = {
  deliveryPlanId: number;
  packageId: number;
  deliveryType: string;
  deliveryAddressId?: number;
  desiredDeliveryDate?: string;
  plannedShipDate?: string;
  plannedArrivalDate?: string;
  inspectionOverrideEnabled: boolean;
  inspectionType?: string;
  inspectionSite?: string;
  status: string;
  remark?: string;
  items: ProductionDeliveryPlanItem[];
};

export type ProductionDeliveryOverviewKey = {
  overviewKeyId: number;
  packageId: number;
  keyLabel: string;
  keyValue?: string;
  sortOrder: number;
};

export type ProductionDeliveryDetailItem = {
  detailItemId: number;
  packageId: number;
  goodsType: string;
  selfDepartment?: string;
  destinationAddress?: string;
  quantity?: number;
  purpose?: string;
  remark?: string;
  sortOrder: number;
};

export type ProductionCustomerRequirement = {
  requirementId: number;
  packageId: number;
  requirementType?: string;
  title: string;
  description?: string;
  sortOrder: number;
  materials: BusinessFile[];
};

export type ProductionInspectionPlan = {
  inspectionPlanId: number;
  packageId: number;
  inspectionRequired: boolean;
  inspectionType?: string;
  inspectionSite?: string;
  plannedInspectionDate?: string;
  inspectionNote?: string;
};

export type ProductionSuppliedMaterial = {
  sourceGridWorkbookId: number;
  sourceGridSheetName: string;
  sourceRowKey: string;
  caseId: number;
  materialName: string;
  materialSpec?: string;
  quantity?: number;
  orderTarget?: string;
  quoteNote?: string;
  sortOrder: number;
  remark?: string;
};

export type ProductionDeliveryPackage = {
  packageId: number;
  caseId: number;
  caseNo: string;
  customerOrderStatus: CustomerOrderReceivedStatus;
  caseType?: CaseType;
  sourceCaseId?: number;
  sourceCaseNo?: string;
  reprintRootCaseId?: number;
  reprintRootCaseNo?: string;
  reprintNo?: number;
  salesUserId?: number;
  salesUserName?: string;
  customerName: string;
  productName: string;
  caseStatus: string;
  sourceProofRequestId?: number;
  specTemplateId?: number;
  packageStatus: string;
	  labelTitle?: string;
	  productionNote?: string;
  deliveryNote?: string;
  deliveryAddressText?: string;
  releaseType?: string;
  contactFilledDate?: string;
  manufacturingOwner?: string;
  colorPrintInstruction?: string;
  contactRemark?: string;
  bundleCount?: number;
  cartonInnerCount?: number;
  deliveryNoteType?: string;
  customCartonLabelRequired: boolean;
  packingInstruction?: string;
  typeDetailText?: string;
  specification: ProductionProductSpecification;
  skuItems: ProductionSkuItem[];
  route: ProductionRoute;
  addresses: ProductionDeliveryAddress[];
  deliveryPlans: ProductionDeliveryPlan[];
  deliveryOverviewKeys: ProductionDeliveryOverviewKey[];
  deliveryDetails: ProductionDeliveryDetailItem[];
  customerRequirements: ProductionCustomerRequirement[];
  suppliedMaterials: ProductionSuppliedMaterial[];
	  inspectionPlan: ProductionInspectionPlan;
	  deliveryDocumentConfirmations: ProductionDeliveryDocumentConfirmation[];
	  plateReleasePrintItems?: ProductionPlateReleasePrintItem[];
	};

export type CreateReprintCaseInput = {
  salesUserId?: number;
};

export type ProductionDeliveryDocumentConfirmation = {
  confirmationId: number;
  packageId: number;
  documentKey: string;
  documentKind: string;
  deliveryAddressId?: number;
  documentTitle?: string;
  deliveryDate?: string;
  confirmedAt?: string;
  confirmedBy?: number;
  status: string;
};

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
export type PurchaseReceiving = {
  purchaseReceivingId: number;
  caseId: number;
  factoryName?: string;
  shippedDate?: string;
  receivedDate?: string;
  receivedQuantity?: number;
  inspectionResult?: string;
  purchaseOrderChecked: boolean;
  finalChecked: boolean;
  status: string;
  voucherNo?: string;
  importStatus?: string;
  importedAt?: string;
  confirmationType?: string;
  confirmedDate?: string;
  confirmedQuantity?: number;
  confirmationRemark?: string;
  purchaseOrderFileId?: number;
  quantityMatched?: boolean;
  amountMatched?: boolean;
  differenceNote?: string;
  purchaseOrderConfirmedAt?: string;
  purchaseOrderConfirmationStatus?: string;
};
export type CustomerOrder = { customerOrderId: number; caseId: number; caseNo: string; customerName: string; finalTotalAmount?: number; orderNo?: string; receivedStatus: CustomerOrderReceivedStatus; receivedDate?: string; customerContactName?: string; amountChecked: boolean; quantityChecked: boolean; fileId?: number; remark?: string };
export type CustomerOrderStatusInput = { orderNo?: string; receivedStatus?: CustomerOrderReceivedStatus; receivedDate?: string; customerContactName?: string; amountChecked?: boolean; quantityChecked?: boolean; fileId?: number; remark?: string };
export type SalesImport = { salesImportId: number; caseId: number; caseNo: string; customerName: string; customerOrderNo?: string; finalTotalAmount?: number; salesVoucherNo?: string; importStatus: string; aladdinPostingStatus?: string; importedAt?: string };
export type SalesPostingLine = {
  salesPostingLineId?: number;
  salesPostingId?: number;
  caseId?: number;
  lineNo?: number;
  itemCode?: string;
  lotNo?: string;
  itemName1?: string;
  itemName2?: string;
  packingType?: string;
  qtyPerCase?: number;
  caseQty?: number;
  salesQty?: number;
  unitPrice?: number;
  amount?: number;
  detailNote1?: string;
  detailNote2?: string;
  detailMemo?: string;
  orderNo?: string;
  voucherNote?: string;
  voucherMemo?: string;
  extField1?: string;
  extField2?: string;
};
export type SalesPosting = {
  salesPostingId: number;
  caseId: number;
  caseNo: string;
  customerName: string;
  customerOrderId?: number;
  salesImportId?: number;
  finalEstimateId?: number;
  salesDate?: string;
  shipDate?: string;
  cashType?: string;
  staffCode?: string;
  staffName?: string;
  customerCode?: string;
  customerNameShort?: string;
  deliveryCode?: string;
  deliveryNameShort?: string;
  deliveryAddressId?: number;
  deliveryAddressText?: string;
  warehouseCode?: string;
  projectNo?: string;
  partnerNo?: string;
  transactionTypeCode?: string;
  paymentConfirmationType: string;
  paymentConfirmedDate?: string;
  paymentAmount?: number;
  paymentMethod?: string;
  paymentReferenceNo?: string;
  paymentConfirmedAt?: string;
  paymentRemark?: string;
  postingStatus: string;
  lines: SalesPostingLine[];
};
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

  async updateCaseActualQuantity(caseId: number, actualQuantity?: number): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}/actual-quantity`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify({ actualQuantity })
    });
  }

  async syncProductionCostInputs(caseId: number, input: { deliveryQuantity: number; styleCount?: number }): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}/production-cost-inputs`, {
      method: 'PATCH',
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

  async listNotifications(unreadOnly = false): Promise<PlatformNotification[]> {
    const query = unreadOnly ? '?unreadOnly=true' : '';
    return this.request(`/api/platform/v1/notifications${query}`);
  }

  async getUnreadNotificationCount(): Promise<{ unreadCount: number }> {
    return this.request('/api/platform/v1/notifications/unread-count');
  }

  async markNotificationRead(notificationId: number): Promise<PlatformNotification> {
    return this.request(`/api/platform/v1/notifications/${notificationId}/read`, { method: 'POST' });
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.requestNoContent('/api/platform/v1/notifications/read-all', { method: 'POST' });
  }

  async listCustomers(): Promise<PlatformCustomer[]> {
    return this.request('/api/platform/v1/masters/customers');
  }

  async getCustomer(customerId: number): Promise<PlatformCustomer> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}`);
  }

  async listDropdownOptions(categoryKey?: string): Promise<PlatformDropdownOption[]> {
    const query = categoryKey ? `?categoryKey=${encodeURIComponent(categoryKey)}` : '';
    return this.request(`/api/platform/v1/masters/dropdown-options${query}`);
  }

  async createDropdownOption(input: Partial<PlatformDropdownOption> & { categoryKey: string; optionLabel: string }): Promise<PlatformDropdownOption> {
    return this.request('/api/platform/v1/masters/dropdown-options', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateDropdownOption(dropdownOptionId: number, input: Partial<PlatformDropdownOption>): Promise<PlatformDropdownOption> {
    return this.request(`/api/platform/v1/masters/dropdown-options/${dropdownOptionId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteDropdownOption(dropdownOptionId: number): Promise<void> {
    return this.request(`/api/platform/v1/masters/dropdown-options/${dropdownOptionId}`, { method: 'DELETE' });
  }

  async createCustomer(input: Partial<PlatformCustomer>): Promise<PlatformCustomer> {
    return this.request('/api/platform/v1/masters/customers', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateCustomer(customerId: number, input: Partial<PlatformCustomer>): Promise<PlatformCustomer> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listCustomerDeliveryAddresses(customerId: number): Promise<CustomerAddress[]> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}/addresses`);
  }

  async createCustomerDeliveryAddress(
    customerId: number,
    input: Partial<CustomerAddress>
  ): Promise<CustomerAddress> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}/addresses`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listCustomerDeliveryRequirements(customerId: number): Promise<CustomerDeliveryRequirement[]> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}/delivery-requirements`);
  }

  async createCustomerDeliveryRequirement(
    customerId: number,
    input: Partial<CustomerDeliveryRequirement> & { title: string }
  ): Promise<CustomerDeliveryRequirement> {
    return this.request(`/api/platform/v1/masters/customers/${customerId}/delivery-requirements`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateCustomerDeliveryRequirement(requirementId: number, input: Partial<CustomerDeliveryRequirement>): Promise<CustomerDeliveryRequirement> {
    return this.request(`/api/platform/v1/masters/customer-delivery-requirements/${requirementId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteCustomerDeliveryRequirement(requirementId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/customer-delivery-requirements/${requirementId}`, { method: 'DELETE' });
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

  async updateProduct(productId: number, input: Partial<PlatformProduct>): Promise<PlatformProduct> {
    return this.request(`/api/platform/v1/masters/products/${productId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteProduct(productId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/products/${productId}`, { method: 'DELETE' });
  }

  async listSpecTemplates(): Promise<PlatformSpecTemplate[]> {
    return this.request('/api/platform/v1/masters/spec-templates');
  }

  async matchSpecTemplate(customerId: number, productId: number): Promise<PlatformSpecTemplate> {
    return this.request(`/api/platform/v1/masters/spec-templates/match?customerId=${encodeURIComponent(customerId)}&productId=${encodeURIComponent(productId)}`);
  }

  async getSpecTemplate(specTemplateId: number): Promise<PlatformSpecTemplate> {
    return this.request(`/api/platform/v1/masters/spec-templates/${specTemplateId}`);
  }

  async createSpecTemplate(input: Partial<PlatformSpecTemplate> & { templateCode: string; templateName: string; customerId: number; productId: number }): Promise<PlatformSpecTemplate> {
    return this.request('/api/platform/v1/masters/spec-templates', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateSpecTemplate(specTemplateId: number, input: Partial<PlatformSpecTemplate>): Promise<PlatformSpecTemplate> {
    return this.request(`/api/platform/v1/masters/spec-templates/${specTemplateId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteSpecTemplate(specTemplateId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/spec-templates/${specTemplateId}`, { method: 'DELETE' });
  }

  async listLabelTemplates(labelPurpose?: string): Promise<PlatformLabelTemplate[]> {
    const query = labelPurpose ? `?labelPurpose=${encodeURIComponent(labelPurpose)}` : '';
    return this.request(`/api/platform/v1/masters/label-templates${query}`);
  }

  async getLabelTemplate(labelTemplateId: number): Promise<PlatformLabelTemplate> {
    return this.request(`/api/platform/v1/masters/label-templates/${labelTemplateId}`);
  }

  async createLabelTemplate(input: Partial<PlatformLabelTemplate> & { templateCode: string; templateName: string; fields: PlatformLabelTemplateField[] }): Promise<PlatformLabelTemplate> {
    return this.request('/api/platform/v1/masters/label-templates', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateLabelTemplate(labelTemplateId: number, input: Partial<PlatformLabelTemplate>): Promise<PlatformLabelTemplate> {
    return this.request(`/api/platform/v1/masters/label-templates/${labelTemplateId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteLabelTemplate(labelTemplateId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/label-templates/${labelTemplateId}`, { method: 'DELETE' });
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

  async updatePart(partId: number, input: Partial<PlatformPart>): Promise<PlatformPart> {
    return this.request(`/api/platform/v1/masters/parts/${partId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePart(partId: number): Promise<void> {
    await this.request(`/api/platform/v1/masters/parts/${partId}`, { method: 'DELETE' });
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

  async updateMaterial(materialId: number, input: Partial<PlatformMaterial>): Promise<PlatformMaterial> {
    return this.request(`/api/platform/v1/masters/materials/${materialId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deleteMaterial(materialId: number): Promise<void> {
    await this.request(`/api/platform/v1/masters/materials/${materialId}`, { method: 'DELETE' });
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

  async listPartSourceOptions(): Promise<PlatformPartSourceOption[]> {
    return this.request('/api/platform/v1/masters/part-source-options');
  }

  async listPartMaterials(partId: number): Promise<PlatformPartMaterialAttribute[]> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/materials`);
  }

  async createPartMaterial(partId: number, input: Partial<PlatformPartMaterialAttribute> & { materialName: string }): Promise<PlatformPartMaterialAttribute> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/materials`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updatePartMaterial(partMaterialId: number, input: Partial<PlatformPartMaterialAttribute>): Promise<PlatformPartMaterialAttribute> {
    return this.request(`/api/platform/v1/masters/part-materials/${partMaterialId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePartMaterial(partMaterialId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/part-materials/${partMaterialId}`, { method: 'DELETE' });
  }

  async listPartSizes(partId: number): Promise<PlatformPartSizeAttribute[]> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/sizes`);
  }

  async createPartSize(partId: number, input: Partial<PlatformPartSizeAttribute> & { sizeText: string }): Promise<PlatformPartSizeAttribute> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/sizes`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updatePartSize(partSizeOptionId: number, input: Partial<PlatformPartSizeAttribute>): Promise<PlatformPartSizeAttribute> {
    return this.request(`/api/platform/v1/masters/part-sizes/${partSizeOptionId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePartSize(partSizeOptionId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/part-sizes/${partSizeOptionId}`, { method: 'DELETE' });
  }

  async listPartPrints(partId: number): Promise<PlatformPartPrintAttribute[]> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/prints`);
  }

  async createPartPrint(partId: number, input: Partial<PlatformPartPrintAttribute> & { printSpecText: string }): Promise<PlatformPartPrintAttribute> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/prints`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updatePartPrint(partPrintSpecId: number, input: Partial<PlatformPartPrintAttribute>): Promise<PlatformPartPrintAttribute> {
    return this.request(`/api/platform/v1/masters/part-prints/${partPrintSpecId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePartPrint(partPrintSpecId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/part-prints/${partPrintSpecId}`, { method: 'DELETE' });
  }

  async listPartProcesses(partId: number): Promise<PlatformPartProcessAttribute[]> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/processes`);
  }

  async createPartProcess(partId: number, input: Partial<PlatformPartProcessAttribute> & { processName: string }): Promise<PlatformPartProcessAttribute> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/processes`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updatePartProcess(partProcessId: number, input: Partial<PlatformPartProcessAttribute>): Promise<PlatformPartProcessAttribute> {
    return this.request(`/api/platform/v1/masters/part-processes/${partProcessId}`, {
      method: 'PATCH',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePartProcess(partProcessId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/part-processes/${partProcessId}`, { method: 'DELETE' });
  }

  async listPartFactoryCapabilities(partId: number): Promise<PlatformPartFactoryCapability[]> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/factory-capabilities`);
  }

  async createPartFactoryCapability(partId: number, input: PlatformPartFactoryCapabilityInput): Promise<PlatformPartFactoryCapability> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/factory-capabilities`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async deletePartFactoryCapability(partFactoryCapabilityId: number): Promise<void> {
    await this.requestNoContent(`/api/platform/v1/masters/part-factory-capabilities/${partFactoryCapabilityId}`, { method: 'DELETE' });
  }

  async updatePartConfiguration(partId: number, input: PlatformPartConfigurationInput): Promise<PlatformPartSourceOption> {
    return this.request(`/api/platform/v1/masters/parts/${partId}/configuration`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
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

  async copyCostGridTemplate(templateVersionId: number, input: Pick<UpdateGridTemplateInput, 'templateName' | 'productType' | 'versionNo'> = {}): Promise<GridTemplateDetail> {
    return this.request(`/api/quote/v1/cost-grid-templates/${templateVersionId}/copy`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteVersions(caseId: number): Promise<QuoteVersion[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions`);
  }

  async getQuoteVersionDetail(caseId: number, quoteVersionId: number): Promise<QuoteVersionDetail> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-versions/${quoteVersionId}/detail`);
  }

  async createQuoteVersion(caseId: number, input: { sourceVersionId?: number; versionNo?: string; changeSummary?: string; sourceQuantities?: number[]; additionalQuantities?: number[] } = {}): Promise<QuoteVersion> {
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

  async reloadGridWorkbookTemplate(workbookId: number, input: { templateVersionId: number }): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/reload-template`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async inheritGridWorkbookValues(workbookId: number): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/inherit-values`, {
      method: 'POST'
    });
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

  async syncGridWorkbookQuantityRows(workbookId: number, input: { sourceSheetName: string }): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/quantity-sheets/sync-rows`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async addGridWorkbookQuantitySheet(workbookId: number, quantity: number): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/quantity-sheets`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ quantity })
    });
  }

  async deleteGridWorkbookQuantitySheet(workbookId: number, quantity: number): Promise<GridWorkbook> {
    return this.request(`/api/quote/v1/grid-workbooks/${workbookId}/quantity-sheets/${quantity}`, {
      method: 'DELETE'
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

  async exportQuoteDocument(quoteDraftId: number): Promise<BusinessFile> {
    return this.request(`/api/quote/v1/quote-drafts/${quoteDraftId}/document`, { method: 'POST' });
  }

  async registerQuoteFeedback(input: { caseId: number; quoteDocumentId?: number; decision: string; comment?: string; sourceQuantities?: number[]; additionalQuantities?: number[] }): Promise<EstimateDetail> {
    return this.request('/api/quote/v1/quote-feedback', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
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

  async issueFinalQuoteOrder(caseId: number, input: { quoteVersionId?: number; remark?: string } = {}): Promise<FinalEstimate> {
    return this.request(`/api/quote/v1/cases/${caseId}/final-estimate/from-quote-version`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProofs(): Promise<ProofListItem[]> {
    return this.request('/api/production/v1/proofs');
  }

  async getProof(proofNo: string): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}`);
  }

  async listProofRequestTemplates(productCategory?: string): Promise<ProofRequestTemplateSummary[]> {
    const query = productCategory ? `?productCategory=${encodeURIComponent(productCategory)}` : '';
    return this.request(`/api/production/v1/proof-request-templates${query}`);
  }

  async getProofRequestTemplate(templateId: number): Promise<ProofRequestTemplateDetail> {
    return this.request(`/api/production/v1/proof-request-templates/${templateId}`);
  }

  async saveProofRequestTemplate(template: Partial<ProofRequestTemplateSummary> & { fields: ProofRequestTemplateField[] }): Promise<ProofRequestTemplateDetail> {
    const method = template.templateId ? 'PUT' : 'POST';
    const path = template.templateId ? `/api/production/v1/proof-request-templates/${template.templateId}` : '/api/production/v1/proof-request-templates';
    return this.request(path, {
      method,
      headers: jsonHeaders,
      body: JSON.stringify(template)
    });
  }

  async getProofRequestForm(proofNo: string, templateId?: number): Promise<ProofRequestForm> {
    const query = templateId ? `?templateId=${encodeURIComponent(String(templateId))}` : '';
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/request-form${query}`);
  }

  async saveProofRequestForm(proofNo: string, input: { templateId?: number; fields: Array<{ fieldKey: string; valueText?: string; fileId?: number }> }): Promise<ProofRequestForm> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/request-form`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveProofSampleItems(proofNo: string, input: { items: Array<Partial<ProofSampleItem> & { itemName: string }> }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-items`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createProofSampleShipment(proofNo: string, input: { sampleItemId: number; colorCandidateId: number; destinationType: string; recipientName: string; quantity: number; shippedDate?: string; trackingNo?: string; deliveryCompany?: string; remark?: string }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-shipments`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createProofSampleShipmentBatch(
    proofNo: string,
    input: {
      destinationType: string;
      recipientName?: string;
      shippedDate?: string;
      trackingNo?: string;
      deliveryCompany?: string;
      remark?: string;
      items: Array<{ sampleItemId: number; colorCandidateId: number; quantity?: number }>;
    }
  ): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-shipments/batch`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async completeProofFactorySampleWork(proofNo: string): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/factory-complete`, { method: 'POST' });
  }

  async returnProofToPrepress(proofNo: string, input: { reason?: string }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/return-prepress`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveProofSuppliedMaterials(proofNo: string, input: { items: ProofSuppliedMaterial[] }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/supplied-materials`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createProofSampleStockMovement(proofNo: string, input: { sampleItemId: number; sourceShipmentId?: number; movementType: string; destinationName: string; quantity: number; movedDate?: string; operatorName?: string; remark?: string }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-stock-movements`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async createProofSampleStockMovementBatch(proofNo: string, input: { movementType: string; destinationName: string; quantity: number; movedDate?: string; operatorName?: string; remark?: string }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-stock-movements/batch`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveProofSampleFeedback(proofNo: string, input: { items: Array<{ sampleItemId: number; decision: string; reason?: string; comment?: string }> }): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proofs/${encodeURIComponent(proofNo)}/sample-feedback`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async sendProofToPrepress(proofRequestId: number): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/send-prepress`, { method: 'POST' });
  }

  async returnProofToSales(proofRequestId: number): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/return-sales`, { method: 'POST' });
  }

  async confirmProofPrepressMaterials(proofRequestId: number): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/confirm-materials`, { method: 'POST' });
  }

  async shareProofToFactory(proofRequestId: number, input: { sampleFactoryType?: string; sampleFactoryId?: number; factoriesSame?: boolean; productionFactoryType?: string; productionFactoryId?: number; factorySelectionNote?: string } = {}): Promise<ProofDetail> {
    return this.request(`/api/production/v1/proof-handoffs/${proofRequestId}/share-factory`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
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

  async getProductionDeliveryPackage(caseId: number): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/by-case/${caseId}`);
  }

  async createReprintCase(sourceCaseId: number, input?: CreateReprintCaseInput): Promise<CaseSummary> {
    return this.request(`/api/production/v1/production-delivery-packages/reprints/from-case/${sourceCaseId}`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input ?? {})
    });
  }

  async initializeProductionSkus(packageId: number): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/initialize-skus`, { method: 'POST' });
  }

	  async updateProductionDeliveryPackage(packageId: number, input: {
	    labelTitle?: string;
	    productionNote?: string;
    deliveryNote?: string;
    deliveryAddressText?: string;
    releaseType?: string;
    contactFilledDate?: string;
    manufacturingOwner?: string;
    colorPrintInstruction?: string;
    contactRemark?: string;
    bundleCount?: number;
    cartonInnerCount?: number;
    deliveryNoteType?: string;
    customCartonLabelRequired?: boolean;
    packingInstruction?: string;
    typeDetailText?: string;
  }): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
	    });
	  }

	  async getProductionPackageOutput(
	    packageId: number,
	    target: 'IN_HOUSE_FACTORY' | 'THIRD_PARTY'
	  ): Promise<ProductionPackageOutput> {
	    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/outputs?target=${encodeURIComponent(target)}`);
	  }

  async updateProductionDeliveryPackageStatus(packageId: number, status: string): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/status`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ status })
    });
  }

  async confirmProductionDeliveryDocument(packageId: number, input: {
    documentKey: string;
    documentKind: 'CUSTOMER_SAMPLE' | 'LICENSOR_SAMPLE' | 'MASS_PRODUCTION' | string;
    deliveryAddressId?: number;
    documentTitle?: string;
    deliveryDate?: string;
  }): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/delivery-document-confirmations`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateProductionProductSpecification(packageId: number, input: Partial<ProductionProductSpecification>): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/specification`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async updateProductionRoute(packageId: number, input: Partial<ProductionRoute>): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/route`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

	  async saveProductionSkuItems(packageId: number, items: Array<Partial<ProductionSkuItem>>): Promise<ProductionDeliveryPackage> {
	    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/sku-items`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ items })
	    });
	  }

	  async deleteProductionSkuItem(packageId: number, skuItemId: number): Promise<ProductionDeliveryPackage> {
	    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/sku-items/${skuItemId}`, {
	      method: 'DELETE'
	    });
	  }

	  async saveProductionPlateReleasePrintItems(
	    packageId: number,
	    items: Array<Partial<ProductionPlateReleasePrintItem>>
	  ): Promise<ProductionDeliveryPackage> {
	    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/plate-release-print-items`, {
	      method: 'PUT',
	      headers: jsonHeaders,
	      body: JSON.stringify({ items })
	    });
	  }

  async saveProductionDeliveryAddresses(packageId: number, addresses: Array<Partial<ProductionDeliveryAddress>>): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/addresses`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ addresses })
    });
  }

  async saveProductionDeliveryPlans(packageId: number, plans: Array<Partial<ProductionDeliveryPlan>>): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/delivery-plans`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ plans })
    });
  }

  async saveProductionDeliveryDetails(
    packageId: number,
    input: {
      deliveryAddressText?: string;
      overviewKeys?: Array<Partial<ProductionDeliveryOverviewKey>>;
      details?: Array<Partial<ProductionDeliveryDetailItem>>;
    }
  ): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/delivery-details`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async saveProductionCustomerRequirements(
    packageId: number,
    requirements: Array<Partial<ProductionCustomerRequirement>>
  ): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/customer-requirements`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ requirements })
    });
  }

  async saveProductionSuppliedMaterials(
    packageId: number,
    items: Array<Partial<ProductionSuppliedMaterial>>
  ): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/supplied-materials`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify({ items })
    });
  }

  async saveProductionInspectionPlan(packageId: number, input: Partial<ProductionInspectionPlan>): Promise<ProductionDeliveryPackage> {
    return this.request(`/api/production/v1/production-delivery-packages/${packageId}/inspection`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getPurchaseReceiving(caseId: number): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/receiving`);
  }

  async savePurchaseReceiving(caseId: number, input: { confirmationType?: string; factoryName?: string; shippedDate?: string; confirmedDate?: string; confirmedQuantity?: number; inspectionResult?: string; remark?: string }): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/receiving`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async confirmPurchaseOrder(caseId: number, input: { purchaseOrderFileId?: number; purchaseOrderUploaded?: boolean; quantityMatched?: boolean; amountMatched?: boolean; differenceNote?: string; remark?: string }): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/purchase-order-final-confirmation`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async importPurchase(caseId: number): Promise<PurchaseReceiving> {
    return this.request(`/api/delivery-finance/v1/purchases/${caseId}/import`, { method: 'POST' });
  }

  async getCustomerOrder(caseId: number): Promise<CustomerOrder> {
    return this.request(`/api/delivery-finance/v1/customer-orders/${caseId}`);
  }

  async saveCustomerOrderStatus(caseId: number, input: CustomerOrderStatusInput): Promise<CustomerOrder> {
    return this.request(`/api/delivery-finance/v1/customer-orders/${caseId}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async receiveCustomerOrder(caseId: number, input: CustomerOrderStatusInput): Promise<CustomerOrder> {
    return this.request(`/api/delivery-finance/v1/customer-orders/${caseId}/receive`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getSalesImport(caseId: number): Promise<SalesImport> {
    return this.request(`/api/delivery-finance/v1/sales-imports/${caseId}`);
  }

  async getSalesPosting(caseId: number): Promise<SalesPosting> {
    return this.request(`/api/delivery-finance/v1/sales-postings/${caseId}`);
  }

  async saveSalesPosting(caseId: number, input: Partial<SalesPosting> & { lines?: SalesPostingLine[] }): Promise<SalesPosting> {
    return this.request(`/api/delivery-finance/v1/sales-postings/${caseId}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async confirmSalesPostingPayment(caseId: number, input: { paymentConfirmationType: 'PAID' | 'CREDIT'; paymentConfirmedDate?: string; paymentAmount?: number; paymentMethod?: string; paymentReferenceNo?: string; paymentRemark?: string }): Promise<SalesPosting> {
    return this.request(`/api/delivery-finance/v1/sales-postings/${caseId}/confirm-payment`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async finalizeSalesPosting(caseId: number): Promise<SalesPosting> {
    return this.request(`/api/delivery-finance/v1/sales-postings/${caseId}/finalize`, { method: 'POST' });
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

  async generateSalesImportExport(caseId: number, salesDate?: string): Promise<SalesExportHistory> {
    const query = salesDate ? `?salesDate=${encodeURIComponent(salesDate)}` : '';
    return this.request(`/api/sales-imports/${caseId}/exports/generated${query}`, { method: 'POST' });
  }

  async getCompletionChecks(caseId: number): Promise<CompletionCheck[]> {
    return this.request(`/api/delivery-finance/v1/completion-checks/${caseId}`);
  }

  async getCaseCompletion(caseId: number): Promise<CaseCompletion> {
    return this.request(`/api/core/v1/cases/${caseId}/completion-checks`);
  }

  async completeCase(caseId: number): Promise<CaseCompletion> {
    return this.request(`/api/core/v1/cases/${caseId}/complete`, { method: 'POST' });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    const token = this.getAuthToken?.();
    if (token && !headers.has('authorization')) {
      headers.set('authorization', `Bearer ${token}`);
    }
    const response = await this.fetcher(`${this.baseUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      const { message } = await this.readError(response);
      if (response.status === 401) {
        this.onUnauthorized?.();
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
    if (!response.ok) {
      const { message } = await this.readError(response);
      if (response.status === 401) {
        this.onUnauthorized?.();
      }
      throw new Error(message);
    }
  }

  private async readError(response: Response): Promise<{ message: string; hasBody: boolean }> {
    const fallback =
      response.status === 413
        ? 'ファイルサイズが大きすぎます。100MB以下のファイルをアップロードしてください。'
        : `TCP API の呼び出しに失敗しました。（HTTP ${response.status}）`;
    let raw = '';
    try {
      raw = await response.text();
    } catch {
      return { message: fallback, hasBody: false };
    }
    const hasBody = raw.trim().length > 0;
    if (!hasBody) {
      return { message: fallback, hasBody };
    }
    try {
      const body = JSON.parse(raw) as { message?: string; detail?: string; error?: string };
      return { message: body.message ?? body.detail ?? body.error ?? fallback, hasBody };
    } catch {
      return { message: raw || fallback, hasBody };
    }
  }
}
