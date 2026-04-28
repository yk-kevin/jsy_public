import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { NO_PERMISSION_TEXT } from './auth/permissions';

vi.mock('xlsx', async (importOriginal) => {
  const actual = await importOriginal<typeof import('xlsx')>();
  return { ...actual, writeFile: vi.fn() };
});

const adminUser = {
  userId: 1,
  userNo: 'U0001',
  loginId: 'admin',
  displayName: '管理者',
  roleCode: 'ADMIN',
  roleName: '管理者',
  effectiveRoleCode: 'ADMIN',
  email: 'admin@tcp.local',
  department: 'システム管理',
  status: 'ACTIVE',
  createdAt: '2026-04-27T00:00:00Z',
  updatedAt: '2026-04-27T00:00:00Z'
};

const platformRoles = [
  { roleCode: 'ADMIN', roleName: '管理者', description: '第一阶段拥有全部功能', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'SALES', roleName: '営業', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'SALES_MANAGER', roleName: '営業主管', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'PREPRESS', roleName: '制版担当', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'FACTORY', roleName: '工場担当', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'WAREHOUSE', roleName: '倉庫担当', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'ACCOUNTING', roleName: '経理', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' }
];

const platformUsers = [
  adminUser,
  {
    ...adminUser,
    userId: 2,
    userNo: 'U0002',
    loginId: 'sales01',
    displayName: '山田 太郎',
    roleCode: 'SALES',
    roleName: '営業',
    department: '営業部'
  }
];

const caseSummary = {
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerName: '株式会社山田商事',
  productName: 'A4チラシ',
  status: '概算待ち',
  expectedDeliveryDate: '2025/06/18'
};

const estimateDetail = {
  caseBrief: caseSummary,
  currentVersion: { quoteVersionId: 1, versionNo: 'v1.0' },
  versions: [
    { quoteVersionId: 1, versionNo: 'v1.0', createdAt: '2025/06/01', changedBy: '山田 太郎', changeSummary: '初回見積', status: '概算待ち' }
  ],
  quantityTiers: [
    { quantityTierId: 1, quantity: 10800, unitPrice: 11.8, amount: 127440, previousDiffRate: '+0%' }
  ],
  costItems: [
    { costItemId: 1, itemCategory: '印刷', vendorName: '自社工場', amount: 90000, note: '' }
  ],
  quoteDocuments: [
    { quoteDocumentId: 568, documentNo: 'QT-2025-00568' }
  ],
  feedback: []
};

const proofDetail = {
  main: {
    proofRequestId: 128,
    proofNo: 'PR-2025-00128',
    customerName: '株式会社山田商事',
    productName: 'A4チラシ',
    status: '制版依頼済み',
    requestDate: '2025/06/02',
    plannedDeliveryDate: '2025/06/08',
    plannedQuantity: 3,
    shippingAddressNotes: '山田商事 本社',
    colorSettingNotes: '4C',
    roundNo: 2,
    parentProofNo: undefined,
    reproofReasonTypes: undefined,
    reproofComment: undefined
  },
  handoff: {
    prepressStatus: '制版依頼済み',
    factoryShareStatus: '未共有',
    sharedAt: undefined,
    assigneeName: ''
  },
  receiving: {
    proofReceivingId: 128,
    status: '校正品完成',
    receivedDate: '2025/06/09',
    receiverName: '山田 太郎',
    receivedQuantity: 3,
    appearanceResult: '問題なし',
    trackingNo: 'TRK-001',
    deliveryCompany: 'ヤマト運輸',
    remark: ''
  },
  sorting: [
    { sortingId: 1, destinationName: '営業', quantity: 1, deliveryMethod: '保管', status: '未着手' }
  ],
  handoffFiles: [],
  feedback: [],
  rounds: [
    { proofRequestId: 127, proofNo: 'PR-2025-00128-R1', roundNo: 1, status: '完了' },
    { proofRequestId: 128, proofNo: 'PR-2025-00128', roundNo: 2, status: '制版依頼済み' }
  ]
};

const sharedProofDetail = {
  ...proofDetail,
  handoff: {
    ...proofDetail.handoff,
    factoryShareStatus: '工場共有済み',
    sharedAt: '2025/06/02 10:00',
    assigneeName: '田中 健'
  }
};

const reproofDetail = {
  ...proofDetail,
  main: {
    ...proofDetail.main,
    proofRequestId: 129,
    proofNo: 'PR-2025-00128-R3',
    status: '営業作成中',
    roundNo: 3,
    parentProofNo: 'PR-2025-00128',
    reproofReasonTypes: '色,印刷',
    reproofComment: '青味を調整して再校正'
  },
  handoff: {
    proofHandoffId: 129,
    prepressStatus: '未依頼',
    factoryShareStatus: '未共有',
    sharedAt: undefined,
    assigneeName: '田中 健'
  },
  receiving: {
    proofReceivingId: 0,
    status: '未受入'
  },
  rounds: [
    ...(proofDetail.rounds ?? []),
    { proofRequestId: 129, proofNo: 'PR-2025-00128-R3', roundNo: 3, status: '営業作成中', parentProofNo: 'PR-2025-00128', reproofReasonTypes: '色,印刷', reproofComment: '青味を調整して再校正' }
  ]
};

const finalEstimateApi = {
  finalEstimateId: 568,
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerName: '株式会社山田商事',
  productName: 'A4チラシ',
  productionRoute: '自社工場',
  shippingScheduledDate: '2025/06/18',
  status: '最終見積待ち',
  finalQuantity: 10800,
  unitPrice: 11.8,
  subtotalAmount: 127440,
  taxAmount: 12744,
  totalAmount: 140184
};

const customerOrderApi = {
  customerOrderId: 568,
  caseId: 568,
  orderNo: undefined,
  receivedStatus: '未受領',
  receivedDate: undefined,
  customerContactName: '山田 一郎',
  amountChecked: false,
  quantityChecked: false,
  remark: '顧客発注書待ち'
};

const receivedCustomerOrderApi = {
  ...customerOrderApi,
  orderNo: 'PO-2025-00421',
  receivedStatus: '受領済み',
  receivedDate: '2025/06/20',
  amountChecked: true,
  quantityChecked: true
};

const purchaseReceivingApi = {
  purchaseReceivingId: 568,
  caseId: 568,
  voucherNo: 'PU-2025-00921',
  status: '出荷済み',
  importStatus: '未取込',
  importedAt: undefined
};

const receivedPurchaseApi = {
  ...purchaseReceivingApi,
  status: '入荷済み'
};

const importedPurchaseApi = {
  ...receivedPurchaseApi,
  importStatus: '取込済み',
  importedAt: '2025/06/19 09:30'
};

const productionInstructionApi = {
  productionInstructionId: 568,
  caseId: 568,
  notificationMethod: 'システム通知',
  status: '生産連絡済み',
  factoryName: '東京第一工場',
  sentAt: '2025-06-10T10:00:00',
  faxMarkedAt: undefined
};

const salesImportApi = {
  salesImportId: 568,
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerName: '株式会社山田商事',
  customerOrderNo: 'PO-2025-00421',
  finalTotalAmount: 140184,
  salesVoucherNo: undefined,
  importStatus: '未取込',
  aladdinPostingStatus: '未計上',
  importedAt: undefined
};

const importedSalesImportApi = {
  ...salesImportApi,
  salesVoucherNo: 'SL-2025-00318',
  importStatus: '取込済み',
  aladdinPostingStatus: '計上済み',
  importedAt: '2025/06/20 12:00'
};

const salesImportHeaders = [
  '売上日付',
  '出荷日付',
  '現金区分',
  '担当者コード',
  '得意先コード',
  '得意先略称',
  '納品先コード',
  '納品先略称',
  '出庫倉庫コード',
  '案件NO',
  '相手先NO',
  '取引区分コード',
  '商品コード',
  'ロットNO',
  '商品名1',
  '商品名2',
  '荷姿区分',
  '入数',
  'ケース数',
  '売上数量',
  '売上単価',
  '売上金額',
  '明細備考1',
  '明細備考2',
  '明細メモ',
  '注文NO',
  '伝票備考',
  '伝票メモ',
  '拡張項目1',
  '拡張項目2'
] as const;

function buildSalesImportPreview(mode = 'ok') {
  const detail: Record<string, string | number> = {
    売上日付: '20260427',
    出荷日付: '20250618',
    現金区分: '掛け',
    担当者コード: 'S001',
    得意先コード: mode === 'missing-customer' ? '' : 'C-10234',
    得意先略称: '山田商事',
    納品先コード: 'D-20411',
    納品先略称: '山田商事 本社',
    出庫倉庫コード: 'WH-TOKYO',
    案件NO: 'QF-2025-00568',
    相手先NO: 'PO-2025-00421',
    取引区分コード: '01',
    商品コード: mode === 'missing-product' ? '' : 'PRD-A4-0001',
    ロットNO: 'LOT-20250618-00568',
    商品名1: 'A4チラシ',
    商品名2: '4色フルカラー',
    荷姿区分: '1',
    入数: 100,
    ケース数: 108,
    売上数量: 10800,
    売上単価: 11.8,
    売上金額: mode === 'amount-mismatch' ? 120000 : 127440,
    明細備考1: '最終見積確認済み',
    明細備考2: '',
    明細メモ: '顧客発注書受領後の売上取込',
    注文NO: 'PO-2025-00421',
    伝票備考: 'QuoteFlow生成',
    伝票メモ: '',
    拡張項目1: '',
    拡張項目2: ''
  };
  const checks = [
    { key: 'customer-order', label: '顧客発注書受領済み', ok: true, detail: '受領済み' },
    { key: 'customer-code', label: '得意先コード存在', ok: Boolean(detail.得意先コード), detail: String(detail.得意先コード || '未設定') },
    { key: 'product-code', label: '商品コード存在', ok: Boolean(detail.商品コード), detail: String(detail.商品コード || '未設定') },
    { key: 'warehouse-code', label: '出庫倉庫コード存在', ok: true, detail: String(detail.出庫倉庫コード) },
    { key: 'transaction-code', label: '取引区分コード存在', ok: true, detail: String(detail.取引区分コード) },
    { key: 'shipping-date', label: '出荷日付存在', ok: true, detail: String(detail.出荷日付) },
    { key: 'quantity', label: '売上数量存在', ok: true, detail: String(detail.売上数量) },
    { key: 'unit-price', label: '売上単価存在', ok: true, detail: String(detail.売上単価) },
    {
      key: 'amount',
      label: '売上金額 = 売上数量 × 売上単価',
      ok: mode !== 'amount-mismatch',
      detail: mode === 'amount-mismatch' ? '見積金額 127440 / 計算金額 120000' : '127440'
    }
  ];
  return {
    headers: [...salesImportHeaders],
    checks,
    missingFields: checks.filter((check) => !check.ok).map((check) => check.label),
    detail,
    amountValid: mode !== 'amount-mismatch'
  };
}

const salesExportHistoryApi = {
  exportHistoryId: 1,
  caseId: 568,
  customerOrderId: 568,
  salesImportId: 568,
  fileName: '売上データ取込_QF-2025-00568_20250620.xlsx',
  exportType: 'sales_excel',
  exportStatus: '出力済み',
  amount: 127440,
  taxAmount: 12744,
  totalAmount: 140184,
  exportedBy: 1,
  exportedAt: '2025-06-20T12:00:00',
  aladdinImportStatus: '未取込',
  aladdinVoucherNo: undefined
};

const businessFileApi = {
  id: 1,
  bizType: 'sales_import',
  bizId: '568',
  caseId: 568,
  fileType: 'sales_excel',
  fileName: '売上データ取込_QF-2025-00568_20250620.xlsx',
  fileSize: 1024,
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  storageProvider: 'metadata',
  uploadedAt: '2025-06-20T12:00:00'
};

const proofCopiedFileApi = {
  id: 21,
  bizType: 'proof',
  bizId: '129',
  caseId: 568,
  fileType: 'proof_pdf',
  fileName: 'proof_v2.pdf',
  fileSize: 1024,
  mimeType: 'application/pdf',
  storageProvider: 'metadata',
  uploadedAt: '2025-06-20T12:20:00',
  remark: 'copied from previous round: PDF校正データ'
};

const quotePdfFileApi = {
  id: 11,
  bizType: 'estimate_quote',
  bizId: '568',
  caseId: 568,
  fileType: 'quote_pdf',
  fileName: '見積書_概算_568.pdf',
  fileSize: 2048,
  mimeType: 'application/pdf',
  storageProvider: 'generated',
  uploadedAt: '2025-06-20T13:00:00'
};

const finalQuotePdfFileApi = {
  id: 12,
  bizType: 'final_quote',
  bizId: '568',
  caseId: 568,
  fileType: 'final_quote_pdf',
  fileName: '最終見積_QF-2025-00568.pdf',
  fileSize: 2048,
  mimeType: 'application/pdf',
  storageProvider: 'generated',
  uploadedAt: '2025-06-20T13:30:00'
};

const completionChecksApi = [
  { completionCheckId: 1, checkName: '仕入側完成', detail: 'アラジン仕入データ取込済み', status: '完了' },
  { completionCheckId: 2, checkName: '売上側完成', detail: '顧客発注書受領後に売上取込', status: '未完了' }
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

function testUser(roleCode: string) {
  return {
    ...adminUser,
    roleCode,
    roleName: roleCode,
    loginId: roleCode.toLowerCase(),
    displayName: roleCode
  };
}

function currentSessionUser() {
  const raw = window.localStorage.getItem('quoteflow.session');
  return raw ? JSON.parse(raw).user ?? adminUser : adminUser;
}

function saveTestSession(user = adminUser) {
  window.localStorage.setItem('quoteflow.session', JSON.stringify({ token: 'demo-token-1', user }));
}

beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    value: ResizeObserverMock
  });
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  });
  Object.defineProperty(window, 'getComputedStyle', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      getPropertyValue: () => '0px',
      overflow: 'hidden',
      overflowX: 'hidden',
      overflowY: 'hidden',
      width: '0px',
      height: '0px'
    }))
  });
});

