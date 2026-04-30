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
  { roleCode: 'FACTORY', roleName: '工場担当', description: '第一阶段按管理者权限处理', effectiveRoleCode: 'ADMIN' }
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
  status: 'WAITING_ESTIMATE',
  statusLabel: '概算待ち',
  expectedDeliveryDate: '2025-06-18',
  expectedDeliveryStartDate: '2025-06-18',
  expectedDeliveryEndDate: '2025-06-25'
};

const caseSummaries = [
  caseSummary,
  {
    ...caseSummary,
    caseId: 567,
    caseNo: 'QF-2025-00567',
    productName: 'B5パンフレット',
    status: 'PROOF_SAMPLE_IN_PROGRESS',
    statusLabel: '校正品制作中'
  }
];

const dashboardApi = {
  kpis: [
    { title: '進行中案件', value: 2 },
    { title: '概算待ち', value: 1 },
    { title: '校正中', value: 1 },
    { title: '最終見積待ち', value: 0 },
    { title: '顧客発注書未受領', value: 0 },
    { title: '売上データ未取込', value: 0 }
  ],
  todos: [],
  activities: [],
  flowSteps: []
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
    {
      quoteDocumentId: 568,
      documentNo: 'QT-2025-00568',
      caseId: 568,
      quoteVersionId: 1,
      quantity: 10800,
      unitPrice: 366,
      totalAmount: 3952800,
      status: 'PENDING_CUSTOMER_CONFIRMATION',
      confirmationToken: 'token-568',
      sourceGridWorkbookId: 77,
      sourceGridSheetName: '10800',
      sourceGridTemplateVersionId: 1
    }
  ],
  feedback: []
};

const costTemplatesApi = [
  { id: 1, name: 'デフォルト：アクリルスタンド原価計算書', productType: 'アクリルスタンド', isDefault: true, status: 'ACTIVE' }
];

const costWorkbookApi = {
  id: 1,
  caseId: 568,
  templateId: 1,
  status: 'parsed',
  sheets: [
    {
      id: 101,
      sheetName: '10800',
      quantity: 10800,
      status: '未計算',
      recommended: true,
      summary: {
        unitPrice: 366,
        salesTotal: 3952800,
        costTotal: 3080413,
        costUnit: 285.22,
        marginRate: 22.07
      },
      rows: [
        {
          id: 1001,
          part: '本体',
          material: '透明アクリル3mm厚',
          size: '200×120',
          printColor: 'UVインクジェット4C＋白',
          process: 'レーザーカット',
          supplier: '印西',
          orderQuantity: 11520,
          unitCost: 218.4,
          amount: 2516928,
          note: ''
        }
      ],
      packaging: ['個装：OPP袋入れ'],
      patternBreakdown: ['18柄 / 均等割り'],
      calculationCheck: { status: 'success', message: '売上・原価・利益率の計算に矛盾はありません。' }
    }
  ]
};

const quoteVersionsApi = [
  { quoteVersionId: 1, versionNo: 'v1.0', status: '現行', changedBy: '山田 太郎', changeSummary: '初回見積', createdAt: '2025/06/01' }
];

const costGridTemplatesApi = [
  {
    templateVersionId: 1,
    templateName: 'アクリルスタンド原価計算',
    productType: 'アクリルスタンド',
    versionNo: 'v1',
    status: 'PUBLISHED',
    visibility: 'PUBLIC',
    ownerUserId: 1
  },
  {
    templateVersionId: 2,
    templateName: '個人テンプレート草稿',
    productType: 'アクリルスタンド',
    versionNo: 'draft',
    status: 'DRAFT',
    visibility: 'PRIVATE',
    ownerUserId: 1,
    parentTemplateVersionId: 1
  }
];

