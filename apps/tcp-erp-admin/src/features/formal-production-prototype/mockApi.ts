import {
  caseFlow,
  correctionRequest,
  customerDeliveryRequirements,
  downplateConfirmation,
  factoryCorrectionPackage,
  factoryProductionPackage,
  finalEstimate,
  productionPackage,
  purchaseOrderConfirmation,
  quoteHistory,
  receivingStatus,
  salesExport,
  sampleResults
} from './mockData';
import type {
  CaseFlow,
  CorrectionRequest,
  CustomerDeliveryRequirements,
  DownplateConfirmation,
  FactoryCorrectionPackage,
  FactoryProductionPackage,
  FinalEstimate,
  ProductionPackage,
  PurchaseOrderConfirmation,
  QuoteHistory,
  ReceivingStatus,
  SalesExport,
  SampleResults
} from './types';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function withCaseId<T extends { caseId?: string }>(value: T, caseId: string): T {
  return { ...clone(value), caseId };
}

function resolve<T>(value: T): Promise<T> {
  return new Promise((done) => {
    window.setTimeout(() => done(clone(value)), 220);
  });
}

function normalizeSampleResults(value: SampleResults): SampleResults {
  const next = clone(value) as SampleResults & {
    styles?: Array<Record<string, unknown>>;
  };
  if (next.proofRequestNo) return next;

  return {
    ...next,
    proofRequestNo: 'CR-QF-PROTOTYPE-0504',
    currentRoundNo: 'R2',
    currentRoundStatus: '営業受領・顧客確認中',
    proofRequestVersion: 'v3 draft',
    factoryProductionStatus: 'R2 サンプル制作完了',
    factoryDeliveryStatus: '2026-05-04 工場交付済み',
    salesReceivingStatus: '営業受領済み / 分配登録中',
    departmentOptions: [
      { id: 'sales-tokyo', name: '営業部 東京', category: '営業' },
      { id: 'quality', name: '品質確認チーム', category: '品質' },
      { id: 'planning', name: '企画部', category: '企画' },
      { id: 'archive', name: '社内保管サンプル棚', category: '保管' }
    ],
    previousRounds: [
      { roundNo: 'R1', status: '顧客差し戻しあり', readonly: true, summary: 'A/C は OK。B は背景色差異で差し戻し、R2 に継続。' }
    ],
    okCount: 2,
    pendingCount: 1,
    remakeCount: 0,
    canDownplate: false,
    styles: (next.styles ?? []).map((style, index) => ({
      code: String(style.code ?? index + 1),
      name: String(style.name ?? '-'),
      readonly: index !== 1,
      readonlyReason: index !== 1 ? '前回ラウンドで顧客 OK 済み。現行ラウンドでは参照のみ反映。' : undefined,
      factoryProducedQuantity: index === 1 ? 8 : 0,
      factoryDeliveredQuantity: index === 1 ? 8 : 0,
      salesReceivedQuantity: index === 1 ? 8 : 0,
      departmentDistributions: index === 1
        ? [
            { departmentId: 'quality', departmentName: '品質確認チーム', quantity: 2 },
            { departmentId: 'sales-tokyo', departmentName: '営業部 東京', quantity: 1 }
          ]
        : [{ departmentId: 'archive', departmentName: '社内保管サンプル棚', quantity: 1 }],
      customerSentQuantity: index === 1 ? 5 : 0,
      customerResult: index === 1 ? 'pending' : 'ok',
      carriedFromPreviousRound: index !== 1,
      note: index === 1 ? 'R1 差し戻し後の再サンプル。顧客確認待ち。' : '前回 OK を参照のみ反映'
    }))
  };
}

export function getCaseFlow(caseId: string): Promise<CaseFlow> {
  return resolve(withCaseId(caseFlow, caseId));
}

export function getQuoteHistory(_caseId: string): Promise<QuoteHistory> {
  return resolve(quoteHistory);
}

export function getCorrectionRequest(_caseId: string): Promise<CorrectionRequest> {
  return resolve(correctionRequest);
}

export function getFactoryCorrectionPackage(_caseId: string): Promise<FactoryCorrectionPackage> {
  return resolve(factoryCorrectionPackage);
}

export function getSampleResults(_caseId: string): Promise<SampleResults> {
  return resolve(normalizeSampleResults(sampleResults));
}

export function getDownplateConfirmation(_caseId: string): Promise<DownplateConfirmation> {
  return resolve(downplateConfirmation);
}

export function getProductionPackage(_caseId: string): Promise<ProductionPackage> {
  return resolve(productionPackage);
}

export function getFactoryProductionPackage(_caseId: string): Promise<FactoryProductionPackage> {
  return resolve(factoryProductionPackage);
}

export function getReceivingStatus(_caseId: string): Promise<ReceivingStatus> {
  return resolve(receivingStatus);
}

export function getPurchaseOrderConfirmation(_caseId: string): Promise<PurchaseOrderConfirmation> {
  return resolve(purchaseOrderConfirmation);
}

export function getFinalEstimate(_caseId: string): Promise<FinalEstimate> {
  return resolve(finalEstimate);
}

export function getSalesExport(_caseId: string): Promise<SalesExport> {
  return resolve(salesExport);
}

export function getCustomerDeliveryRequirements(_customerId: string): Promise<CustomerDeliveryRequirements> {
  return resolve(customerDeliveryRequirements);
}