beforeEach(() => {
  saveTestSession();
  let customerOrderReceived = false;
  let finalConfirmed = false;
  let productionStatus = '生産連絡済み';
  let purchaseReceived = false;
  let purchaseImported = false;
  let salesImported = false;
  let fileLinked = true;
  let caseCompleted = false;
  let salesExportHistories: typeof salesExportHistoryApi[] = [];
  let quotePdfFiles: typeof quotePdfFileApi[] = [];
  let finalQuotePdfFiles: typeof finalQuotePdfFileApi[] = [];
  let createdReproof = false;

  const productionStatusHistory = () => [
    {
      id: 1,
      caseId: 568,
      productionInstructionId: 568,
      fromStatus: '生産連絡済み',
      toStatus: productionStatus,
      action: productionStatus,
      operatedAt: '2025-06-20T10:00:00'
    }
  ];

  const caseCompletion = () => {
    const checks = [
      { name: '仕入側完成', passed: purchaseImported, status: purchaseImported ? '完了' : '未完了', detail: '仕入データ取込が完了していること' },
      { name: '売上側完成', passed: salesImported, status: salesImported ? '完了' : '未完了', detail: '売上データ取込が完了していること' },
      { name: '顧客発注書受領済み', passed: customerOrderReceived, status: customerOrderReceived ? '完了' : '未完了', detail: '顧客発注書が受領済みであること' },
      { name: '最終見積确认済み', passed: finalConfirmed, status: finalConfirmed ? '完了' : '未完了', detail: '最終見積の顧客確認が登録済みであること' },
      { name: '必要文件已关联', passed: fileLinked, status: fileLinked ? '完了' : '未完了', detail: '業務ファイルが1件以上関連付け済みであること' }
    ];
    return {
      caseId: 568,
      canComplete: checks.every((item) => item.passed),
      caseStatus: caseCompleted ? '完了' : 'POSTED',
      checks
    };
  };

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/platform/v1/auth/login')) {
        return jsonResponse({ token: 'demo-token-1', user: adminUser });
      }
      if (url.endsWith('/api/platform/v1/auth/me')) {
        return jsonResponse(currentSessionUser());
      }
      if (url.endsWith('/api/platform/v1/roles')) {
        return jsonResponse(platformRoles);
      }
      if (url.endsWith('/api/platform/v1/users/batch')) {
        return jsonResponse({ createdCount: 1, users: [platformUsers[1]] }, 201);
      }
      if (url.endsWith('/api/platform/v1/users') && init?.method === 'POST') {
        return jsonResponse(platformUsers[1], 201);
      }
      if (url.endsWith('/api/platform/v1/users')) {
        return jsonResponse(platformUsers);
      }
      if (url.includes('/api/core/v1/cases/by-no/')) {
        return jsonResponse(caseSummary);
      }
      if (url.endsWith('/api/quote/v1/cases/568/estimate-detail')) {
        return jsonResponse(estimateDetail);
      }
      if (url.endsWith('/api/quote/v1/quote-feedback')) {
        return jsonResponse(estimateDetail);
      }
      if (url.endsWith('/api/quote/v1/quote-documents/568/pdf')) {
        quotePdfFiles = [{ ...quotePdfFileApi, id: quotePdfFiles.length + 11 }, ...quotePdfFiles];
        return jsonResponse(quotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128')) {
        return jsonResponse(createdReproof ? { ...proofDetail, rounds: reproofDetail.rounds } : proofDetail);
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128-R3')) {
        return jsonResponse(reproofDetail);
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128/reproof')) {
        createdReproof = true;
        return jsonResponse({ proofRequestId: 129, proofNo: 'PR-2025-00128-R3', roundNo: 3, parentProofNo: 'PR-2025-00128', proof: reproofDetail }, 201);
      }
      if (url.endsWith('/api/production/v1/proof-handoffs/128/share-factory')) {
        return jsonResponse(sharedProofDetail);
      }
      if (url.endsWith('/api/quote/v1/cases/568/final-estimate')) {
        return jsonResponse(finalEstimateApi);
      }
      if (url.endsWith('/api/quote/v1/final-feedback')) {
        finalConfirmed = true;
        return jsonResponse({ ...finalEstimateApi, status: '顧客確認済み' }, 201);
      }
      if (url.endsWith('/api/quote/v1/final-quotes/568/pdf')) {
        finalQuotePdfFiles = [{ ...finalQuotePdfFileApi, id: finalQuotePdfFiles.length + 12 }, ...finalQuotePdfFiles];
        return jsonResponse(finalQuotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/production/v1/production-instructions/568/status-history')) {
        return jsonResponse(productionStatusHistory());
      }
      if (url.endsWith('/api/production/v1/production-instructions/568/status')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { toStatus?: string };
        productionStatus = body.toStatus ?? productionStatus;
        return jsonResponse({ ...productionInstructionApi, status: productionStatus });
      }
      if (url.endsWith('/api/production/v1/production-instructions/568/send')) {
        productionStatus = '生産連絡済み';
        return jsonResponse({ ...productionInstructionApi, status: productionStatus });
      }
      if (url.endsWith('/api/production/v1/production-instructions/568')) {
        return jsonResponse({ ...productionInstructionApi, status: productionStatus });
      }
      if (url.endsWith('/api/delivery-finance/v1/customer-orders/568')) {
        return jsonResponse(customerOrderReceived || window.location.pathname.includes('/sales/') ? receivedCustomerOrderApi : customerOrderApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/customer-orders/568/receive')) {
        customerOrderReceived = true;
        return jsonResponse(receivedCustomerOrderApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/purchases/568/receiving')) {
        if (init?.method === 'POST') {
          purchaseReceived = true;
          return jsonResponse(receivedPurchaseApi);
        }
        return jsonResponse(purchaseImported ? importedPurchaseApi : purchaseReceived ? receivedPurchaseApi : purchaseReceivingApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-imports/568')) {
        return jsonResponse(salesImported ? importedSalesImportApi : salesImportApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-imports/568/import')) {
        salesImported = true;
        return jsonResponse(importedSalesImportApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/purchases/568/import')) {
        purchaseImported = true;
        return jsonResponse(importedPurchaseApi);
      }
      if (url.endsWith('/api/cases/568/completion-checks')) {
        return jsonResponse(caseCompletion());
      }
      if (url.endsWith('/api/cases/568/complete')) {
        caseCompleted = true;
        return jsonResponse({ ...caseCompletion(), caseStatus: '完了' });
      }
      if (url.includes('/api/sales-imports/568/preview')) {
        return jsonResponse(buildSalesImportPreview(window.localStorage.getItem('sales-preview-mode') ?? 'ok'));
      }
      if (url.endsWith('/api/sales-imports/568/exports') && init?.method === 'POST') {
        salesExportHistories = [{ ...salesExportHistoryApi, exportHistoryId: salesExportHistories.length + 1 }, ...salesExportHistories];
        return jsonResponse(salesExportHistories[0], 201);
      }
      if (url.endsWith('/api/sales-imports/568/exports')) {
        return jsonResponse(salesExportHistories);
      }
      if (url.startsWith('/api/files?')) {
        const parsed = new URL(url, 'http://localhost');
        if (parsed.searchParams.get('bizType') === 'estimate_quote') {
          return jsonResponse(quotePdfFiles);
        }
        if (parsed.searchParams.get('bizType') === 'final_quote') {
          return jsonResponse(finalQuotePdfFiles);
        }
        if (parsed.searchParams.get('bizType') === 'proof' && parsed.searchParams.get('bizId') === '129') {
          return jsonResponse(createdReproof ? [proofCopiedFileApi] : []);
        }
        return jsonResponse([]);
      }
      if (url.endsWith('/api/files/upload')) {
        fileLinked = true;
        return jsonResponse(businessFileApi, 201);
      }
      if (url.endsWith('/api/delivery-finance/v1/completion-checks/568')) {
        return jsonResponse(completionChecksApi.map((item) => item.checkName === '仕入側完成' && purchaseImported ? { ...item, status: '完了' } : item.checkName === '売上側完成' && salesImported ? { ...item, status: '完了' } : item));
      }
      return jsonResponse({});
    })
  );
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
  vi.clearAllMocks();
});

describe('App', () => {
  it('renders the QuoteFlow dashboard shell', () => {
    render(<App />);
    expect(screen.getAllByText('QuoteFlow').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ダッシュボード').length).toBeGreaterThan(0);
    expect(screen.getByText('0426 業務フロー')).toBeTruthy();
  });

  it.each([
    ['/estimates', '案件・見積一覧'],
    ['/estimates/new', '案件作成'],
    ['/estimates/QF-2025-00568/calculation', '見積概算詳細'],
    ['/estimates/QF-2025-00568/quote-preview', '見積書（概算）プレビュー'],
    ['/proofs', '校正依頼一覧'],
    ['/proofs/PR-2025-00128', '校正依頼書'],
    ['/proofs/PR-2025-00128/receiving', '校正品受入・仕分け'],
    ['/final-estimates/QF-2025-00568', '最終見積・受注'],
    ['/production/QF-2025-00568/instruction', '下版・生産連絡'],
    ['/purchases/QF-2025-00568/receiving', '仕入れ・入荷'],
    ['/sales/QF-2025-00568/customer-order', '顧客注文書 / 顧客発注書受領'],
    ['/sales/QF-2025-00568/import', '売上データ取込'],
    ['/masters/customers', '顧客マスタ'],
    ['/masters/products', '商品・仕様マスタ'],
    ['/masters/factories', '工場・仕入先マスタ'],
    ['/settings/users', 'ユーザー・権限設定']
  ])('renders route %s', (path, title) => {
    window.history.pushState({}, '', path);
    render(<App />);
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  });

  it('registers estimate feedback when sample is confirmed', () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    return waitFor(() => expect(screen.getAllByText('10,800 部').length).toBeGreaterThan(0)).then(() => {
      fireEvent.click(screen.getByRole('button', { name: '反馈を登録' }));
      return waitFor(() => {
        const calls = (fetch as ReturnType<typeof vi.fn>).mock.calls.map(([url]) => String(url));
        expect(calls.some((url) => url.endsWith('/api/quote/v1/quote-feedback'))).toBe(true);
      });
    });
  });

  it('shows factory shared status after sharing proof handoff', () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);
    return waitFor(() => expect(screen.getAllByText('株式会社山田商事').length).toBeGreaterThan(0)).then(() => {
      fireEvent.click(screen.getAllByText('工場へ共有')[0]);
      return waitFor(() => expect(screen.getAllByText('工場共有済み').length).toBeGreaterThan(0));
    });
  });

  it('generates estimate quote PDF and shows the file record', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /PDF出力/ })).toBeTruthy());
    expect(screen.queryByText(/原価|利益率|材料費|加工費/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /PDF出力/ }));
    await waitFor(() => expect(screen.getAllByText('見積書_概算_568.pdf').length).toBeGreaterThan(0));
    expect(screen.getAllByText('quote_pdf').length).toBeGreaterThan(0);
  });

  it('keeps estimate quote PDF file after page reload', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /PDF出力/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /PDF出力/ }));
    await waitFor(() => expect(screen.getAllByText('見積書_概算_568.pdf').length).toBeGreaterThan(0));

    cleanup();
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('見積書_概算_568.pdf').length).toBeGreaterThan(0));
  });

  it('shows reproof reasons when sample feedback is reproof', () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    fireEvent.click(screen.getAllByText('再校正')[0]);
    expect(screen.getByText('再校正原因')).toBeTruthy();
    expect(screen.getByLabelText('色')).toBeTruthy();
  });

  it('creates a new proof round when sample feedback is reproof', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    fireEvent.click(screen.getAllByText('再校正')[0]);
    fireEvent.click(screen.getByLabelText('色'));
    fireEvent.click(screen.getByLabelText('印刷'));
    fireEvent.change(screen.getByPlaceholderText('再校正コメント'), { target: { value: '青味を調整して再校正' } });
    fireEvent.click(screen.getByText('結果を登録'));
    await waitFor(() => expect(screen.getAllByText(/PR-2025-00128-R3/).length).toBeGreaterThan(0));
    expect(screen.getByText(/第3回校正/)).toBeTruthy();
    expect(screen.getByText(/コピー元校正依頼: PR-2025-00128/)).toBeTruthy();
  });

  it('opens the new reproof detail with copied files and proof rounds', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    fireEvent.click(screen.getAllByText('再校正')[0]);
    fireEvent.click(screen.getByLabelText('色'));
    fireEvent.click(screen.getByText('結果を登録'));
    await waitFor(() => expect(screen.getByText('新しい校正依頼を開く')).toBeTruthy());
    fireEvent.click(screen.getByText('新しい校正依頼を開く'));
    await waitFor(() => expect(screen.getAllByText('第3回校正').length).toBeGreaterThan(0));
    expect(screen.getAllByText('PR-2025-00128').length).toBeGreaterThan(0);
    expect(screen.getAllByText('proof_v2.pdf').length).toBeGreaterThan(0);
    expect(screen.getAllByText('copied').length).toBeGreaterThan(0);
  });

  it('keeps original sample OK flow available', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByText('結果を登録')).toBeTruthy());
    fireEvent.click(screen.getByText('結果を登録'));
    await waitFor(() => expect(screen.getAllByText('OK').length).toBeGreaterThan(0));
  });

  it('updates production status to in progress', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: '生産開始にする' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '生産開始にする' }));
    await waitFor(() => expect(screen.getAllByText('生産中').length).toBeGreaterThan(0));
  });

  it('updates production status to completed', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: '生産完了にする' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '生産完了にする' }));
    await waitFor(() => expect(screen.getAllByText('生産完了').length).toBeGreaterThan(0));
  });

  it('updates production status to shipped', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: '出荷済みにする' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '出荷済みにする' }));
    await waitFor(() => expect(screen.getAllByText('出荷済み').length).toBeGreaterThan(0));
  });

  it('marks purchase receiving as received', async () => {
    window.history.pushState({}, '', '/purchases/QF-2025-00568/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByTestId('purchase-receiving-save')).toBeTruthy());
    fireEvent.click(screen.getByTestId('purchase-receiving-save'));
    await waitFor(() => expect(screen.getAllByText(/入荷状態: 入荷済み/).length).toBeGreaterThan(0));
  });

  it('marks purchase completion check after purchase import', async () => {
    window.history.pushState({}, '', '/purchases/QF-2025-00568/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: '再取込' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '再取込' }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));
    cleanup();
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('仕入側完成: 完了').length).toBeGreaterThan(0));
  });

  it('marks final order as received after purchase order upload event', () => {
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    fireEvent.change(screen.getByTestId('customer-order-upload-input'), {
      target: {
        files: [new File(['dummy'], 'po.pdf', { type: 'application/pdf' })]
      }
    });
    return waitFor(() => {
      expect(screen.getAllByText('受領済み').length).toBeGreaterThan(0);
      expect(screen.getAllByText('未取込').length).toBeGreaterThan(0);
    });
  });

  it('generates final quote PDF and shows the file record', async () => {
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /最終見積 PDF 出力/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /最終見積 PDF 出力/ }));
    await waitFor(() => expect(screen.getAllByText('最終見積_QF-2025-00568.pdf').length).toBeGreaterThan(0));
    expect(screen.getAllByText('final_quote_pdf').length).toBeGreaterThan(0);
  });

  it('keeps final quote PDF file after page reload', async () => {
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /最終見積 PDF 出力/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /最終見積 PDF 出力/ }));
    await waitFor(() => expect(screen.getAllByText('最終見積_QF-2025-00568.pdf').length).toBeGreaterThan(0));

    cleanup();
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('最終見積_QF-2025-00568.pdf').length).toBeGreaterThan(0));
  });

  it('keeps sales import status visible', () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    expect(screen.getByText('現在の状態: 未取込')).toBeTruthy();
    expect(screen.getAllByText('売上データ取込').length).toBeGreaterThan(0);
  });

  it('generates sales import preview and marks it imported', async () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getByText('株式会社山田商事')).toBeTruthy());
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect(screen.getAllByText('PRD-A4-0001').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /Excel出力/ }));
    await waitFor(() => expect(screen.getAllByText('出力済み').length).toBeGreaterThan(0));
    await waitFor(() => expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /アラジン取込済みにする/ }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));
  });

  it('uses master data mapping in sales import preview', async () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect(screen.getAllByText('C-10234').length).toBeGreaterThan(0));
    expect(screen.getAllByText('PRD-A4-0001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('WH-TOKYO').length).toBeGreaterThan(0);
    expect(screen.getAllByText('PO-2025-00421').length).toBeGreaterThan(1);
  });

  it('blocks sales Excel output when product code is missing', async () => {
    window.localStorage.setItem('sales-preview-mode', 'missing-product');
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getByText('商品コード存在')).toBeTruthy());
    expect(screen.getByText('商品コード存在').closest('.check-row')?.textContent).toContain('NG');
    expect((screen.getByRole('button', { name: /Excel出力/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('blocks sales Excel output when customer code is missing', async () => {
    window.localStorage.setItem('sales-preview-mode', 'missing-customer');
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getByText('得意先コード存在')).toBeTruthy());
    expect(screen.getByText('得意先コード存在').closest('.check-row')?.textContent).toContain('NG');
    expect((screen.getByRole('button', { name: /Excel出力/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('blocks sales Excel output when amount check fails', async () => {
    window.localStorage.setItem('sales-preview-mode', 'amount-mismatch');
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getByText('売上金額 = 売上数量 × 売上単価')).toBeTruthy());
    expect(screen.getByText('売上金額 = 売上数量 × 売上単価').closest('.check-row')?.textContent).toContain('NG');
    expect((screen.getByRole('button', { name: /Excel出力/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps sales Excel column order from backend preview', async () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect(screen.getAllByText('売上日付').length).toBeGreaterThan(0));
    const headers = screen.getAllByRole('columnheader').map((header) => header.textContent);
    expect(headers.slice(0, salesImportHeaders.length)).toEqual([...salesImportHeaders]);
  });

  it('keeps sales export history after page reload', async () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    fireEvent.click(screen.getByRole('button', { name: /Excel出力/ }));
    await waitFor(() => expect(screen.getAllByText('出力済み').length).toBeGreaterThan(0));

    cleanup();
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('出力済み').length).toBeGreaterThan(0));
  });

  it('marks sales completion check after sales import', async () => {
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /アラジン取込済みにする/ }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));
    cleanup();
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('売上側完成: 完了').length).toBeGreaterThan(0));
  });

  it('completes the case when all completion checks pass', async () => {
    window.history.pushState({}, '', '/purchases/QF-2025-00568/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: '再取込' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '再取込' }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));

    cleanup();
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /アラジン取込済みにする/ }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));

    cleanup();
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getByText('最終反馈を登録')).toBeTruthy());
    fireEvent.click(screen.getByText('最終反馈を登録'));
    fireEvent.change(screen.getByTestId('customer-order-upload-input'), {
      target: {
        files: [new File(['dummy'], 'po.pdf', { type: 'application/pdf' })]
      }
    });
    await waitFor(() => expect((screen.getByRole('button', { name: '案件完結にする' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: '案件完結にする' }));
    await waitFor(() => expect(screen.getAllByText('完了').length).toBeGreaterThan(0));
  });

  it('hides internal cost and profit information from sales users', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('見積概算詳細').length).toBeGreaterThan(0));
    expect(screen.getByText('権限がありません')).toBeTruthy();
    expect(screen.queryByText('利益率')).toBeNull();
    expect(screen.queryByText('利益額')).toBeNull();
  });

  it('shows internal cost and profit information to sales managers', async () => {
    saveTestSession(testUser('SALES_MANAGER'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('見積概算詳細').length).toBeGreaterThan(0));
    expect(screen.getAllByText('原価内訳').length).toBeGreaterThan(0);
    expect(screen.getByText('利益率')).toBeTruthy();
  });

  it('allows factory users to advance production status but not send factory instructions', async () => {
    saveTestSession(testUser('FACTORY'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /生産開始にする/ })).toBeTruthy());
    expect((screen.getByRole('button', { name: /生産開始にする/ }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /工場へ送信/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('allows accounting users to generate sales data, export Excel, and mark Aladdin imported', async () => {
    saveTestSession(testUser('ACCOUNTING'));
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /売上データを生成/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上データを生成/ }));
    await waitFor(() => expect(screen.getAllByText('PRD-A4-0001').length).toBeGreaterThan(0));
    expect((screen.getByRole('button', { name: /Excel出力/ }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Excel出力/ }));
    await waitFor(() => expect(screen.getAllByText('出力済み').length).toBeGreaterThan(0));
    expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('blocks sales users from marking Aladdin imported and explains the missing permission', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /アラジン取込済みにする/ })).toBeTruthy());
    const button = screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.mouseEnter(button.parentElement ?? button);
    await waitFor(() => expect(screen.getByText(NO_PERMISSION_TEXT)).toBeTruthy());
  });

  it('logs in with the platform auth endpoint', async () => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/login');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }));
    await waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
    expect(window.localStorage.getItem('quoteflow.session')).toContain('demo-token-1');
  });

  it('loads real role and user management data through platform endpoints', async () => {
    window.history.pushState({}, '', '/settings/users');
    render(<App />);
    await waitFor(() => expect(screen.getByText('山田 太郎')).toBeTruthy());
    expect(screen.getByText('営業: ADMIN')).toBeTruthy();
    expect(screen.getAllByText('Excel一括追加').length).toBeGreaterThan(0);
  });
});