const gridWorkbookApi = {
  id: 77,
  caseId: 568,
  quoteVersionId: 1,
  templateVersionId: 1,
  status: 'EDITING',
  readonly: false,
  sheets: [
    {
      id: 701,
      sheetName: '10800',
      sheetRole: 'cost_quantity',
      rows: [
        { rowKey: 'quantity', rowNo: 10, label: '数量' },
        { rowKey: 'body', rowNo: 13, label: '本体' },
        { rowKey: 'summary', rowNo: 43, label: '合計' }
      ],
      columns: [
        { columnKey: 'L', columnRef: 'L', label: '数量/単価', valueType: 'number' },
        { columnKey: 'AC', columnRef: 'AC', label: '発注数量', valueType: 'number' },
        { columnKey: 'AF', columnRef: 'AF', label: '単価', valueType: 'money' },
        { columnKey: 'AH', columnRef: 'AH', label: '金額', valueType: 'money' },
        { columnKey: 'AJ', columnRef: 'AJ', label: '合計', valueType: 'money' }
      ],
      cells: [
        { id: 1, rowKey: 'quantity', columnKey: 'L', cellRef: 'L10', cellRole: 'formula', valueType: 'number', formulaText: '=L8*L9', calculatedValue: '10800', editable: false, sensitive: true, overridden: false },
        { id: 2, rowKey: 'body', columnKey: 'AC', cellRef: 'AC13', cellRole: 'formula', valueType: 'number', formulaText: '=L10+(L8*20)', calculatedValue: '11160', editable: false, sensitive: true, overridden: false },
        { id: 3, rowKey: 'body', columnKey: 'AF', cellRef: 'AF13', cellRole: 'input', valueType: 'money', rawValue: '227.57', calculatedValue: '227.57', editable: true, sensitive: true, overridden: false },
        { id: 4, rowKey: 'body', columnKey: 'AH', cellRef: 'AH13', cellRole: 'formula', valueType: 'money', formulaText: '=AC13*AF13', calculatedValue: '2539681.2', editable: false, sensitive: true, overridden: false },
        { id: 5, rowKey: 'summary', columnKey: 'AJ', cellRef: 'AJ43', cellRole: 'formula', valueType: 'money', formulaText: '=SUM(AH13:AI42)', calculatedValue: '3080413', editable: false, sensitive: true, overridden: false }
      ]
    }
  ]
};

const costGridTemplateDetailApi = {
  template: costGridTemplatesApi[0],
  mappings: [],
  sheets: [
    {
      id: 1,
      sheetName: '10800',
      sheetRole: 'cost_quantity',
      rows: [
        { id: 2, rowKey: 'body', rowNo: 13, label: '本体' },
        { id: 3, rowKey: 'summary', rowNo: 43, label: '合計' }
      ],
      columns: [
        { id: 1, columnKey: 'B', columnRef: 'B', label: '部件', valueType: 'text' },
        { id: 2, columnKey: 'D', columnRef: 'D', label: '材料', valueType: 'text' },
        { id: 3, columnKey: 'G', columnRef: 'G', label: '尺寸', valueType: 'text' },
        { id: 4, columnKey: 'J', columnRef: 'J', label: '印刷色', valueType: 'text' },
        { id: 5, columnKey: 'Q', columnRef: 'Q', label: '加工', valueType: 'text' },
        { id: 6, columnKey: 'R', columnRef: 'R', label: '加工方', valueType: 'text' },
        { id: 7, columnKey: 'Y', columnRef: 'Y', label: '部件交期', valueType: 'text' },
        { id: 8, columnKey: 'AC', columnRef: 'AC', label: '订购数量', valueType: 'number' },
        { id: 9, columnKey: 'AF', columnRef: 'AF', label: '単価', valueType: 'money' },
        { id: 10, columnKey: 'AH', columnRef: 'AH', label: '金額', valueType: 'money' },
        { id: 11, columnKey: 'AJ', columnRef: 'AJ', label: '備考', valueType: 'text' },
        { id: 12, columnKey: 'AR', columnRef: 'AR', label: 'チェック', valueType: 'text' }
      ],
      cells: [
        { id: 1, rowKey: 'body', columnKey: 'B', cellRef: 'B13', cellRole: 'input', valueType: 'text', defaultValue: '本体', editable: true, sensitive: true },
        { id: 2, rowKey: 'body', columnKey: 'D', cellRef: 'D13', cellRole: 'input', valueType: 'text', defaultValue: '透明アクリル3mm', editable: true, sensitive: true },
        { id: 3, rowKey: 'body', columnKey: 'G', cellRef: 'G13', cellRole: 'input', valueType: 'text', defaultValue: 'W50×H70mm', editable: true, sensitive: true },
        { id: 4, rowKey: 'body', columnKey: 'J', cellRef: 'J13', cellRole: 'input', valueType: 'text', defaultValue: '4C+白', editable: true, sensitive: true },
        { id: 5, rowKey: 'body', columnKey: 'Q', cellRef: 'Q13', cellRole: 'input', valueType: 'text', defaultValue: 'UV印刷 / レーザーカット', editable: true, sensitive: true },
        { id: 6, rowKey: 'body', columnKey: 'R', cellRef: 'R13', cellRole: 'input', valueType: 'text', defaultValue: '印西', editable: true, sensitive: true },
        { id: 7, rowKey: 'body', columnKey: 'Y', cellRef: 'Y13', cellRole: 'input', valueType: 'text', editable: true, sensitive: true },
        { id: 8, rowKey: 'body', columnKey: 'AC', cellRef: 'AC13', cellRole: 'input', valueType: 'number', editable: true, sensitive: true },
        { id: 9, rowKey: 'body', columnKey: 'AF', cellRef: 'AF13', cellRole: 'input', valueType: 'money', defaultValue: '228.48', editable: true, sensitive: true },
        { id: 10, rowKey: 'body', columnKey: 'AH', cellRef: 'AH13', cellRole: 'formula', valueType: 'money', formulaText: '订购数量*単価', editable: true, sensitive: true },
        { id: 11, rowKey: 'body', columnKey: 'AJ', cellRef: 'AJ13', cellRole: 'input', valueType: 'text', editable: true, sensitive: true },
        { id: 12, rowKey: 'body', columnKey: 'AR', cellRef: 'AR13', cellRole: 'input', valueType: 'text', editable: true, sensitive: true },
        { id: 13, rowKey: 'summary', columnKey: 'B', cellRef: 'B43', cellRole: 'input', valueType: 'text', defaultValue: '合計', editable: true, sensitive: true },
        { id: 14, rowKey: 'summary', columnKey: 'AH', cellRef: 'AH43', cellRole: 'formula', valueType: 'money', formulaText: 'SUM(金額)', editable: true, sensitive: true }
      ]
    }
  ]
};

