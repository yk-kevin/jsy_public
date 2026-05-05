import type { ReactNode } from 'react';

export type PrototypeViewState = 'normal' | 'loading' | 'empty' | 'error' | 'permission';

export type PrototypeStatus = 'done' | 'current' | 'blocked' | 'pending' | 'warning';

export type PrototypeFile = {
  id: string;
  name: string;
  type: string;
  source: string;
  uploadedAt: string;
  owner: string;
  styleCode?: string;
};

export type PrototypeAction = {
  label: string;
  disabledReason?: string;
  prototypeOnly?: boolean;
  danger?: boolean;
};

export type BlockingReason = {
  area: string;
  reason: string;
  severity: 'error' | 'warning' | 'info';
};

export type RiskNotice = {
  title: string;
  description: string;
};

export type RecentActivity = {
  time: string;
  actor: string;
  action: string;
};

export type ModuleStatus = {
  key: string;
  label: string;
  status: PrototypeStatus;
  summary: string;
  nextUrl?: string;
};

export type CaseFlow = {
  caseId: string;
  customerName: string;
  tokuisakiName: string;
  productName: string;
  owner: string;
  currentStage: string;
  nextAction: string;
  statusSummary: string;
  productionPath: string;
  downplateStatus: string;
  packageCompleteness: number;
  modules: ModuleStatus[];
  blockers: BlockingReason[];
  risks: RiskNotice[];
  activities: RecentActivity[];
  files: PrototypeFile[];
};

export type QuoteHistory = {
  selectedVersion: string;
  selectedQuantity: number;
  grossSummary: string;
  versions: Array<{
    versionNo: string;
    quoteType: string;
    status: string;
    quantities: Array<{ quantity: number; unitPrice: number; totalPrice: number; selected: boolean }>;
    fileName: string;
    createdAt: string;
    createdBy: string;
  }>;
};

export type CorrectionStyle = {
  code: string;
  name: string;
  originalRequirement: string;
  samplePlanQuantity: number;
  plateCompletionNote: string;
  note: string;
  pngFile?: PrototypeFile;
  files: PrototypeFile[];
};

export type FactoryOption = {
  id: string;
  type: string;
  name: string;
  region: string;
};

export type ProofRequestField = {
  key: string;
  value: string;
  inputType: 'manual' | 'select';
  options?: string[];
  ownerRole: 'sales' | 'prepress';
};

export type CorrectionRequest = {
  requestNo: string;
  status: string;
  currentVersion: string;
  productionPath: string;
  factoryType: string;
  sampleFactory: string;
  massProductionFactory: string;
  factoryOptions: FactoryOption[];
  styles: CorrectionStyle[];
  proofRequestSheet: {
    status: string;
    updatedBy: string;
    updatedAt: string;
    fields: ProofRequestField[];
  };
  assemblyMethod: {
    description: string;
    materials: PrototypeFile[];
  };
  shareBlockingReasons: BlockingReason[];
  sharedHistory: Array<{ version: string; sharedAt: string; sharedBy: string; note: string }>;
  risk: RiskNotice;
};

export type FactoryCorrectionPackage = {
  version: string;
  sharedAt: string;
  sharedBy: string;
  styles: Array<{ code: string; name: string; instruction: string }>;
  files: PrototypeFile[];
  confirmedAt?: string;
};

export type DepartmentOption = {
  id: string;
  name: string;
  category: string;
};

export type SampleStyleRoundResult = {
  code: string;
  name: string;
  readonly: boolean;
  readonlyReason?: string;
  factoryProducedQuantity: number;
  factoryDeliveredQuantity: number;
  salesReceivedQuantity: number;
  departmentDistributions: Array<{ departmentId: string; departmentName: string; quantity: number }>;
  customerSentQuantity: number;
  customerResult: 'ok' | 'remake_required' | 'pending';
  remakeReason?: string;
  carriedFromPreviousRound?: boolean;
  note: string;
};

export type SampleResults = {
  proofRequestNo: string;
  currentRoundNo: string;
  currentRoundStatus: string;
  proofRequestVersion: string;
  factoryProductionStatus: string;
  factoryDeliveryStatus: string;
  salesReceivingStatus: string;
  departmentOptions: DepartmentOption[];
  previousRounds: Array<{
    roundNo: string;
    status: string;
    readonly: boolean;
    summary: string;
  }>;
  okCount: number;
  pendingCount: number;
  remakeCount: number;
  canDownplate: boolean;
  styles: SampleStyleRoundResult[];
};

export type DownplateConfirmation = {
  status: string;
  confirmedAt?: string;
  source: string;
  note: string;
  attachment?: PrototypeFile;
  blockedReason?: string;
};

export type ProductionPackage = {
  packageNo: string;
  status: string;
  completeness: number;
  missingItems: string[];
  basicInfo: Record<string, string>;
  styles: Array<Record<string, string>>;
  quantities: Array<Record<string, string | number>>;
  materials: Array<Record<string, string | number>>;
  assembly: { description: string; image: PrototypeFile };
  packaging: Record<string, string | number>;
  deliveryAddress: {
    inputText: string;
    fields: Record<string, string>;
    customerMaterials: PrototypeFile[];
    overviewKeys: Record<string, string>;
    deliveryDetails: Array<Record<string, string | number>>;
  };
  customerRequirements: Array<{ type: string; title: string; description: string; materials: PrototypeFile[] }>;
  labels: Array<Record<string, string | number>>;
  files: PrototypeFile[];
};

export type FactoryProductionPackage = {
  confirmedAt?: string;
  factory: string;
  packageSummary: string;
  quantities: Array<Record<string, string | number>>;
  requirements: Array<{ title: string; description: string }>;
  files: PrototypeFile[];
};

export type ReceivingStatus = {
  shipmentStatus: string;
  factory: string;
  shippedAt: string;
  shippedQuantity: number;
  deliveryTarget: string;
  directShip: boolean;
  receivedStatus: string;
  confirmedBy?: string;
  confirmedAt?: string;
  note: string;
};

export type PurchaseOrderConfirmation = {
  status: string;
  file?: PrototypeFile;
  confirmedBy?: string;
  confirmedAt?: string;
  systemSummary: Array<{ label: string; value: string }>;
  note: string;
};

export type FinalEstimate = {
  status: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  sourceSummary: Array<{ label: string; value: string }>;
  files: PrototypeFile[];
  feedback: string;
};

export type SalesExport = {
  status: string;
  checks: Array<{ label: string; status: PrototypeStatus; message: string }>;
  rows: Array<Record<string, string | number>>;
  history: Array<{ fileName: string; exportedBy: string; exportedAt: string; status: string }>;
};

export type CustomerDeliveryRequirements = {
  customerName: string;
  requirements: Array<{
    type: string;
    title: string;
    description: string;
    effectiveFrom: string;
    effectiveTo: string;
    image?: PrototypeFile;
  }>;
};

export type PrototypePageConfig = {
  title: string;
  breadcrumb: string[];
  role: string;
  goal: string;
  statusTitle: string;
  nextAction: string;
  primaryAction: PrototypeAction;
  secondaryActions?: PrototypeAction[];
  blockers?: BlockingReason[];
  risks?: RiskNotice[];
  render: (data: unknown) => ReactNode;
};