let lastCostGridTemplateUpdateInput:
  | {
      sheets?: Array<{
        rows?: unknown[];
        columns?: unknown[];
        cells?: Array<{ cellRef?: string; formulaText?: string }>;
      }>;
    }
  | undefined;

const partMaterialOptionsApi = [
  {
    optionId: 1,
    optionCode: 'PMO-BODY-ACRYLIC',
    partId: 1,
    partName: '本体',
    materialId: 1,
    materialName: '透明アクリル3mm',
    materialCategory: 'アクリル',
    defaultSizeOptionId: 1,
    defaultSizeText: 'W50×H70mm',
    defaultPrintSpecId: 1,
    defaultPrintSpecText: '4C+白',
    defaultProcessorName: '印西',
    defaultUnit: '枚',
    requiresSize: true,
    requiresPrint: true,
    requiresProcess: true,
    defaultOrderQtyFormula: '=L10+(L8*20)',
    defaultUnitPrice: 228.48,
    status: 'ACTIVE',
    sizeOptions: [{ sizeOptionId: 1, sizeCode: 'SIZE-50-70', sizeText: 'W50×H70mm', status: 'ACTIVE' }],
    printOptions: [{ printSpecId: 1, printSpecCode: 'PRINT-4C-W', printSpecText: '4C+白', status: 'ACTIVE' }],
    processOptions: [
      { processId: 1, processCode: 'PROC-UV', processName: 'UV印刷', status: 'ACTIVE' },
      { processId: 2, processCode: 'PROC-CUT', processName: 'レーザーカット', status: 'ACTIVE' }
    ],
    processorOptions: [
      {
        optionProcessorId: 1,
        processorId: 1,
        processorName: '印西',
        supplierPriceId: 1,
        unit: '枚',
        currency: 'JPY',
        unitPrice: 228.48,
        isDefault: true,
        status: 'ACTIVE',
        priceOptions: [
          {
            supplierPriceId: 1,
            sizeOptionId: 1,
            sizeText: 'W50×H70mm',
            printSpecId: 1,
            printSpecText: '4C+白',
            unit: '枚',
            currency: 'JPY',
            unitPrice: 228.48
          }
        ]
      }
    ]
  }
];

const partsApi = [
  { partId: 1, partCode: 'PART-BODY', partName: '本体', sortOrder: 10, status: 'ACTIVE' },
  { partId: 2, partCode: 'PART-INSPECTION', partName: '検品代', sortOrder: 20, status: 'ACTIVE' }
];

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
  bizType: 'quote_draft',
  bizId: '900',
  caseId: 568,
  fileType: 'quote_pdf',
  fileName: 'quote-draft-900.pdf',
  fileSize: 2048,
  mimeType: 'application/pdf',
  storageProvider: 'generated',
  uploadedAt: '2025-06-20T13:00:00'
};

const quoteExcelFileApi = {
  ...quotePdfFileApi,
  id: 12,
  fileType: 'quote_excel',
  fileName: 'quote-draft-900.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

const quoteDraftApi = {
  id: 900,
  caseId: 568,
  quoteVersionId: 1,
  quoteDocumentId: 568,
  quoteNo: '568',
  status: 'DRAFT',
  quoteDate: '2026-04-28',
  validUntilText: '3个月',
  deliveryDateText: '另行协商',
  deliveryPlaceText: '客户指定地点',
  paymentTermsText: '另行协商',
  taxNoteText: '以上金额未含税',
  displayProductName: 'A4クリアファイル',
  bodySpecText: '尺寸：A4\n材质：PP',
  backingSpecText: '',
  assemblyMethodText: '',
  remarks: '以上金额未含税。',
  sourceGridWorkbookId: 77,
  sourceGridSheetName: '10800',
  sourceGridTemplateVersionId: 1,
  recipient: { name: '宮地', email: 'miyaji@example.com', department: '制造部' },
  lines: [
    {
      id: 901,
      sourceSheetId: 101,
      enabled: true,
      spec: '18款 / 5,400',
      quantity: 5400,
      unitPrice: 388,
      amount: 2095200,
      sourceGridWorkbookId: 77,
      sourceGridSheetName: '5400',
      sourceQuantityCellRef: 'L10',
      sourceUnitPriceCellRef: 'L1',
      sourceAmountCellRef: 'Y1'
    },
    {
      id: 902,
      sourceSheetId: 102,
      enabled: true,
      spec: '18款 / 10,800',
      quantity: 10800,
      unitPrice: 366,
      amount: 3952800,
      sourceGridWorkbookId: 77,
      sourceGridSheetName: '10800',
      sourceQuantityCellRef: 'L10',
      sourceUnitPriceCellRef: 'L1',
      sourceAmountCellRef: 'Y1'
    },
    {
      id: 903,
      sourceSheetId: 103,
      enabled: true,
      spec: '18款 / 16,200',
      quantity: 16200,
      unitPrice: 348,
      amount: 5637600,
      sourceGridWorkbookId: 77,
      sourceGridSheetName: '16200',
      sourceQuantityCellRef: 'L10',
      sourceUnitPriceCellRef: 'L1',
      sourceAmountCellRef: 'Y1'
    }
  ],
  sendHistory: []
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
  lastCostGridTemplateUpdateInput = undefined;
  let customerOrderReceived = false;
  let finalConfirmed = false;
  let productionStatus = '生産連絡済み';
  let purchaseReceived = false;
  let purchaseImported = false;
  let salesImported = false;
  let fileLinked = true;
  let caseCompleted = false;
  let salesExportHistories: typeof salesExportHistoryApi[] = [];
  let quoteDraftData = { ...quoteDraftApi, lines: quoteDraftApi.lines.map((line) => ({ ...line })), sendHistory: [] as typeof quoteDraftApi.sendHistory };
  let costGridTemplateData = costGridTemplatesApi.map((template) => ({ ...template }));
  let quotePdfFiles: Array<typeof quotePdfFileApi | typeof quoteExcelFileApi> = [];
  let quoteSendHistories: Array<{ id: number; sentAt: string; recipientName?: string; recipientEmail?: string; attachmentType: string; sentBy?: string; sendMethod?: string }> = [];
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
      const parsedUrl = new URL(url, 'http://localhost');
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
      if (url.endsWith('/api/platform/v1/masters/part-material-options')) {
        return jsonResponse(partMaterialOptionsApi);
      }
      if (url.endsWith('/api/platform/v1/masters/parts')) {
        return jsonResponse(partsApi);
      }
      if (url.includes('/api/core/v1/cases/by-no/')) {
        return jsonResponse(caseSummary);
      }
      if (parsedUrl.pathname === '/api/core/v1/cases') {
        return jsonResponse(caseSummaries);
      }
      if (url.endsWith('/api/core/v1/dashboard')) {
        return jsonResponse(dashboardApi);
      }
      if (url.endsWith('/api/quote/v1/cases/568/estimate-detail')) {
        return jsonResponse(estimateDetail);
      }
      if (url.endsWith('/api/quote/v1/cost-grid-templates')) {
        return jsonResponse(costGridTemplateData);
      }
      if (url.match(/\/api\/quote\/v1\/cost-grid-templates\/\d+\/publish$/)) {
        const templateId = Number(url.match(/cost-grid-templates\/(\d+)\/publish$/)?.[1] ?? 0);
        const template = costGridTemplateData.find((item) => item.templateVersionId === templateId);
        if (template) {
          template.status = 'PUBLISHED';
          template.visibility = 'PUBLIC';
          return jsonResponse(template);
        }
        return jsonResponse({ message: 'not found' }, 404);
      }
      if (url.match(/\/api\/quote\/v1\/cost-grid-templates\/\d+$/) && init?.method === 'PATCH') {
        const templateId = Number(url.match(/cost-grid-templates\/(\d+)$/)?.[1] ?? 0);
        const input = JSON.parse(String(init.body ?? '{}'));
        lastCostGridTemplateUpdateInput = input;
        const source = costGridTemplateData.find((item) => item.templateVersionId === templateId) ?? costGridTemplateData[0];
        const saved =
          source.status === 'PUBLISHED'
            ? {
                ...source,
                templateVersionId: Math.max(...costGridTemplateData.map((item) => item.templateVersionId)) + 1,
                templateName: input.templateName ?? source.templateName,
                productType: input.productType ?? source.productType,
                versionNo: input.versionNo ?? 'draft',
                status: 'DRAFT',
                visibility: 'PRIVATE',
                parentTemplateVersionId: source.templateVersionId,
                ownerUserId: currentSessionUser().userId
              }
            : {
                ...source,
                templateName: input.templateName ?? source.templateName,
                productType: input.productType ?? source.productType,
                versionNo: input.versionNo ?? source.versionNo,
                visibility: input.visibility ?? source.visibility
              };
        if (source.status === 'PUBLISHED') {
          costGridTemplateData = [saved, ...costGridTemplateData];
        } else {
          costGridTemplateData = costGridTemplateData.map((item) => (item.templateVersionId === saved.templateVersionId ? saved : item));
        }
        const detail = JSON.parse(JSON.stringify(costGridTemplateDetailApi));
        detail.template = saved;
        for (const sheet of detail.sheets) {
          const inputSheet = input.sheets?.find((item: { id: number }) => item.id === sheet.id);
          if (!inputSheet) continue;
          sheet.sheetName = inputSheet.sheetName ?? sheet.sheetName;
          sheet.sheetRole = inputSheet.sheetRole ?? sheet.sheetRole;
          for (const cell of sheet.cells) {
            const inputCell = inputSheet.cells?.find((item: { id: number }) => item.id === cell.id);
            if (inputCell) Object.assign(cell, inputCell);
          }
        }
        detail.mappings = input.mappings ?? detail.mappings;
        return jsonResponse(detail);
      }
      if (url.match(/\/api\/quote\/v1\/cost-grid-templates\/\d+$/)) {
        const templateId = Number(url.match(/cost-grid-templates\/(\d+)$/)?.[1] ?? 0);
        const template = costGridTemplateData.find((item) => item.templateVersionId === templateId) ?? costGridTemplateData[0];
        return jsonResponse({ ...costGridTemplateDetailApi, template });
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-versions')) {
        if (init?.method === 'POST') {
          return jsonResponse({ ...quoteVersionsApi[0], quoteVersionId: 2, versionNo: 'V2.0' }, 201);
        }
        return jsonResponse(quoteVersionsApi);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-versions/1/lock')) {
        return jsonResponse({ ...quoteVersionsApi[0], status: '現行' });
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-versions/1/grid-workbook')) {
        if (init?.method === 'POST') {
          return jsonResponse(gridWorkbookApi, 201);
        }
        return jsonResponse(gridWorkbookApi);
      }
      if (url.endsWith('/api/quote/v1/grid-workbooks/77')) {
        return jsonResponse(gridWorkbookApi);
      }
      if (url.endsWith('/api/quote/v1/grid-workbooks/77/cells')) {
        return jsonResponse(gridWorkbookApi);
      }
      if (url.endsWith('/api/quote/v1/grid-workbooks/77/save-as-template')) {
        return jsonResponse({ ...costGridTemplatesApi[0], templateVersionId: 2, status: 'DRAFT', visibility: 'PRIVATE' }, 201);
      }
      if (url.endsWith('/api/quote/v1/grid-workbooks/77/quote-document')) {
        quoteDraftData = {
          ...quoteDraftData,
          status: 'GENERATED',
          quoteDocumentId: 901,
          quoteNo: '901',
          sourceGridWorkbookId: 77,
          sourceGridSheetName: '10800',
          sourceGridTemplateVersionId: 1
        };
        return jsonResponse({ quoteDocumentId: 901, caseId: 568, quoteVersionId: 1, quantity: 10800, unitPrice: 366, totalAmount: 3952800, status: 'PENDING_CUSTOMER_CONFIRMATION', confirmationToken: 'grid-token', sourceGridWorkbookId: 77, sourceGridSheetName: '10800', sourceGridTemplateVersionId: 1 }, 201);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-draft/generate')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        quoteDraftData = { ...quoteDraftData, ...body, status: 'GENERATED', quoteDocumentId: 568, quoteNo: '568', id: 900, sendHistory: quoteSendHistories };
        return jsonResponse(quoteDraftData);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-draft') && init?.method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        quoteDraftData = { ...quoteDraftData, ...body, id: 900, sendHistory: quoteSendHistories };
        return jsonResponse(quoteDraftData);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-draft')) {
        return jsonResponse({ ...quoteDraftData, sendHistory: quoteSendHistories });
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-versions/1/quote-draft')) {
        return jsonResponse({ ...quoteDraftData, quoteVersionId: 1, sendHistory: quoteSendHistories });
      }
      if (url.endsWith('/api/quote/v1/cost-templates')) {
        return jsonResponse(costTemplatesApi);
      }
      if (url.endsWith('/api/quote/v1/cases/568/cost-workbook')) {
        return jsonResponse(costWorkbookApi);
      }
      if (url.endsWith('/api/quote/v1/cost-workbooks/1/recalculate')) {
        return jsonResponse({
          ...costWorkbookApi,
          sheets: costWorkbookApi.sheets.map((sheet) => ({ ...sheet, status: '計算完了' }))
        });
      }
      if (url.endsWith('/api/quote/v1/quote-feedback')) {
        return jsonResponse(estimateDetail);
      }
      if (url.endsWith('/api/quote/v1/quote-documents/568/pdf')) {
        quotePdfFiles = [{ ...quotePdfFileApi, id: quotePdfFiles.length + 11 }, ...quotePdfFiles];
        return jsonResponse(quotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/quote/v1/quote-drafts/900/pdf')) {
        quotePdfFiles = [{ ...quotePdfFileApi, id: quotePdfFiles.length + 11 }, ...quotePdfFiles];
        return jsonResponse(quotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/quote/v1/quote-drafts/900/excel')) {
        quotePdfFiles = [{ ...quoteExcelFileApi, id: quotePdfFiles.length + 21 }, ...quotePdfFiles];
        return jsonResponse(quotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/quote/v1/quote-drafts/900/send')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { recipientName?: string; recipientEmail?: string; attachmentType?: string };
        quoteSendHistories = [
          {
            id: quoteSendHistories.length + 1,
            sentAt: '2026-04-28T10:30:00',
            recipientName: body.recipientName,
            recipientEmail: body.recipientEmail,
            attachmentType: body.attachmentType ?? 'PDF',
            sentBy: adminUser.displayName,
            sendMethod: 'EMAIL'
          },
          ...quoteSendHistories
        ];
        return jsonResponse(quoteSendHistories[0], 201);
      }
      if (url.endsWith('/api/quote/v1/quote-drafts/900/send-history')) {
        return jsonResponse(quoteSendHistories);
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
      if (url.endsWith('/api/production/v1/proofs')) {
        return jsonResponse([
          {
            proofRequestId: 128,
            proofNo: 'PR-2025-00128',
            caseNo: 'QF-2025-00568',
            customerName: caseSummary.customerName,
            productName: caseSummary.productName,
            plannedDeliveryDate: '2025/06/08',
            status: '制版依頼済み'
          }
        ]);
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
        if (window.localStorage.getItem('mock-files-html') === '1') {
          return new Response('<!doctype html><html></html>', {
            status: 200,
            headers: { 'content-type': 'text/html' }
          });
        }
        const parsed = new URL(url, 'http://localhost');
        if (parsed.searchParams.get('bizType') === 'quote_draft') {
          return jsonResponse(quotePdfFiles);
        }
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
  it('renders the SalesOne dashboard shell', () => {
    render(<App />);
    expect(screen.getAllByText('SalesOne').length).toBeGreaterThan(0);
    expect(screen.getAllByText('販売管理システム').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ダッシュボード').length).toBeGreaterThan(0);
    expect(screen.getByText('進行中案件フロー')).toBeTruthy();
  });

  it('collapses the sidebar menu to icon-only mode', () => {
    const { container } = render(<App />);
    expect(screen.getByPlaceholderText('メニュー検索')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'メニューを折りたたむ' }));
    expect(container.querySelector('.app-sider-collapsed')).toBeTruthy();
    expect(screen.queryByPlaceholderText('メニュー検索')).toBeNull();
    expect(container.querySelector('.brand-copy')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'メニューを展開' }));
    expect(container.querySelector('.app-sider-collapsed')).toBeNull();
    expect(container.querySelector('.brand-copy')).toBeTruthy();
    expect(screen.getByPlaceholderText('メニュー検索')).toBeTruthy();
  });

  it('navigates from dashboard KPI to filtered estimate list', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText('進行中案件')).toBeTruthy());
    fireEvent.click(screen.getByText('進行中案件'));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates'));
    expect(window.location.search).toContain('statusGroup=inProgress');
    expect(screen.getAllByText('QF-2025-00568').length).toBeGreaterThan(0);
    expect(screen.getAllByText('QF-2025-00567').length).toBeGreaterThan(0);
  });

  it.each([
    ['/estimates', '見積案件一覧'],
    ['/estimates/new', '案件作成'],
    ['/estimates/QF-2025-00568/calculation', '数量別原価計算・概算見積ワークベンチ'],
    ['/estimates/QF-2025-00568/quote-preview', '概算报价书生成'],
    ['/estimates/QF-2025-00568/quote-document', '给客户的报价书'],
    ['/proofs', '校正依頼一覧'],
    ['/proofs/PR-2025-00128', '校正依頼書'],
    ['/proofs/PR-2025-00128/receiving', '校正品受入・仕分け'],
    ['/final-estimates/QF-2025-00568', '最終見積・受注'],
    ['/production/QF-2025-00568/instruction', '下版・生産連絡'],
    ['/purchases/QF-2025-00568/receiving', '仕入れ・入荷'],
    ['/sales/QF-2025-00568/customer-order', '顧客注文書 / 顧客発注書受領'],
    ['/sales/QF-2025-00568/import', '売上データ取込'],
    ['/masters/customers', '顧客マスタ'],
    ['/masters/product-types', '商品タイプ'],
    ['/masters/factories', '工場・仕入先マスタ'],
    ['/settings/users', 'ユーザー・権限設定']
  ])('renders route %s', (path, title) => {
    window.history.pushState({}, '', path);
    render(<App />);
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  });

  it('moves from customer quote feedback to proof list when sample is confirmed', () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document');
    render(<App />);
    return waitFor(() => expect(screen.getByText('客户反馈登记')).toBeTruthy())
      .then(() => {
        fireEvent.click(screen.getByText('登记反馈并推进'));
        return waitFor(() => expect(screen.getAllByText('校正依頼一覧').length).toBeGreaterThan(0));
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

  it('renders quote generation settings as an editable estimate sheet', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByText('御見積書草稿')).toBeTruthy());
    expect(screen.getByDisplayValue('株式会社山田商事')).toBeTruthy();
    expect(screen.getByDisplayValue('A4クリアファイル')).toBeTruthy();
    expect(screen.getByDisplayValue('宮地')).toBeTruthy();
    expect(screen.getAllByDisplayValue('10800').length).toBeGreaterThan(0);
    expect(screen.getByText('原価計算版 v1.0')).toBeTruthy();
    expect(screen.getAllByText('10800').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /明細行を追加/ })).toBeTruthy();
    expect(screen.queryByText('报价条件')).toBeNull();
  });

  it('keeps customer sending and feedback actions out of the calculation page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('数量：10,800').length).toBeGreaterThan(0));
    expect(screen.queryByText('顧客提出用プレビュー')).toBeNull();
    expect(screen.queryByText('顧客フィードバック')).toBeNull();
    expect(screen.queryByText('フィードバックを登録')).toBeNull();
  });

  it('opens quote generation settings from the calculation page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect((screen.getByRole('button', { name: /概算見積書生成設定へ/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /概算見積書生成設定へ/ }));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates/QF-2025-00568/quote-preview'));
    expect(window.location.search).toContain('quoteVersionId=1');
  });

  it('renders the customer quote document on its own page with all quantity results', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
    expect(screen.getAllByText('18款 / 5,400').length).toBeGreaterThan(0);
    expect(screen.getAllByText('18款 / 10,800').length).toBeGreaterThan(0);
    expect(screen.getAllByText('18款 / 16,200').length).toBeGreaterThan(0);
    expect(screen.queryByText(/利益率|材料費|加工費/)).toBeNull();
    expect(screen.queryByText('案件编号')).toBeNull();
    expect(screen.queryByText('見積ラウンド')).toBeNull();
    expect(screen.queryByText('quoteVersionId')).toBeNull();
    expect(screen.queryByRole('button', { name: /明細行を追加/ })).toBeNull();
    expect(screen.getByRole('button', { name: /見積書を修正/ })).toBeTruthy();
  });

  it('keeps the customer quote document visible when file metadata returns HTML', async () => {
    window.localStorage.setItem('mock-files-html', '1');
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
    expect(screen.getAllByText('18款 / 10,800').length).toBeGreaterThan(0);
    expect(screen.queryByText('报价书数据无法取得')).toBeNull();
  });

  it('falls back to the current quote version when the quote document URL has a stale version id', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document?quoteVersionId=999999');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
    expect(screen.getAllByText('18款 / 10,800').length).toBeGreaterThan(0);
    expect(screen.queryByText('报价书数据无法取得')).toBeNull();
  });

  it('generates a quote document from settings and opens the customer quote page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /生成报价书/ })).toBeTruthy());
    expect(screen.queryByText(/利益率|材料費|加工費/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /生成报价书/ }));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates/QF-2025-00568/quote-document'));
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
  });

  it('keeps download and send actions out of the quote generation settings page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /生成报价书/ })).toBeTruthy());
    expect(screen.queryByText('下载 / 发送操作')).toBeNull();
    expect(screen.queryByText('发送给客户')).toBeNull();
    expect(screen.queryByText('新页面打开报价书')).toBeNull();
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

  it('marks final order as received after purchase order upload event', async () => {
    window.history.pushState({}, '', '/final-estimates/QF-2025-00568');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('QF-2025-00568').length).toBeGreaterThan(0));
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
    await waitFor(() => expect(screen.getAllByText('数量別原価計算・概算見積ワークベンチ').length).toBeGreaterThan(0));
    expect(screen.getAllByText(/権限がありません/).length).toBeGreaterThan(0);
    expect(screen.queryByText('利益率')).toBeNull();
    expect(screen.queryByText('利益額')).toBeNull();
  });

  it('shows internal cost and profit information to sales managers', async () => {
    saveTestSession(testUser('SALES_MANAGER'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('数量別原価計算・概算見積ワークベンチ').length).toBeGreaterThan(0));
    expect(screen.getAllByText('数量別原価計算').length).toBeGreaterThan(0);
    expect(screen.getAllByText('計算済み').length).toBeGreaterThan(0);
    expect(screen.queryByText('列')).toBeNull();
    expect(screen.queryByText('明細行')).toBeNull();
    expect(screen.queryByText('計算セル')).toBeNull();
  });

  it('shows quantity calculations from the applied grid workbook', async () => {
    saveTestSession(testUser('SALES_MANAGER'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('数量別原価計算').length).toBeGreaterThan(0));
    expect(screen.getAllByText('数量：10,800').length).toBeGreaterThan(0);
    expect(screen.getAllByText('計算済み').length).toBeGreaterThan(0);
    expect(screen.queryByText('TCP API request failed: 403')).toBeNull();
  });

  it('shows the applied template summary on the estimate calculation page', async () => {
    saveTestSession(testUser('SALES_MANAGER'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('原価計算').length).toBeGreaterThan(0));
    expect(screen.queryByText('原価計算版')).toBeNull();
    expect(screen.queryByText('顧客修正版を作成')).toBeNull();
    expect(screen.getAllByText('計算表').length).toBeGreaterThan(0);
    expect(screen.getAllByText('作成済み').length).toBeGreaterThan(0);
    expect(screen.getAllByText('使用テンプレート').length).toBeGreaterThan(0);
    expect(screen.getAllByText('計算ルール').length).toBeGreaterThan(0);
    expect(screen.getAllByText('原価計算ルール').length).toBeGreaterThan(0);
    expect(screen.queryByText('Excel行列を表示')).toBeNull();
    expect(screen.queryByText(/^R\d+$/)).toBeNull();
    expect(screen.queryByText('数量インスタンス')).toBeNull();
    expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0);
    expect(screen.getAllByText('生成済み').length).toBeGreaterThan(0);
    expect(screen.queryByText('御見積書出力')).toBeNull();
  });

  it('opens cost grid templates for editing and saves published templates as drafts', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/masters/cost-grid-templates');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('原価計算テンプレート').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByRole('button', { name: /編集/ })[0]);
    await waitFor(() => expect(window.location.pathname).toBe('/masters/cost-grid-templates/1'));
    await waitFor(() => expect(screen.getByText('原価計算テンプレート詳細')).toBeTruthy());
    await waitFor(() => expect(screen.getByText('テンプレート外')).toBeTruthy());
    expect(screen.queryByText('対象項目')).toBeNull();
    expect(screen.queryByRole('columnheader', { name: '項目' })).toBeNull();
    expect(screen.queryByText('输出映射')).toBeNull();
    fireEvent.change(screen.getByLabelText('テンプレート名'), { target: { value: '編集済みテンプレート' } });
    fireEvent.click(screen.getByText(/10800 \(cost_quantity\)/));
    await waitFor(() => expect(screen.getByText('テンプレート外')).toBeTruthy());
    expect(screen.queryByText('利益率 = (売上 - 原価) ÷ 売上')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /草稿として保存/ }));
    await waitFor(() => expect(lastCostGridTemplateUpdateInput?.sheets?.[0]?.rows?.length ?? 0).toBeGreaterThan(0));
    const savedSheet = lastCostGridTemplateUpdateInput?.sheets?.[0];
    expect(savedSheet?.columns?.length ?? 0).toBeGreaterThan(0);
    expect(savedSheet?.cells?.length ?? 0).toBeGreaterThan(0);
    const savedAmountFormula = savedSheet?.cells?.find((cell) => cell.cellRef === 'AH13')?.formulaText;
    expect(savedAmountFormula).toBeTruthy();
    expect(savedAmountFormula?.startsWith('=')).toBe(false);
    await waitFor(() => expect(window.location.pathname).toBe('/masters/cost-grid-templates/3'));
    await waitFor(() => expect(screen.getByDisplayValue('編集済みテンプレート')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /一覧へ戻る/ }));
    await waitFor(() => expect(window.location.pathname).toBe('/masters/cost-grid-templates'));
    fireEvent.click(screen.getByText(/公開待ち/));
    await waitFor(() => expect(screen.getByText('編集済みテンプレート')).toBeTruthy());
    const publishButtons = screen.getAllByRole('button', { name: /公開/ }) as HTMLButtonElement[];
    expect(publishButtons.some((button) => !button.disabled)).toBe(true);
  });

  it('keeps cost grid template publishing disabled for sales users', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/masters/cost-grid-templates');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('原価計算テンプレート').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText(/自分の草稿/));
    await waitFor(() => expect(screen.getByText('個人テンプレート草稿')).toBeTruthy());
    const publishButtons = screen.getAllByRole('button', { name: /公開/ }) as HTMLButtonElement[];
    expect(publishButtons.every((button) => button.disabled)).toBe(true);
  });

  it('allows factory users to advance production status but not send factory instructions', async () => {
    saveTestSession(testUser('FACTORY'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /生産開始にする/ })).toBeTruthy());
    expect((screen.getByRole('button', { name: /生産開始にする/ }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /工場へ送信/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('allows admin users to generate sales data, export Excel, and mark Aladdin imported', async () => {
    saveTestSession(testUser('ADMIN'));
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
