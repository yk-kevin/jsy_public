import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { normalizeQuantityCandidates } from './utils/quantityCandidates';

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
  { roleCode: 'ADMIN', roleName: '管理者', description: '第一段階では全機能を利用できます', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'SALES', roleName: '営業', description: '第一段階では管理者権限として扱います', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'SALES_MANAGER', roleName: '営業責任者', description: '第一段階では管理者権限として扱います', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'PREPRESS', roleName: '制版担当', description: '第一段階では管理者権限として扱います', effectiveRoleCode: 'ADMIN' },
  { roleCode: 'FACTORY', roleName: '工場担当', description: '第一段階では管理者権限として扱います', effectiveRoleCode: 'ADMIN' }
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

const platformCustomers = [
  {
    customerId: 1,
    customerCode: 'C-0001',
    customerName: '株式会社山田商事',
    customerShortName: '山田商事',
    status: 'ACTIVE',
    remark: '',
    billing: { paymentTerms: '月末締め翌月末払い', paymentType: '掛け', status: 'ACTIVE' },
    defaultContact: {
      contactId: 1,
      customerId: 1,
      customerName: '株式会社山田商事',
      contactName: '山田 一郎',
      department: '購買部',
      positionName: '課長',
      email: 'yamada@example.com',
      phone: '03-0000-0000',
      isDefaultContact: true,
      status: 'ACTIVE'
    },
    defaultAddress: {
      addressId: 1,
      customerId: 1,
      addressCode: 'D-20411',
      addressName: '山田本社',
      postalCode: '100-0001',
      address: '東京都千代田区1-1-1',
      isDefaultDelivery: true,
      status: 'ACTIVE',
      remark: '',
      files: []
    }
  }
];

const platformProducts = [
  {
    productId: 1,
    productCode: 'ACRYLIC-STAND',
    productCategory: 'アクリル',
    productName: 'アクリルスタンド',
    sizeText: '案件別指定',
    material: '透明アクリル',
    printMethod: 'UV印刷',
    processMethod: 'カット・組立',
    defaultProductionRoute: 'OUTSOURCED_FACTORY',
    itemName1: 'アクリルスタンド',
    itemName2: '',
    defaultPackingType: 'CARTON',
    qtyPerCase: 100,
    status: 'ACTIVE',
    remark: ''
  }
];

const platformProductTypes = [
  { productTypeId: 1, productTypeName: 'アクリル', status: 'ACTIVE' },
  { productTypeId: 2, productTypeName: 'バッジ', status: 'ACTIVE' },
  { productTypeId: 3, productTypeName: 'シール', status: 'ACTIVE' }
];

const platformSpecTemplates = [
  {
    specTemplateId: 1,
    templateCode: 'ACRYLIC_MOVIC',
    templateName: 'アクリル_MOVIC',
    customerId: 1,
    customerName: '株式会社山田商事',
    productId: 1,
    productCode: 'ACRYLIC-STAND',
    productName: 'アクリルスタンド',
    productCategory: 'アクリル',
    costGridTemplateVersionId: 1,
    costGridTemplateName: 'アクリルスタンド原価計算',
    sizeSpec: '案件別サイズ指定',
    material: '透明アクリル',
    printMethod: 'UV印刷',
    packingMethod: 'OPP袋入れ / 台紙同梱',
    suppliedMaterials: '支給資材は原価計算の支給資材明細を確認',
    manufacturingNotes: 'MOVIC向けアクリル商品の標準仕様',
    finalSpecNote: 'アクリル_MOVIC 標準仕様テンプレートから反映',
    labelTitle: 'MOVIC アクリル',
    productionNote: 'MOVIC向け標準生産注意事項を確認',
    deliveryNote: '用途別納品書を作成',
    deliveryAddressText: '',
    deliveryNoteType: 'TEMPORARY',
    customCartonLabelRequired: true,
    packingInstruction: '数量別に梱包数とラベル用途を確認',
    typeDetailText: 'アクリル / MOVIC 標準',
    status: 'ACTIVE',
    sortOrder: 10
  }
];

const platformCustomerContacts = [
  {
    contactId: 1,
    customerId: 1,
    customerName: '株式会社山田商事',
    contactName: '山田 一郎',
    department: '購買部',
    positionName: '課長',
    email: 'yamada@example.com',
    phone: '03-0000-0000',
    isDefaultContact: true,
    status: 'ACTIVE'
  }
];

const customerDeliveryAddresses = [
  {
    addressId: 1,
    customerId: 1,
    addressCode: 'D-20411',
    addressName: '山田本社',
    postalCode: '100-0001',
    address: '東京都千代田区1-1-1',
    isDefaultDelivery: true,
    status: 'ACTIVE',
    remark: '',
    files: []
  }
];

const customerDeliveryRequirements = [
  {
    requirementId: 1,
    customerId: 1,
    requirementType: 'ラベル貼付方法',
    title: '箱右上ラベル貼付',
    description: '顧客指定ラベルを箱右上に貼付',
    status: 'ACTIVE',
    sortOrder: 10,
    materials: []
  }
];

const caseSummary = {
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerName: '株式会社山田商事',
  productName: 'A4チラシ',
  status: 'WAITING_ESTIMATE',
  statusLabel: '概算待ち',
  quoteStatusLabel: '初回見積中',
  quoteRoundNo: 1,
  latestProofNo: 'PR-2025-00128',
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
    statusLabel: '校正品制作中',
    quoteStatusLabel: '再見積中',
    quoteRoundNo: 2
  }
];

const productionCaseSummaries = [
  { ...caseSummary, status: 'WAITING_PLATE_RELEASE', statusLabel: '下版待ち' },
  { ...caseSummary, caseId: 569, caseNo: 'QF-2025-00569', status: 'PRODUCTION_IN_PROGRESS', statusLabel: '生産中' },
  { ...caseSummary, caseId: 570, caseNo: 'QF-2025-00570', status: 'SHIPPED', statusLabel: '出荷済み' },
  { ...caseSummary, caseId: 571, caseNo: 'QF-2025-00571', status: 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', statusLabel: '最終見積待顧客フィードバック登録' },
  { ...caseSummary, caseId: 572, caseNo: 'QF-2025-00572', status: 'POSTED', statusLabel: '計上済み' }
];

const dashboardApi = {
  kpis: [
    { title: '概算原価確認待ち', value: 1, caseStatus: 'WAITING_ESTIMATE' },
    { title: '概算見積顧客確認待ち', value: 1, caseStatus: 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION' },
    { title: '校正依頼準備中', value: 0, caseStatus: 'PROOF_REQUEST_CREATED' },
    { title: '制版処理中', value: 0, caseStatus: 'PLATEMAKING_IN_PROGRESS' },
    { title: '校正品受入・フィードバック登録中', value: 0, caseStatus: 'PROOF_SAMPLE_RECEIVING' }
  ],
  productionKpis: [
    { title: '下版・生産連絡', value: 1, statusGroup: 'productionContact' },
    { title: '生産中', value: 1, statusGroup: 'productionInProgress' },
    { title: '生産完了', value: 1, statusGroup: 'productionCompleted' },
    { title: '最終見積', value: 1, statusGroup: 'finalQuote' },
    { title: '計上済み', value: 1, statusGroup: 'posted' }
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
        { rowKey: 'body', rowNo: 13, label: '本体' },
        { rowKey: 'summary', rowNo: 43, label: '合計' }
      ],
      columns: [
        { columnKey: 'L', columnRef: 'L', label: '数量/単価', valueType: 'number' },
        { columnKey: 'AC', columnRef: 'AC', label: '発注数量', valueType: 'number' },
        { columnKey: 'AF', columnRef: 'AF', label: '単価', valueType: 'money' },
        { columnKey: 'AH', columnRef: 'AH', label: '金額', valueType: 'money' },
        { columnKey: 'AJ', columnRef: 'AJ', label: '合計', valueType: 'money' },
        { columnKey: 'suppliedMaterialFlag', columnRef: 'AS', label: '支給資材', valueType: 'boolean', sourceField: 'suppliedMaterialFlag' }
      ],
      cells: [
        { id: 2, rowKey: 'body', columnKey: 'AC', cellRef: 'AC13', cellRole: 'formula', valueType: 'number', formulaText: '=10800', calculatedValue: '10800', editable: false, sensitive: true, overridden: false },
        { id: 3, rowKey: 'body', columnKey: 'AF', cellRef: 'AF13', cellRole: 'input', valueType: 'money', rawValue: '227.57', calculatedValue: '227.57', editable: true, sensitive: true, overridden: false },
        { id: 4, rowKey: 'body', columnKey: 'AH', cellRef: 'AH13', cellRole: 'formula', valueType: 'money', formulaText: '=AC13*AF13', calculatedValue: '2457756', editable: false, sensitive: true, overridden: false },
        { id: 6, rowKey: 'body', columnKey: 'suppliedMaterialFlag', cellRef: 'AS13', cellRole: 'input', valueType: 'boolean', rawValue: 'true', calculatedValue: 'true', editable: true, sensitive: false, overridden: false },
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
        { id: 1, columnKey: 'B', columnRef: 'B', label: '部材', valueType: 'text' },
        { id: 2, columnKey: 'D', columnRef: 'D', label: '材料', valueType: 'text' },
        { id: 3, columnKey: 'G', columnRef: 'G', label: 'サイズ', valueType: 'text' },
        { id: 4, columnKey: 'J', columnRef: 'J', label: '印刷色', valueType: 'text' },
        { id: 5, columnKey: 'Q', columnRef: 'Q', label: '加工', valueType: 'text' },
        { id: 6, columnKey: 'R', columnRef: 'R', label: '加工先', valueType: 'text' },
        { id: 7, columnKey: 'Y', columnRef: 'Y', label: '部材納期', valueType: 'text' },
        { id: 8, columnKey: 'AC', columnRef: 'AC', label: '発注数量', valueType: 'number' },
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
        { id: 10, rowKey: 'body', columnKey: 'AH', cellRef: 'AH13', cellRole: 'formula', valueType: 'money', formulaText: '発注数量*単価', editable: true, sensitive: true },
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
let lastPurchaseReceivingInput: { confirmedQuantity?: number; confirmedDate?: string; confirmationType?: string } | undefined;
let lastProductionPackageUpdateInput:
  | {
      labelTitle?: string;
      colorPrintInstruction?: string;
      contactRemark?: string;
      packingInstruction?: string;
    }
  | undefined;
let lastReprintInput:
  | {
      salesUserId?: number;
    }
  | undefined;
let lastProofRequestFormInput:
  | {
      templateId?: number;
      fields?: Array<{ fieldKey?: string; valueText?: string; fileId?: number }>;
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
    defaultOrderQtyFormula: '=__QUANTITY__',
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
        unit: '枚',
        currency: 'JPY',
        unitPrice: 228.48,
        isDefault: true,
        status: 'ACTIVE',
        priceOptions: [
          {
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

const partSourceOptionsApi = partMaterialOptionsApi.map((option) => ({
  partId: option.partId,
  partCode: 'PART-BODY',
  partName: option.partName,
  defaultMaterialId: option.materialId,
  defaultMaterialName: option.materialName,
  defaultSizeOptionId: option.defaultSizeOptionId,
  defaultSizeText: option.defaultSizeText,
  defaultPrintSpecId: option.defaultPrintSpecId,
  defaultPrintSpecText: option.defaultPrintSpecText,
  defaultProcessorName: option.defaultProcessorName,
  defaultUnit: option.defaultUnit,
  defaultOrderQtyFormula: option.defaultOrderQtyFormula,
  defaultUnitPrice: option.defaultUnitPrice,
  status: option.status,
  materialOptions: [
    {
      materialId: option.materialId,
      materialCode: 'MAT-ACRYLIC',
      materialName: option.materialName,
      materialCategory: option.materialCategory,
      sortOrder: 10,
      status: 'ACTIVE'
    }
  ],
  sizeOptions: option.sizeOptions,
  printOptions: option.printOptions,
  processOptions: option.processOptions,
  processorOptions: option.processorOptions.map((processor) => ({
    partFactoryCapabilityId: processor.optionProcessorId,
    processorId: processor.processorId,
    processorName: processor.processorName,
    sortOrder: 10,
    status: processor.status
  }))
}));

const partsApi = [
  { partId: 1, partCode: 'PART-BODY', partName: '本体', defaultUnit: '枚', defaultUnitPrice: 228.48, sortOrder: 10, status: 'ACTIVE' },
  { partId: 2, partCode: 'PART-INSPECTION', partName: '検品代', sortOrder: 20, status: 'ACTIVE' }
];

const proofDetail = {
  main: {
    proofRequestId: 128,
    caseId: 568,
    proofNo: 'PR-2025-00128',
    customerName: '株式会社山田商事',
    productName: 'A4チラシ',
    productCategory: 'アクリル',
    status: 'PLATEMAKING_IN_PROGRESS',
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
    proofHandoffId: 128,
    prepressStatus: '制版依頼済み',
    factoryShareStatus: '未共有',
    sharedAt: undefined,
    assigneeName: '',
    prepressMaterialChecked: false
  },
  receiving: {
    proofReceivingId: 128,
    status: '校正品完了',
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
    { proofRequestId: 128, proofNo: 'PR-2025-00128', roundNo: 2, status: 'PLATEMAKING_IN_PROGRESS' }
  ],
  sampleItems: [
    {
      sampleItemId: 1,
      proofRequestId: 128,
      itemName: '柄A',
      plannedQuantity: 3,
      status: 'PLANNED',
      sortOrder: 10,
      colorCandidates: [{ colorCandidateId: 1, sampleItemId: 1, colorName: '標準色', plannedQuantity: 3, finalSelected: true, sortOrder: 10 }],
      files: [],
      feedback: { decision: 'OK' }
    }
  ],
  sampleShipments: [],
  sampleStockMovements: [],
  requestFormRevisions: [
    {
      revisionId: 1,
      editedAt: '2026-05-23T19:14:03',
      editorName: '管理者',
      editorRole: '営業',
      remark: '営業が校正依頼書を保存',
      afterFieldsJson: '{"hidden":"snapshot-secret-01"}'
    },
    {
      revisionId: 2,
      editedAt: '2026-05-23T19:13:37',
      editorName: '管理者',
      editorRole: '営業',
      remark: '営業が校正依頼書を保存',
      afterFieldsJson: '{"hidden":"snapshot-secret-02"}'
    }
  ]
};

const sharedProofDetail = {
  ...proofDetail,
  handoff: {
    ...proofDetail.handoff,
    factoryShareStatus: '工場共有済み',
    sharedAt: '2025/06/02 10:00',
    assigneeName: '田中 健',
    prepressMaterialChecked: true,
    prepressMaterialCheckedAt: '2025-06-02T09:30:00',
    prepressMaterialCheckedByName: '田中 健'
  }
};

const receivingProofDetail = {
  ...proofDetail,
  main: {
    ...proofDetail.main,
    status: 'PROOF_SAMPLE_RECEIVING'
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
  ],
  sampleItems: [
    {
      ...proofDetail.sampleItems[0],
      sampleItemId: 3,
      proofRequestId: 129,
      sourceSampleItemId: 1,
      status: 'PLANNED',
      feedback: undefined
    }
  ]
};

const proofRequestTemplatesApi = [
  {
    templateId: 1,
    templateName: 'アクリル 校正依頼書（印西作業分）',
    visibility: 'PUBLIC',
    status: 'ACTIVE',
    productCategory: 'アクリル',
    defaultForCategory: true,
    updatedAt: '2026-05-21T10:00:00'
  },
  {
    templateId: 3,
    templateName: '汎用 校正依頼書',
    visibility: 'PUBLIC',
    status: 'ACTIVE',
    defaultForCategory: false,
    updatedAt: '2026-05-21T10:00:00'
  }
];

const proofRequestFormApi = {
  templateId: 1,
  templateName: 'アクリル 校正依頼書（印西作業分）',
  productCategory: 'アクリル',
  defaultForCategory: true,
  fields: [
    { fieldKey: 'customerArtworkReceivedAt', fieldLabel: '入稿メール受領日', valueType: 'date', required: true, valueText: '2026-05-21', sortOrder: 10 },
    { fieldKey: 'customerArtworkSourceUrl', fieldLabel: '顧客原稿リンク', valueType: 'input', required: true, valueText: 'https://drive.example.com/proof', sortOrder: 20 },
    { fieldKey: 'customerArtworkFileList', fieldLabel: '受領ファイル一覧', valueType: 'textarea', required: true, valueText: 'official.ai\ncolor.pdf', sortOrder: 30 },
    { fieldKey: 'acrylicPlateType', fieldLabel: 'アクリル板種類', valueType: 'input', required: false, valueText: '透明3mm', sortOrder: 100 }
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
  receivedStatus: '受領済',
  receivedDate: '2025/06/20',
  amountChecked: true,
  quantityChecked: true
};

const purchaseReceivingApi = {
  purchaseReceivingId: 568,
  caseId: 568,
  voucherNo: 'PU-2025-00921',
  status: '出荷済み',
  factoryName: '東京第一工場',
  shippedDate: '2025-06-17',
  receivedDate: '2025-06-18',
  receivedQuantity: 10800,
  inspectionResult: 'OK',
  confirmationType: 'RECEIVING',
  confirmedDate: '2025-06-18',
  confirmedQuantity: 10800,
  confirmationRemark: '初期入荷確認',
  quantityMatched: true,
  amountMatched: true,
  differenceNote: '差異なし',
  purchaseOrderConfirmationStatus: 'CONFIRMED',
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

const productionDeliveryPackageApi = {
  packageId: 568,
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerOrderStatus: '未受領',
  caseType: 'NEW',
  salesUserId: 2,
  salesUserName: '山田 太郎',
  customerName: '株式会社山田商事',
  productName: 'A4チラシ',
  caseStatus: 'PRODUCTION_INSTRUCTION_SENT',
  sourceProofRequestId: 128,
  packageStatus: 'PRODUCTION_INSTRUCTION_SENT',
  labelTitle: 'A4チラシ ラベル',
  productionNote: '',
  deliveryNote: '',
  releaseType: 'NEW',
  contactFilledDate: '2025-06-10',
  manufacturingOwner: '東京第一工場',
  colorPrintInstruction: '既存色味指定',
  contactRemark: '既存備考',
  bundleCount: 10,
  cartonInnerCount: 10,
  deliveryNoteType: 'TEMPORARY',
  customCartonLabelRequired: false,
  packingInstruction: '既存梱包説明',
  specification: {
    specificationId: 1,
    packageId: 568,
    productType: '紙製品',
    patternCount: 1,
    sizeSpec: 'A4',
    material: 'コート紙',
    printMethod: '4C',
    packingMethod: 'OPP'
  },
  skuItems: [
    {
      skuItemId: 1,
      packageId: 568,
      sortOrder: 10,
      skuCode: 'PRD-A4-0001',
      sourceDesignFileId: 24,
      priceLabelCode: 'PT-A4-001',
      patternName: '柄A',
      productName: 'A4チラシ',
      proofSampleAttemptCount: 1,
      proofInternalDistributionQuantity: 4,
      proofCustomerSendQuantity: 16,
      massProductionQuantity: 10800,
      sampleTcpQuantity: 4,
      sampleLicensorQuantity: 16,
      manufacturingTotalQuantity: 10800,
      isAddedAfterProof: false,
      excludedFromProduction: false,
      plateReleaseFiles: [
        {
          id: 61,
          bizType: 'production_delivery_package',
          bizId: '568',
          caseId: 568,
          fileType: 'plate_release_artwork',
          fileName: '柄A-下版後生産資料.pdf',
          fileUrl: '/files/pattern-a.pdf',
          uploadedAt: '2025-06-10T10:00:00'
        }
      ]
    }
  ],
  route: {
    routeId: 1,
    packageId: 568,
    productionRouteType: 'IN_HOUSE_FACTORY',
    factoryId: 1,
    factoryName: '東京第一工場',
    productionResponsibilityType: 'FULL_OUTSOURCE',
    shipmentDestinationType: 'SALES_OFFICE',
    quotationRequired: false,
    invoiceRequired: false,
    importExportFeeRequired: false,
    materialSupplyRequired: false,
    assemblyRequired: false
  },
  addresses: [
    {
      addressId: 1,
      packageId: 568,
      addressType: 'MASS_PRODUCTION',
      recipientCompany: '株式会社山田商事',
      recipientName: '山田 一郎',
      address: '東京都千代田区1-1-1'
    }
  ],
  deliveryPlans: [
    {
      deliveryPlanId: 1,
      packageId: 568,
      deliveryType: 'MASS_PRODUCTION',
      deliveryAddressId: 1,
      desiredDeliveryDate: '2025-06-18',
      plannedShipDate: '2025-06-17',
      plannedArrivalDate: '2025-06-18',
      inspectionOverrideEnabled: false,
      status: 'PLANNED',
      items: [
        {
          deliveryPlanItemId: 1,
          deliveryPlanId: 1,
          skuItemId: 1,
          quantity: 10800,
          labelRequired: true,
          overQuantityConfirmed: false
        }
      ]
    }
  ],
  suppliedMaterials: [
    {
      sourceGridWorkbookId: 77,
      sourceGridSheetName: '10800',
      sourceRowKey: 'body',
      caseId: 568,
      materialName: '台紙',
      materialSpec: 'カード210g/㎡ / 90×140 / 4C/0C',
      quantity: 10800,
      orderTarget: '資料',
      quoteNote: '見積備考',
      sortOrder: 10,
      remark: '量産補足'
    }
  ],
  inspectionPlan: {
    inspectionPlanId: 1,
    packageId: 568,
    inspectionRequired: true,
    inspectionType: '抜取検品',
    inspectionSite: '東京第一工場'
  },
  deliveryDocumentConfirmations: [],
  plateReleasePrintItems: [
    {
      printItemId: 1,
      packageId: 568,
      itemType: 'BOX',
      itemName: 'BOX',
      customerConfirmationStatus: '確認済',
      orderMethod: 'メール',
      orderStatus: '発注済',
      orderedDate: '2025-06-10',
      remark: '外箱确认済',
      sortOrder: 10,
      evidenceFiles: [
        {
          id: 62,
          bizType: 'production_plate_release_print_item',
          bizId: '1',
          caseId: 568,
          fileType: 'order_transmission_evidence',
          fileName: 'BOX-送信控え.pdf',
          fileUrl: '/files/box-evidence.pdf',
          uploadedAt: '2025-06-10T10:05:00'
        }
      ]
    },
    {
      printItemId: 2,
      packageId: 568,
      itemType: 'PRICE_LABEL_STICKER',
      itemName: '価格タグシール',
      customerConfirmationStatus: '未確認',
      orderStatus: '未発注',
      sortOrder: 20,
      evidenceFiles: []
    }
  ]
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

const salesPostingApi = {
  salesPostingId: 568,
  caseId: 568,
  caseNo: 'QF-2025-00568',
  customerName: '株式会社山田商事',
  customerOrderId: 568,
  salesImportId: 568,
  finalEstimateId: 568,
  salesDate: '2026-04-27',
  shipDate: '2025-06-18',
  cashType: '2',
  staffCode: 'S001',
  staffName: '営業 太郎',
  customerCode: 'C-10234',
  customerNameShort: '山田商事',
  deliveryCode: 'D-20411',
  deliveryNameShort: '山田商事 本社',
  warehouseCode: 'WH-TOKYO',
  projectNo: 'QF-2025-00568',
  partnerNo: 'PO-2025-00421',
  transactionTypeCode: '01',
  paymentConfirmationType: 'UNCONFIRMED',
  paymentConfirmedDate: undefined,
  paymentAmount: undefined,
  paymentMethod: undefined,
  paymentReferenceNo: undefined,
  paymentConfirmedAt: undefined,
  paymentRemark: undefined,
  postingStatus: 'DRAFT',
  lines: [
    {
      salesPostingLineId: 1,
      salesPostingId: 568,
      caseId: 568,
      lineNo: 1,
      itemCode: 'PRD-A4-0001',
      lotNo: 'LOT-20250618-00568',
      itemName1: 'A4チラシ',
      itemName2: '4色フルカラー',
      packingType: '1',
      qtyPerCase: 100,
      caseQty: 108,
      salesQty: 10800,
      unitPrice: 11.8,
      amount: 127440,
      detailNote1: '最終見積確認済み',
      detailNote2: '',
      detailMemo: '顧客発注書受領後の売上取込',
      orderNo: 'PO-2025-00421',
      voucherNote: 'QuoteFlow生成',
      voucherMemo: '',
      extField1: '',
      extField2: ''
    }
  ]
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
    { key: 'customer-order', label: '注文書確認済', ok: true, detail: '受領済' },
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
  validUntilText: '3個月',
  deliveryDateText: '別途相談',
  deliveryPlaceText: '顧客指定地点',
  paymentTermsText: '別途相談',
  taxNoteText: '以上金額未含税',
  displayProductName: 'A4クリアファイル',
  bodySpecText: 'サイズ：A4\n材質：PP',
  backingSpecText: '',
  assemblyMethodText: '',
  remarks: '以上金額未含税。',
  sourceGridWorkbookId: 77,
  sourceGridSheetName: '10800',
  sourceGridTemplateVersionId: 1,
  recipient: { name: '宮地', email: 'miyaji@example.com', department: '製造部' },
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
      sourceQuantityCellRef: null,
      sourceUnitPriceCellRef: null,
      sourceAmountCellRef: null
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
      sourceQuantityCellRef: null,
      sourceUnitPriceCellRef: null,
      sourceAmountCellRef: null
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
      sourceQuantityCellRef: null,
      sourceUnitPriceCellRef: null,
      sourceAmountCellRef: null
    }
  ]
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
  { completionCheckId: 1, checkName: '仕入側完了', detail: 'アラジン仕入データ取込済み', status: '完了' },
  { completionCheckId: 2, checkName: '売上側完了', detail: '顧客発注書受領後に売上取込', status: '未完了' }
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
  window.localStorage.removeItem('proof-prepress-ready');
  window.localStorage.removeItem('proof-request-empty-required');
  window.localStorage.removeItem('proof-feedback-saved-reproof');
  lastCostGridTemplateUpdateInput = undefined;
  lastPurchaseReceivingInput = undefined;
  lastProductionPackageUpdateInput = undefined;
  lastReprintInput = undefined;
  lastProofRequestFormInput = undefined;
  let customerOrderReceived = false;
  let finalConfirmed = false;
  let productionStatus = 'PRODUCTION_INSTRUCTION_SENT';
  let purchaseReceived = false;
  let purchaseReceivingData = { ...purchaseReceivingApi };
  let purchaseImported = false;
  let salesImported = false;
  let salesPostingData = { ...salesPostingApi, lines: salesPostingApi.lines.map((line) => ({ ...line })) };
  let customerOrderNo = receivedCustomerOrderApi.orderNo;
  let productionCustomerOrderStatus = productionDeliveryPackageApi.customerOrderStatus;
  let fileLinked = true;
  let caseCompleted = false;
  let salesExportHistories: typeof salesExportHistoryApi[] = [];
  let quoteDraftData = { ...quoteDraftApi, lines: quoteDraftApi.lines.map((line) => ({ ...line })) };
  let costGridTemplateData = costGridTemplatesApi.map((template) => ({ ...template }));
  let quotePdfFiles: Array<typeof quotePdfFileApi | typeof quoteExcelFileApi> = [];
  let finalQuotePdfFiles: typeof finalQuotePdfFileApi[] = [];
  let createdReproof = false;
  let sentPrepress = false;
  let productionLabelTitle = productionDeliveryPackageApi.labelTitle;
  let uploadedCustomerSampleFile: typeof businessFileApi | undefined;
  const deletedSkuItemIds = new Set<number>();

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
  const productionDeliveryPackage = () => {
    const productionPackageMode = window.localStorage.getItem('production-package-mode');
    const displayedProductionStatus = productionPackageMode === 'in-production' ? 'PRODUCTION_IN_PROGRESS' : productionStatus;
    return {
      ...productionDeliveryPackageApi,
      customerOrderStatus: productionCustomerOrderStatus,
      labelTitle: productionLabelTitle,
      skuItems: productionDeliveryPackageApi.skuItems.filter((item) => !deletedSkuItemIds.has(item.skuItemId)),
      colorPrintInstruction:
        productionPackageMode === 'auto-color'
          ? '校正OK柄:\n- 柄A\n  顧客要望/変更点: 青味を調整'
          : productionDeliveryPackageApi.colorPrintInstruction,
      ...(productionPackageMode === 'reprint-all' ? {
        caseType: 'REPRINT',
        sourceCaseId: 567,
        sourceCaseNo: 'QF-2025-00567',
        salesUserId: 2,
        salesUserName: '山田 太郎',
        skuItems: [
          productionDeliveryPackageApi.skuItems[0],
          {
            ...productionDeliveryPackageApi.skuItems[0],
            skuItemId: 2,
            patternName: '柄B',
            productName: '柄B商品',
            excludedFromProduction: false,
            excludedReason: undefined
          }
        ]
      } : {}),
      route: {
        ...productionDeliveryPackageApi.route,
        shipmentDestinationType: productionPackageMode === 'final-customer-route' ? 'FINAL_CUSTOMER' : productionDeliveryPackageApi.route.shipmentDestinationType
      },
      caseStatus: displayedProductionStatus,
      packageStatus: displayedProductionStatus,
      ...(productionPackageMode === 'shipped-readonly' ? {
        caseStatus: 'SHIPPED',
        packageStatus: 'SHIPPED'
      } : {})
    };
  };

  const caseCompletion = () => {
    const checks = [
      { name: '仕入側完了', passed: purchaseImported, status: purchaseImported ? '完了' : '未完了', detail: '仕入データ取込が完了していること' },
      { name: '売上側完了', passed: salesImported, status: salesImported ? '完了' : '未完了', detail: '売上データ取込が完了していること' },
      { name: '注文書確認済', passed: customerOrderReceived, status: customerOrderReceived ? '完了' : '未完了', detail: '注文書受領状況が受領済または不要であること' },
      { name: '最終見積確認済み', passed: finalConfirmed, status: finalConfirmed ? '完了' : '未完了', detail: '最終見積の顧客確認が登録済みであること' },
      { name: '必要ファイル関連付け済み', passed: fileLinked, status: fileLinked ? '完了' : '未完了', detail: '業務ファイルが1件以上関連付け済みであること' }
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
      if (parsedUrl.pathname === '/api/platform/v1/notifications/unread-count') {
        return jsonResponse({ unreadCount: 0 });
      }
      if (parsedUrl.pathname === '/api/platform/v1/notifications') {
        return jsonResponse([]);
      }
      if (url.endsWith('/api/platform/v1/masters/part-source-options')) {
        return jsonResponse(partSourceOptionsApi);
      }
      if (url.endsWith('/api/platform/v1/masters/part-material-options')) {
        return jsonResponse(partMaterialOptionsApi);
      }
      if (url.endsWith('/api/platform/v1/masters/parts')) {
        return jsonResponse(partsApi);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/products') {
        return jsonResponse(platformProducts);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/product-types') {
        return jsonResponse(platformProductTypes);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/spec-templates/match') {
        const customerId = Number(parsedUrl.searchParams.get('customerId'));
        const productId = Number(parsedUrl.searchParams.get('productId'));
        const matched = platformSpecTemplates.find((template) => template.customerId === customerId && template.productId === productId);
        return matched ? jsonResponse(matched) : jsonResponse({ message: 'not found' }, 404);
      }
      if (parsedUrl.pathname.match(/^\/api\/platform\/v1\/masters\/spec-templates\/\d+$/)) {
        const templateId = Number(parsedUrl.pathname.match(/spec-templates\/(\d+)$/)?.[1] ?? 0);
        const template = platformSpecTemplates.find((item) => item.specTemplateId === templateId);
        return template ? jsonResponse(template) : jsonResponse({ message: 'not found' }, 404);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/spec-templates') {
        if (init?.method === 'POST') {
          return jsonResponse({ ...platformSpecTemplates[0], specTemplateId: 2, ...JSON.parse(String(init.body ?? '{}')) }, 201);
        }
        return jsonResponse(platformSpecTemplates);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/dropdown-options') {
        const categoryKey = parsedUrl.searchParams.get('categoryKey');
        if (categoryKey === 'factory.type') {
          return jsonResponse([
            {
              dropdownOptionId: 1,
              categoryKey: 'factory.type',
              optionCode: 'IN_HOUSE_FACTORY',
              optionLabel: '自社工場',
              sortOrder: 10,
              status: 'ACTIVE'
            }
          ]);
        }
        if (categoryKey === 'proof.status') {
          return jsonResponse([
            { dropdownOptionId: 21, categoryKey: 'proof.status', optionCode: 'PROOF_REQUEST_CREATED', optionLabel: '校正依頼準備中', sortOrder: 10, status: 'ACTIVE' },
            { dropdownOptionId: 22, categoryKey: 'proof.status', optionCode: 'PLATEMAKING_IN_PROGRESS', optionLabel: '制版処理中', sortOrder: 20, status: 'ACTIVE' },
            { dropdownOptionId: 23, categoryKey: 'proof.status', optionCode: 'PROOF_SAMPLE_IN_PROGRESS', optionLabel: '工場校正中', sortOrder: 30, status: 'ACTIVE' },
            { dropdownOptionId: 24, categoryKey: 'proof.status', optionCode: 'PROOF_SAMPLE_RECEIVING', optionLabel: 'サンプルフィードバック登録中', sortOrder: 40, status: 'ACTIVE' },
            { dropdownOptionId: 25, categoryKey: 'proof.status', optionCode: 'REPROOF_REQUIRED', optionLabel: '再校正必要', sortOrder: 50, status: 'ACTIVE' },
            { dropdownOptionId: 26, categoryKey: 'proof.status', optionCode: 'PROOF_APPROVED', optionLabel: '校正確認済み', sortOrder: 60, status: 'ACTIVE' }
          ]);
        }
        if (categoryKey === 'proof.round_group') {
          return jsonResponse([
            { dropdownOptionId: 31, categoryKey: 'proof.round_group', optionCode: 'FIRST_PROOF', optionLabel: '初回校正', sortOrder: 10, status: 'ACTIVE' },
            { dropdownOptionId: 32, categoryKey: 'proof.round_group', optionCode: 'REPROOF', optionLabel: '再校正', sortOrder: 20, status: 'ACTIVE' }
          ]);
        }
        if (categoryKey === 'production.purchase.stage') {
          return jsonResponse([
            { dropdownOptionId: 41, categoryKey: 'production.purchase.stage', optionCode: 'productionContact', optionLabel: '下版・生産連絡', sortOrder: 10, status: 'ACTIVE' },
            { dropdownOptionId: 42, categoryKey: 'production.purchase.stage', optionCode: 'productionInProgress', optionLabel: '生産中', sortOrder: 20, status: 'ACTIVE' },
            { dropdownOptionId: 43, categoryKey: 'production.purchase.stage', optionCode: 'productionCompleted', optionLabel: '生産完了', sortOrder: 30, status: 'ACTIVE' },
            { dropdownOptionId: 44, categoryKey: 'production.purchase.stage', optionCode: 'finalQuote', optionLabel: '最終見積', sortOrder: 40, status: 'ACTIVE' },
            { dropdownOptionId: 45, categoryKey: 'production.purchase.stage', optionCode: 'posted', optionLabel: '計上済み', sortOrder: 50, status: 'ACTIVE' }
          ]);
        }
        return jsonResponse([]);
      }
      if (url.endsWith('/api/platform/v1/masters/factories')) {
        return jsonResponse([
          {
            factoryId: 1,
            factoryCode: 'FAC-001',
            factoryName: '東京第一工場',
            factoryType: '自社工場',
            sortOrder: 10,
            faxRequired: false,
            systemNotificationSupported: true,
            overseasImportCostRequired: false,
            status: 'ACTIVE'
          }
        ]);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customers/1/contacts') {
        return jsonResponse(platformCustomerContacts);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customers/1/addresses') {
        if (init?.method === 'POST') {
          return jsonResponse({ ...customerDeliveryAddresses[0], addressId: 2 }, 201);
        }
        return jsonResponse(customerDeliveryAddresses);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customers/1/delivery-requirements') {
        if (init?.method === 'POST') {
          return jsonResponse({ ...customerDeliveryRequirements[0], requirementId: 2 }, 201);
        }
        return jsonResponse(customerDeliveryRequirements);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customer-delivery-requirements/1') {
        if (init?.method === 'DELETE') {
          return new Response(null, { status: 204 });
        }
        return jsonResponse(customerDeliveryRequirements[0]);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customer-contacts') {
        if (init?.method === 'POST') {
          return jsonResponse({ ...platformCustomerContacts[0], contactId: 2 }, 201);
        }
        return jsonResponse(platformCustomerContacts);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customers/1') {
        if (init?.method === 'PATCH') {
          return jsonResponse({ ...platformCustomers[0], ...JSON.parse(String(init.body ?? '{}')) });
        }
        return jsonResponse(platformCustomers[0]);
      }
      if (parsedUrl.pathname === '/api/platform/v1/masters/customers') {
        if (init?.method === 'POST') {
          return jsonResponse({ ...platformCustomers[0], customerId: 2, ...JSON.parse(String(init.body ?? '{}')) }, 201);
        }
        return jsonResponse(platformCustomers);
      }
      if (url.includes('/api/core/v1/cases/by-no/')) {
        return jsonResponse(caseSummary);
      }
      if (parsedUrl.pathname === '/api/core/v1/cases') {
        if (window.localStorage.getItem('case-list-mode') === 'reprint-source') {
          return jsonResponse([{ ...caseSummary, status: 'COMPLETED', statusLabel: '完了', salesUserId: 2, salesUserName: '山田 太郎' }]);
        }
        if (parsedUrl.searchParams.get('statusGroup') === 'plateReleasePending' && window.localStorage.getItem('production-package-mode') === 'shipped-readonly') {
          return jsonResponse([{ ...caseSummary, status: 'SHIPPED', statusLabel: '出荷済み' }]);
        }
        if (parsedUrl.searchParams.get('statusGroup') === 'plateReleasePending') {
          return jsonResponse(productionCaseSummaries);
        }
        if (parsedUrl.searchParams.get('statusGroup') === 'productionCompleted') {
          return jsonResponse([{ ...caseSummary, status: 'SHIPPED', statusLabel: '出荷済み' }]);
        }
        if (parsedUrl.searchParams.get('statusGroup') === 'finalEstimatePending') {
          return jsonResponse([{ ...caseSummary, status: 'WAITING_FINAL_ESTIMATE', statusLabel: '待最終見積' }]);
        }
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
        quoteDraftData = { ...quoteDraftData, ...body, status: 'GENERATED', quoteDocumentId: 568, quoteNo: '568', id: 900 };
        return jsonResponse(quoteDraftData);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-draft') && init?.method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        quoteDraftData = { ...quoteDraftData, ...body, id: 900 };
        return jsonResponse(quoteDraftData);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-draft')) {
        return jsonResponse(quoteDraftData);
      }
      if (url.endsWith('/api/quote/v1/cases/568/quote-versions/1/quote-draft')) {
        return jsonResponse({ ...quoteDraftData, quoteVersionId: 1 });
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
      if (url.endsWith('/api/quote/v1/quote-drafts/900/excel')) {
        quotePdfFiles = [{ ...quoteExcelFileApi, id: quotePdfFiles.length + 21 }, ...quotePdfFiles];
        return jsonResponse(quotePdfFiles[0], 201);
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128')) {
        const readyToSendPrepress = window.localStorage.getItem('proof-prepress-ready') === '1';
        if (window.localStorage.getItem('proof-feedback-saved-reproof') === '1') {
          return jsonResponse({
            ...receivingProofDetail,
            main: { ...receivingProofDetail.main, status: '再校正必要' },
            sampleItems: receivingProofDetail.sampleItems.map((item) => ({
              ...item,
              feedback: { feedbackItemId: 1, sampleItemId: item.sampleItemId, decision: 'NG', reason: '保存済みNG', comment: '保存済み' }
            }))
          });
        }
        const proofForPath = readyToSendPrepress && !sentPrepress
          ? {
              ...proofDetail,
              main: { ...proofDetail.main, status: 'PROOF_REQUEST_CREATED' },
              handoff: { ...proofDetail.handoff, prepressStatus: '未依頼' }
            }
          : proofDetail;
        return jsonResponse(createdReproof ? { ...receivingProofDetail, rounds: reproofDetail.rounds } : window.location.pathname.includes('/receiving') ? receivingProofDetail : proofForPath);
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128/sample-items')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { items?: Array<Record<string, unknown>> };
        const sampleItems = (body.items ?? []).map((item, index) => ({
          ...proofDetail.sampleItems[0],
          ...item,
          sampleItemId: Number(item.sampleItemId ?? index + 100),
          proofRequestId: 128,
          files: item.customerFileId && uploadedCustomerSampleFile ? [uploadedCustomerSampleFile] : []
        }));
        return jsonResponse({
          ...proofDetail,
          main: { ...proofDetail.main, status: 'PROOF_REQUEST_CREATED' },
          sampleItems
        });
      }
      if (url.endsWith('/api/production/v1/proofs/PR-2025-00128/sample-feedback')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { items?: Array<{ sampleItemId: number; decision: string; reason?: string; comment?: string }> };
        const sampleItems = receivingProofDetail.sampleItems.map((item) => {
          const saved = body.items?.find((feedback) => feedback.sampleItemId === item.sampleItemId);
          return saved ? { ...item, feedback: saved } : item;
        });
        const hasNg = sampleItems.some((item) => item.feedback?.decision && item.feedback.decision !== 'OK');
        return jsonResponse({
          ...receivingProofDetail,
          main: { ...receivingProofDetail.main, status: hasNg ? 'REPROOF_REQUIRED' : 'PROOF_APPROVED' },
          sampleItems
        });
      }
      if (parsedUrl.pathname === '/api/production/v1/proof-request-templates') {
        const category = parsedUrl.searchParams.get('productCategory');
        const rows = category
          ? proofRequestTemplatesApi.filter((template) => !template.productCategory || template.productCategory === category)
          : proofRequestTemplatesApi;
        return jsonResponse(rows);
      }
      if (parsedUrl.pathname === '/api/production/v1/proof-request-templates/1') {
        return jsonResponse({ template: proofRequestTemplatesApi[0], fields: proofRequestFormApi.fields });
      }
      if (parsedUrl.pathname === '/api/production/v1/proof-request-templates/3') {
        return jsonResponse({ template: proofRequestTemplatesApi[1], fields: proofRequestFormApi.fields });
      }
      if (parsedUrl.pathname === '/api/production/v1/proofs/PR-2025-00128/request-form') {
        if (init?.method === 'PUT') {
          lastProofRequestFormInput = JSON.parse(String(init?.body ?? '{}'));
          return jsonResponse({
            ...proofRequestFormApi,
            fields: proofRequestFormApi.fields.map((field) => {
              const saved = lastProofRequestFormInput?.fields?.find((inputField) => inputField.fieldKey === field.fieldKey);
              return { ...field, valueText: saved?.valueText ?? null, fileId: saved?.fileId };
            })
          });
        }
        if (window.localStorage.getItem('proof-request-empty-required') === '1') {
          return jsonResponse({
            ...proofRequestFormApi,
            fields: proofRequestFormApi.fields.map((field) =>
              field.required ? { ...field, valueText: null } : field
            )
          });
        }
        return jsonResponse(proofRequestFormApi);
      }
      if (parsedUrl.pathname === '/api/production/v1/proofs/PR-2025-00128-R3/request-form') {
        return jsonResponse({ ...proofRequestFormApi, templateName: 'アクリル 校正依頼書（印西作業分）' });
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
            proofRequestId: 127,
            proofNo: 'PR-2025-00128-R1',
            caseNo: 'QF-2025-00568',
            customerName: caseSummary.customerName,
            productName: caseSummary.productName,
            plannedDeliveryDate: '2025/06/04',
            status: 'PROOF_APPROVED',
            roundNo: 1,
            factoryName: '東京第一工場'
          },
          {
            proofRequestId: 128,
            proofNo: 'PR-2025-00128',
            caseNo: 'QF-2025-00568',
            customerName: caseSummary.customerName,
            productName: caseSummary.productName,
            plannedDeliveryDate: '2025/06/08',
            status: 'PLATEMAKING_IN_PROGRESS',
            roundNo: 2,
            factoryName: '東京第一工場'
          },
          {
            proofRequestId: 129,
            proofNo: 'PR-2025-00128-R3',
            caseNo: 'QF-2025-00568',
            customerName: caseSummary.customerName,
            productName: caseSummary.productName,
            plannedDeliveryDate: '2025/06/12',
            status: 'PROOF_REQUEST_CREATED',
            roundNo: 3,
            factoryName: '東京第一工場'
          }
        ]);
      }
      if (url.endsWith('/api/production/v1/proof-handoffs/128/share-factory')) {
        return jsonResponse(sharedProofDetail);
      }
      if (url.endsWith('/api/production/v1/proof-handoffs/128/send-prepress')) {
        sentPrepress = true;
        return jsonResponse({
          ...proofDetail,
          main: { ...proofDetail.main, status: 'PLATEMAKING_IN_PROGRESS' },
          handoff: { ...proofDetail.handoff, prepressStatus: '制版依頼済み' }
        });
      }
      if (url.endsWith('/api/production/v1/proof-handoffs/128/confirm-materials')) {
        return jsonResponse({
          ...proofDetail,
          handoff: {
            ...proofDetail.handoff,
            prepressMaterialChecked: true,
            prepressMaterialCheckedAt: '2025-06-02T09:30:00',
            prepressMaterialCheckedByName: '田中 健'
          }
        });
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/reprints/from-case/568')) {
        lastReprintInput = JSON.parse(String(init?.body ?? '{}'));
        return jsonResponse({
          ...caseSummary,
          caseId: 900,
          caseNo: 'QF-2025-00568-R1',
          caseType: 'REPRINT',
          sourceCaseId: 568,
          sourceCaseNo: 'QF-2025-00568',
          reprintNo: 1,
          status: 'WAITING_PLATE_RELEASE',
          statusLabel: '下版待ち',
          salesUserId: lastReprintInput?.salesUserId,
          salesUserName: '山田 太郎'
        });
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/by-case/568')) {
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/568/initialize-skus')) {
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/568') && init?.method === 'PUT') {
        const body = JSON.parse(String(init?.body ?? '{}')) as NonNullable<typeof lastProductionPackageUpdateInput>;
        lastProductionPackageUpdateInput = body;
        productionLabelTitle = body.labelTitle ?? productionLabelTitle;
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/568/status') && init?.method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as { status?: string };
        productionStatus = body.status ?? productionStatus;
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/568/delivery-document-confirmations') && init?.method === 'POST') {
        return jsonResponse(productionDeliveryPackage());
      }
      const skuDeleteMatch = parsedUrl.pathname.match(/^\/api\/production\/v1\/production-delivery-packages\/568\/sku-items\/(\d+)$/);
      if (skuDeleteMatch && init?.method === 'DELETE') {
        deletedSkuItemIds.add(Number(skuDeleteMatch[1]));
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/production/v1/production-delivery-packages/568/outputs?target=IN_HOUSE_FACTORY')) {
        return jsonResponse({
          target: 'IN_HOUSE_FACTORY',
          targetLabel: '自社工場向け',
          showManufacturingPrice: true,
          labelTitle: productionLabelTitle,
          caseNo: productionDeliveryPackageApi.caseNo,
          customerName: productionDeliveryPackageApi.customerName,
          productName: productionDeliveryPackageApi.productName,
          factoryName: productionDeliveryPackageApi.route.factoryName,
          items: productionDeliveryPackageApi.skuItems.map((item) => ({
            skuItemId: item.skuItemId,
            skuCode: item.skuCode,
            patternName: item.patternName,
            productName: item.productName,
            priceLabelCode: item.priceLabelCode,
            manufacturingTotalQuantity: item.manufacturingTotalQuantity,
            plateReleaseFiles: item.plateReleaseFiles,
            manufacturingUnitPrice: 12.34,
            manufacturingAmount: 133272
          }))
        });
      }
	      if (url.endsWith('/api/production/v1/production-delivery-packages/568/outputs?target=THIRD_PARTY')) {
	        return jsonResponse({
	          target: 'THIRD_PARTY',
	          targetLabel: '外部委託先向け',
          showManufacturingPrice: false,
          labelTitle: productionLabelTitle,
          caseNo: productionDeliveryPackageApi.caseNo,
          customerName: productionDeliveryPackageApi.customerName,
          productName: productionDeliveryPackageApi.productName,
          factoryName: productionDeliveryPackageApi.route.factoryName,
          items: productionDeliveryPackageApi.skuItems.map((item) => ({
            skuItemId: item.skuItemId,
            skuCode: item.skuCode,
            patternName: item.patternName,
            productName: item.productName,
            priceLabelCode: item.priceLabelCode,
            manufacturingTotalQuantity: item.manufacturingTotalQuantity,
            plateReleaseFiles: item.plateReleaseFiles
          }))
        });
      }
      if (url.match(/\/api\/production\/v1\/production-delivery-packages\/568\/(specification|route|sku-items|addresses|delivery-plans|supplied-materials|plate-release-print-items|inspection)$/)) {
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.match(/\/api\/production\/v1\/production-delivery-packages\/568\/documents\/.+$/)) {
        return jsonResponse(productionDeliveryPackage());
      }
      if (url.endsWith('/api/quote/v1/cases/568/final-estimate')) {
        if (window.localStorage.getItem('mock-sales-posting-related-notfound') === '1') {
          return jsonResponse({ message: 'Not Found' }, 404);
        }
        return jsonResponse(finalEstimateApi);
      }
      if (url.endsWith('/api/quote/v1/cases/568/final-estimate/from-quote-version')) {
        finalConfirmed = true;
        return jsonResponse({ ...finalEstimateApi, status: '売上計上準備済み' });
      }
      if (url.endsWith('/api/quote/v1/final-feedback')) {
        finalConfirmed = true;
        return jsonResponse({ ...finalEstimateApi, status: '顧客確認済み' }, 201);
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
        if (window.localStorage.getItem('mock-sales-posting-related-notfound') === '1') {
          return jsonResponse({ message: 'Not Found' }, 404);
        }
        if (init?.method === 'PUT') {
          const body = JSON.parse(String(init.body ?? '{}')) as { orderNo?: string; receivedStatus?: string };
          customerOrderNo = body.orderNo ?? customerOrderNo;
          productionCustomerOrderStatus = body.receivedStatus ?? productionCustomerOrderStatus;
          customerOrderReceived = body.receivedStatus === '受領済' || body.receivedStatus === '不要';
          return jsonResponse({ ...receivedCustomerOrderApi, orderNo: customerOrderNo, receivedStatus: productionCustomerOrderStatus });
        }
        return jsonResponse(customerOrderReceived || window.location.pathname.includes('/sales/') ? receivedCustomerOrderApi : customerOrderApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/customer-orders/568/receive')) {
        customerOrderReceived = true;
        productionCustomerOrderStatus = '受領済';
        return jsonResponse(receivedCustomerOrderApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/purchases/568/receiving')) {
        if (init?.method === 'POST') {
          purchaseReceived = true;
          const body = JSON.parse(String(init.body ?? '{}'));
          lastPurchaseReceivingInput = body;
          purchaseReceivingData = {
            ...purchaseReceivingData,
            ...receivedPurchaseApi,
            factoryName: body.factoryName,
            shippedDate: body.shippedDate,
            receivedDate: body.confirmedDate,
            receivedQuantity: body.confirmedQuantity,
            inspectionResult: body.inspectionResult,
            confirmationType: body.confirmationType,
            confirmedDate: body.confirmedDate,
            confirmedQuantity: body.confirmedQuantity,
            confirmationRemark: body.remark
          };
          return jsonResponse(purchaseReceivingData);
        }
        return jsonResponse(purchaseImported ? { ...purchaseReceivingData, ...importedPurchaseApi } : purchaseReceived ? purchaseReceivingData : purchaseReceivingData);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-imports/568')) {
        if (window.localStorage.getItem('mock-sales-posting-related-notfound') === '1') {
          return jsonResponse({ message: 'Not Found' }, 404);
        }
        return jsonResponse(salesImported ? importedSalesImportApi : salesImportApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-imports/568/import')) {
        salesImported = true;
        salesPostingData = { ...salesPostingData, postingStatus: 'IMPORTED' };
        return jsonResponse(importedSalesImportApi);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-postings/568')) {
        if (init?.method === 'PUT') {
          const body = JSON.parse(String(init.body ?? '{}'));
          salesPostingData = { ...salesPostingData, ...body, lines: body.lines ?? salesPostingData.lines };
        }
        return jsonResponse(salesPostingData);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-postings/568/confirm-payment')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        salesPostingData = { ...salesPostingData, ...body, paymentConfirmationType: body.paymentConfirmationType ?? 'CREDIT', postingStatus: 'PAYMENT_CONFIRMED' };
        return jsonResponse(salesPostingData);
      }
      if (url.endsWith('/api/delivery-finance/v1/sales-postings/568/finalize')) {
        salesPostingData = { ...salesPostingData, postingStatus: 'FINALIZED' };
        return jsonResponse(salesPostingData);
      }
      if (url.endsWith('/api/delivery-finance/v1/purchases/568/import')) {
        purchaseImported = true;
        return jsonResponse(importedPurchaseApi);
      }
      if (url.endsWith('/api/core/v1/cases/568/completion-checks')) {
        return jsonResponse(caseCompletion());
      }
      if (url.endsWith('/api/core/v1/cases/568/complete')) {
        caseCompleted = true;
        return jsonResponse({ ...caseCompletion(), caseStatus: '完了' });
      }
      if (url.includes('/api/sales-imports/568/preview')) {
        return jsonResponse(buildSalesImportPreview(window.localStorage.getItem('sales-preview-mode') ?? 'ok'));
      }
      if (url.startsWith('/api/sales-imports/568/exports/generated') && init?.method === 'POST') {
        salesPostingData = { ...salesPostingData, postingStatus: 'EXPORTED' };
        salesExportHistories = [{ ...salesExportHistoryApi, exportHistoryId: salesExportHistories.length + 1 }, ...salesExportHistories];
        return jsonResponse(salesExportHistories[0], 201);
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
        if (parsed.searchParams.get('bizType') === 'production_delivery_package' && parsed.searchParams.get('bizId') === '568') {
          return jsonResponse(productionDeliveryPackageApi.skuItems[0].plateReleaseFiles);
        }
        if (parsed.searchParams.get('bizType') === 'proof' && parsed.searchParams.get('bizId') === '129') {
          return jsonResponse(createdReproof ? [proofCopiedFileApi] : []);
        }
        return jsonResponse([]);
      }
      if (url.endsWith('/api/files/upload')) {
        fileLinked = true;
        const formData = init?.body instanceof FormData ? init.body : undefined;
        const file = formData?.get('file') as File | null | undefined;
        const uploadedFile = {
          ...businessFileApi,
          id: 31,
          bizType: String(formData?.get('bizType') ?? businessFileApi.bizType),
          bizId: String(formData?.get('bizId') ?? businessFileApi.bizId),
          fileType: String(formData?.get('fileType') ?? businessFileApi.fileType),
          fileName: file?.name ?? businessFileApi.fileName,
          mimeType: file?.type ?? businessFileApi.mimeType
        };
        if (uploadedFile.bizType === 'proof-sample-item') {
          uploadedCustomerSampleFile = uploadedFile;
        }
        return jsonResponse(uploadedFile, 201);
      }
      if (url.endsWith('/api/delivery-finance/v1/completion-checks/568')) {
        return jsonResponse(completionChecksApi.map((item) => item.checkName === '仕入側完了' && purchaseImported ? { ...item, status: '完了' } : item.checkName === '売上側完了' && salesImported ? { ...item, status: '完了' } : item));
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
  it('parses quantity candidates without merging comma-separated values', () => {
    expect(normalizeQuantityCandidates(['1000,2000'])).toEqual([1000, 2000]);
    expect(normalizeQuantityCandidates(['1,000', '2,000'])).toEqual([1000, 2000]);
    expect(normalizeQuantityCandidates(['1000，2000', '3000'])).toEqual([1000, 2000, 3000]);
  });

  it('renders the SL-Flow dashboard shell', async () => {
    render(<App />);
    expect(screen.getAllByText('SL-Flow').length).toBeGreaterThan(0);
    expect(screen.getAllByText('販売管理システム').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ダッシュボード').length).toBeGreaterThan(0);
    expect(screen.getAllByText('新規案件').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '案件管理' })).toBeNull();
    expect(screen.queryByRole('button', { name: '校正管理' })).toBeNull();
    expect(screen.queryByRole('button', { name: '売上計上・入金確認' })).toBeNull();
    expect(screen.getByText('進行中案件フロー')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('見積中').length).toBeGreaterThan(0));
    expect(screen.getAllByText('校正中').length).toBeGreaterThan(0);
    expect(screen.queryByText('見積概算')).toBeNull();
    expect(screen.queryByText('量産')).toBeNull();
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
    await waitFor(() => expect(screen.getByText('概算原価確認待ち')).toBeTruthy());
    fireEvent.click(screen.getByText('概算原価確認待ち'));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates'));
    expect(window.location.search).toContain('caseStatus=WAITING_ESTIMATE');
    expect(screen.getAllByText('QF-2025-00568').length).toBeGreaterThan(0);
  });

  it('navigates from dashboard production KPI to filtered production list', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('生産完了').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText('生産完了')[0]);
    await waitFor(() => expect(window.location.pathname).toBe('/production/instructions'));
    expect(window.location.search).toContain('statusGroup=productionCompleted');
    await waitFor(() => expect(screen.getByText('QF-2025-00568')).toBeTruthy());
    expect(screen.queryByText('出荷済み')).toBeNull();
  });

  it.each([
    ['/estimates', '案件一覧'],
    ['/estimates/new', '新規案件'],
    ['/estimates/QF-2025-00568/calculation', '数量別原価計算・概算見積ワークベンチ'],
    ['/estimates/QF-2025-00568/quote-preview', '概算見積書生成'],
    ['/estimates/QF-2025-00568/quote-document', '顧客向け概算見積書'],
    ['/proofs', '校正依頼一覧'],
    ['/proofs/PR-2025-00128', '校正依頼書'],
    ['/proofs/PR-2025-00128/receiving', '校正品受入・仕分け'],
    ['/production/instructions', '生産指示・仕入一覧'],
    ['/production/QF-2025-00568/instruction', '下版・生産連絡'],
    ['/finance/QF-2025-00568/sales-posting', '売上計上データ作成・入金確認'],
    ['/masters/customers', '顧客マスタ'],
    ['/masters/customers/new', '顧客マスタ新規作成'],
    ['/masters/customers/1', '顧客マスタ詳細'],
    ['/masters/product-types', '商品区分マスタ'],
    ['/masters/spec-templates', '仕様テンプレート'],
    ['/masters/factories', '工場・仕入先マスタ'],
    ['/settings/users', 'ユーザー・権限管理']
  ])('renders route %s', (path, title) => {
    window.history.pushState({}, '', path);
    render(<App />);
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  });

  it('shows all proof role views to administrators', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getByTestId('admin-proof-view-switcher')).toBeTruthy());
    fireEvent.click(screen.getByTestId('admin-proof-view-switcher'));
    expect(await screen.findByTestId('admin-proof-view-menu-detail')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-prepress')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-factory')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-receiving')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-factory').closest('[role="menuitem"]')?.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByTestId('admin-proof-view-menu-receiving').closest('[role="menuitem"]')?.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(screen.getByTestId('admin-proof-view-menu-prepress'));

    await waitFor(() => expect(window.location.pathname).toBe('/proofs/PR-2025-00128/prepress'));
    expect(screen.getByTestId('admin-proof-view-switcher').textContent).toContain('管理者ページ切替: 制版処理');
    fireEvent.click(screen.getByTestId('admin-proof-view-switcher'));
    expect(await screen.findByTestId('admin-proof-view-menu-detail')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-factory')).toBeTruthy();
    expect(screen.getByTestId('admin-proof-view-menu-receiving')).toBeTruthy();
  });

  it('keeps proof role view switcher admin-only', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('校正依頼書').length).toBeGreaterThan(0));
    expect(screen.queryByTestId('admin-proof-view-switcher')).toBeNull();
  });

  it('lets sales maintain proof request content after sending to prepress', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('校正依頼書').length).toBeGreaterThan(0));
    expect((screen.getByText('依頼書を保存').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('今回の柄を保存').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('柄を追加').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('削除').closest('button') as HTMLButtonElement).disabled).toBe(false);
  });

  it('lets prepress maintain proof request content after sales sends it', async () => {
    saveTestSession(testUser('PREPRESS'));
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('校正依頼書').length).toBeGreaterThan(0));
    fireEvent.change(screen.getByDisplayValue('https://drive.example.com/proof'), {
      target: { value: 'https://drive.example.com/proof-updated-by-prepress' }
    });
    fireEvent.click(screen.getByText('依頼書を保存'));

    await waitFor(() =>
      expect(lastProofRequestFormInput?.fields?.find((field) => field.fieldKey === 'customerArtworkSourceUrl')?.valueText)
        .toBe('https://drive.example.com/proof-updated-by-prepress')
    );
    expect((screen.getByText('今回の柄を保存').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('柄を追加').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('削除').closest('button') as HTMLButtonElement).disabled).toBe(false);
  });

  it('lets prepress maintain proof content directly on the prepress page', async () => {
    saveTestSession(testUser('PREPRESS'));
    window.history.pushState({}, '', '/proofs/PR-2025-00128/prepress');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('制版処理').length).toBeGreaterThan(0));
    expect(screen.queryByText('この制版処理ページは現在閲覧モードです。')).toBeNull();
    expect((screen.getByText('依頼書を保存').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('今回の柄を保存').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('柄を追加').closest('button') as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByText('削除').closest('button') as HTMLButtonElement).disabled).toBe(false);

    fireEvent.change(screen.getByDisplayValue('https://drive.example.com/proof'), {
      target: { value: 'https://drive.example.com/proof-updated-on-prepress-page' }
    });
    fireEvent.click(screen.getByText('依頼書を保存'));

    await waitFor(() =>
      expect(lastProofRequestFormInput?.fields?.find((field) => field.fieldKey === 'customerArtworkSourceUrl')?.valueText)
        .toBe('https://drive.example.com/proof-updated-on-prepress-page')
    );
  });

  it('shows proof request revision history as summary rows only', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getByText('修正履歴')).toBeTruthy());
    expect(screen.getByText('2026-05-23T19:14:03 / 管理者 / 営業が校正依頼書を保存')).toBeTruthy();
    expect(screen.getByText('2026-05-23T19:13:37 / 管理者 / 営業が校正依頼書を保存')).toBeTruthy();
    expect(screen.queryByText('保存後の項目スナップショット')).toBeNull();
    expect(screen.queryByText(/snapshot-secret/)).toBeNull();
  });

  it('shows flexible cost quantity row and formula edit controls', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/estimates/QF-2025-00568/calculation');
    render(<App />);
    await waitFor(() => expect(screen.getByText('数量別原価計算')).toBeTruthy());
    expect(screen.getByRole('button', { name: /明細行を追加/ })).toBeTruthy();
    const formulaButtons = screen.getAllByRole('button', { name: /公式編集/ });
    expect(formulaButtons.length).toBeGreaterThan(0);
    fireEvent.click(formulaButtons[0]);
    await waitFor(() => expect(screen.getByText('公式編集')).toBeTruthy());
    expect(screen.getAllByText(/本体 の 発注数量 × 本体 の 単価/).length).toBeGreaterThan(0);
    expect(screen.getByText('計算式を確認・編集')).toBeTruthy();
  });

  it('moves from customer quote feedback to proof list when sample is confirmed', () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document');
    render(<App />);
    return waitFor(() => expect(screen.getByText('顧客フィードバック登録')).toBeTruthy())
      .then(() => {
        fireEvent.click(screen.getByText('フィードバックを登録して進める'));
        return waitFor(() => expect(screen.getAllByText('校正依頼一覧').length).toBeGreaterThan(0));
      });
  });

  it('filters proof list by reproof round aggregation', async () => {
    window.history.pushState({}, '', '/proofs');
    render(<App />);
    await waitFor(() => expect(screen.getByText('初回校正')).toBeTruthy());
    expect(screen.getByText('第2回校正')).toBeTruthy();
    expect(screen.getByText('第3回校正')).toBeTruthy();
    expect(screen.getByText('PR-2025-00128-R1')).toBeTruthy();
    fireEvent.mouseDown(screen.getAllByText('校正ラウンド')[0]);
    fireEvent.click(await screen.findByText('再校正'));
    await waitFor(() => expect(screen.queryByText('PR-2025-00128-R1')).toBeNull());
    expect(screen.getByText('第2回校正')).toBeTruthy();
    expect(screen.getByText('第3回校正')).toBeTruthy();
  });

  it('filters production purchase list by normalized stage aggregation', async () => {
    window.history.pushState({}, '', '/production/instructions');
    render(<App />);
    await waitFor(() => expect(screen.getByText('QF-2025-00570')).toBeTruthy());
    expect(screen.getByText('生産完了')).toBeTruthy();
    expect(screen.queryByText('出荷済み')).toBeNull();
    fireEvent.mouseDown(screen.getAllByText('状態')[0]);
    fireEvent.click(await screen.findByText('生産完了'));
    await waitFor(() => expect(screen.getByText('QF-2025-00568')).toBeTruthy());
    expect(screen.getByText('生産完了')).toBeTruthy();
    expect(screen.queryByText('出荷済み')).toBeNull();
  });

  it('opens factory view immediately after sharing proof handoff', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/prepress');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('制版処理').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText('資料確認済みにする'));
    await waitFor(() => expect(screen.getAllByText(/確認済み/).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText('工場へ共有')[0]);
    await waitFor(() => expect(screen.getByText('工場共有前の工場選択')).toBeTruthy());
    expect(screen.getByText('校正サンプル制作は自社工場のみ選択できます。')).toBeTruthy();
    fireEvent.mouseDown(screen.getByLabelText('自社工場'));
    fireEvent.click(await screen.findByText('東京第一工場 / 自社工場'));
    fireEvent.click(screen.getByText('選択して工場へ共有'));
    await waitFor(() => expect(window.location.pathname).toBe('/proofs/PR-2025-00128/factory'));
    await waitFor(() => expect(screen.getAllByText('工場校正サンプル制作').length).toBeGreaterThan(0));
  });

  it('sends proof to prepress, opens prepress processing, and does not show an internal link copy dialog', async () => {
    window.localStorage.setItem('proof-prepress-ready', '1');
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);
    await waitFor(() => expect(screen.getByText('制版へ送信')).toBeTruthy());
    fireEvent.click(screen.getByText('制版へ送信'));
    await waitFor(() => expect(window.location.pathname).toBe('/proofs/PR-2025-00128/prepress'));
    await waitFor(() => expect(screen.getAllByText('制版処理').length).toBeGreaterThan(0));
    const salesFilesHeading = screen.getByText('営業側ファイル');
    const prepressFilesHeading = screen.getByText('制版側ファイル');
    const currentPatternsHeading = screen.getByText('今回の校正柄・色候補');
    expect(salesFilesHeading).toBeTruthy();
    expect(prepressFilesHeading).toBeTruthy();
    expect(currentPatternsHeading).toBeTruthy();
    expect(Boolean(salesFilesHeading.compareDocumentPosition(prepressFilesHeading) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(prepressFilesHeading.compareDocumentPosition(currentPatternsHeading) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(screen.getByText('色候補・サンプル数量')).toBeTruthy();
    expect(screen.getByDisplayValue('標準色')).toBeTruthy();
    expect(screen.queryByText('柄参考資料')).toBeNull();
    expect(screen.queryByText('柄別の参考資料はありません')).toBeNull();
    expect(screen.queryByText('リンクをコピー')).toBeNull();
    expect(screen.queryByText(/この内部リンクを制版担当へ送ってください/)).toBeNull();
    expect(screen.queryByDisplayValue(/\/proofs\/PR-2025-00128\/prepress/)).toBeNull();
    expect(lastProofRequestFormInput?.fields?.some((field) => field.fieldKey === 'customerArtworkReceivedAt')).toBe(true);
  });

  it('saves a proof request draft before required handoff fields are complete', async () => {
    window.localStorage.setItem('proof-prepress-ready', '1');
    window.localStorage.setItem('proof-request-empty-required', '1');
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getByText('依頼書を保存')).toBeTruthy());
    fireEvent.click(screen.getByText('依頼書を保存'));

    await waitFor(() => expect(lastProofRequestFormInput?.fields?.some((field) => field.fieldKey === 'customerArtworkReceivedAt')).toBe(true));
    expect(lastProofRequestFormInput?.fields?.some((field) => field.fieldKey === 'customerArtworkSourceUrl')).toBe(true);
    expect(lastProofRequestFormInput?.fields?.some((field) => field.fieldKey === 'customerArtworkFileList')).toBe(true);
  });

  it('validates proof request handoff fields before sending to prepress', async () => {
    window.localStorage.setItem('proof-prepress-ready', '1');
    window.localStorage.setItem('proof-request-empty-required', '1');
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    render(<App />);

    await waitFor(() => expect(screen.getByText('制版へ送信')).toBeTruthy());
    fireEvent.click(screen.getByText('制版へ送信'));

    expect(await screen.findByText('入稿メール受領日 を入力してください')).toBeTruthy();
    expect(screen.getByText('顧客原稿リンク を入力してください')).toBeTruthy();
    expect(screen.getByText('受領ファイル一覧 を入力してください')).toBeTruthy();
    expect(lastProofRequestFormInput).toBeUndefined();
    expect(screen.queryByText('リンクをコピー')).toBeNull();
    expect(screen.queryByDisplayValue(/\/proofs\/PR-2025-00128\/prepress/)).toBeNull();
  });

  it('returns to the requested prepress page after login', async () => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/proofs/PR-2025-00128/prepress');
    render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }));
    await waitFor(() => expect(window.location.pathname).toBe('/proofs/PR-2025-00128/prepress'));
    await waitFor(() => expect(screen.getAllByText('制版処理').length).toBeGreaterThan(0));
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
    expect(screen.queryByText('御見積条件')).toBeNull();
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
    expect(screen.queryByText('案件番号')).toBeNull();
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
    expect(screen.queryByText('御見積書データを取得できません')).toBeNull();
  });

  it('falls back to the current quote version when the quote document URL has a stale version id', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document?quoteVersionId=999999');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
    expect(screen.getAllByText('18款 / 10,800').length).toBeGreaterThan(0);
    expect(screen.queryByText('御見積書データを取得できません')).toBeNull();
  });

  it('generates a quote document from settings and opens the customer quote page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /御見積書を生成/ })).toBeTruthy());
    expect(screen.queryByText(/利益率|材料費|加工費/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /御見積書を生成/ }));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates/QF-2025-00568/quote-document'));
    await waitFor(() => expect(screen.getAllByText('御見積書').length).toBeGreaterThan(0));
  });

  it('keeps download and send actions out of the quote generation settings page', async () => {
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-preview');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /御見積書を生成/ })).toBeTruthy());
    expect(screen.queryByText('ダウンロード / 送信アクション')).toBeNull();
    expect(screen.queryByText('顧客へ送信')).toBeNull();
    expect(screen.queryByText('新しい画面で開く御見積書')).toBeNull();
  });

  it('shows required free-text reason when sample feedback is NG', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('NG').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText('NG')[0]);
    expect(screen.getByText('NG内容 / 変更点')).toBeTruthy();
    expect(screen.getByPlaceholderText(/柄Bの青はNG/)).toBeTruthy();
    expect(screen.getByText('最終採用色')).toBeTruthy();
  });

  it('creates a new proof round when sample feedback is NG', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('NG').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText('NG')[0]);
    fireEvent.change(screen.getByPlaceholderText(/柄Bの青はNG/), { target: { value: '青味が強いため彩度を下げて再校正' } });
    fireEvent.change(screen.getByPlaceholderText('再校正コメント'), { target: { value: '青味を調整して再校正' } });
    expect((screen.getByText('再校正依頼を作成').closest('button') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText('結果を保存'));
    await waitFor(() => expect((screen.getByText('再校正依頼を作成').closest('button') as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByText('再校正依頼を作成'));
    await waitFor(() => expect(screen.getAllByText(/PR-2025-00128-R3/).length).toBeGreaterThan(0));
    expect(screen.getByText(/第3回校正/)).toBeTruthy();
    expect(screen.getByText(/コピー元校正依頼: PR-2025-00128/)).toBeTruthy();
  });

  it('enables reproof creation for already saved NG feedback with legacy reproof status labels', async () => {
    window.localStorage.setItem('proof-feedback-saved-reproof', '1');
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByText('結果を保存')).toBeTruthy());
    await waitFor(() => expect((screen.getByText('再校正依頼を作成').closest('button') as HTMLButtonElement).disabled).toBe(false));
  });

  it('opens the new reproof detail with current-round editable patterns only', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('NG').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText('NG')[0]);
    fireEvent.change(screen.getByPlaceholderText(/柄Bの青はNG/), { target: { value: '青味が強いため彩度を下げて再校正' } });
    fireEvent.click(screen.getByText('結果を保存'));
    await waitFor(() => expect((screen.getByText('再校正依頼を作成').closest('button') as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByText('再校正依頼を作成'));
    await waitFor(() => expect(screen.getByText('新しい校正依頼を開く')).toBeTruthy());
    fireEvent.click(screen.getByText('新しい校正依頼を開く'));
    await waitFor(() => expect(screen.getAllByText(/第3回校正/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/PR-2025-00128/).length).toBeGreaterThan(0);
    expect(screen.queryByText('前回柄（ロック済み）')).toBeNull();
    expect(screen.queryByText('前回までの校正柄（ロック済み）')).toBeNull();
    expect(screen.queryByText('前回柄を参照して追加')).toBeNull();
    expect(screen.getByText('今回の校正柄・色候補')).toBeTruthy();
    expect(screen.getByDisplayValue('柄A')).toBeTruthy();
    expect(screen.queryByText('proof_v2.pdf')).toBeNull();
    expect(screen.queryByText(/copied/)).toBeNull();
  });

  it('uploads sales artwork from the proof stage file area', async () => {
    window.localStorage.setItem('proof-prepress-ready', '1');
    window.history.pushState({}, '', '/proofs/PR-2025-00128');
    const { container } = render(<App />);
    await waitFor(() => expect(screen.getByText('営業側ファイル')).toBeTruthy());
    await waitFor(() => expect((screen.getAllByText('アップロード')[0].closest('button') as HTMLButtonElement).disabled).toBe(false));
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.disabled).toBe(false);

    fireEvent.change(fileInput, {
      target: {
        files: [new File(['sample'], 'pattern-a.png', { type: 'image/png' })]
      }
    });

    await waitFor(() => expect(screen.getByText('pattern-a.png')).toBeTruthy());
  });

  it('keeps original sample OK flow available', async () => {
    window.history.pushState({}, '', '/proofs/PR-2025-00128/receiving');
    render(<App />);
    await waitFor(() => expect(screen.getByText('結果を保存')).toBeTruthy());
    fireEvent.click(screen.getByText('結果を保存'));
    await waitFor(() => expect(screen.getAllByText('OK').length).toBeGreaterThan(0));
  });

  it('keeps production start action out of the production contact page', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: '生産開始にする' })).toBeNull();
  });

  it('keeps production completion action out of the production contact page', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: '生産完了にする' })).toBeNull();
  });

  it('keeps shipped action out of the production contact page', async () => {
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: '出荷済みにする' })).toBeNull();
  });

  it('enables admin shipment and cancel actions while production is in progress', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('production-package-mode', 'in-production');
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect((screen.getByRole('button', { name: '発送済み' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: '工場取消' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('renders sales posting page from the finance route', async () => {
    window.history.pushState({}, '', '/finance/QF-2025-00568/sales-posting');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('売上計上データ作成・入金確認').length).toBeGreaterThan(0));
    expect(screen.getByText('入金 / 掛け確認')).toBeTruthy();
    expect(screen.getByText('売上計上基本情報')).toBeTruthy();
    expect(screen.getByText('売上明細')).toBeTruthy();
    expect(screen.getByText('掛け')).toBeTruthy();
    expect(screen.getByText('通常売上')).toBeTruthy();
    expect(screen.queryByText('2 掛け')).toBeNull();
    expect(screen.queryByText('01 通常売上')).toBeNull();
    expect(screen.queryByText('顧客発注書')).toBeNull();
    expect(screen.queryByText('売上計上状態')).toBeNull();
    expect(screen.queryByText('受領状態')).toBeNull();
    expect(screen.queryByText('受領日')).toBeNull();
  });

  it('confirms credit from the finance sales posting page', async () => {
    window.history.pushState({}, '', '/finance/QF-2025-00568/sales-posting');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /入金\/掛けを確認/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /入金\/掛けを確認/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /売上計上データ確定/ }) as HTMLButtonElement).disabled).toBe(false));
  });

  it('opens finance sales posting after final quote confirmation', async () => {
    const originalSummary = quoteVersionsApi[0].changeSummary;
    quoteVersionsApi[0].changeSummary = '下版・生産連絡の納品数量・仕様書柄数から同期';
    window.history.pushState({}, '', '/estimates/QF-2025-00568/quote-document');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /売上計上・入金確認へ/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /売上計上・入金確認へ/ }));
    await waitFor(() => expect(window.location.pathname).toBe('/finance/QF-2025-00568/sales-posting'));
    quoteVersionsApi[0].changeSummary = originalSummary;
  });

  it('keeps sales posting visible when related final quote/order/import resources are missing', async () => {
    window.localStorage.setItem('mock-sales-posting-related-notfound', '1');
    window.history.pushState({}, '', '/finance/QF-2025-00568/sales-posting');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('売上計上データ作成・入金確認').length).toBeGreaterThan(0));
    expect(screen.queryByText('売上計上データの取得に失敗しました')).toBeNull();
    expect(screen.getByText('売上計上基本情報')).toBeTruthy();
  });

  it('exports and marks imported from the finance sales posting page', async () => {
    window.history.pushState({}, '', '/finance/QF-2025-00568/sales-posting');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /入金\/掛けを確認/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /入金\/掛けを確認/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /売上計上データ確定/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上計上データ確定/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /出力/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /出力/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /アラジン取込済みにする/ }));
    await waitFor(() => expect(screen.getAllByText('取込済み').length).toBeGreaterThan(0));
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
    expect(screen.getByRole('checkbox', { name: /支給資材 本体/ })).toBeTruthy();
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
    expect(screen.getAllByText('計算シート').length).toBeGreaterThan(0);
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
    expect(screen.queryByText('仕様書テンプレート')).toBeNull();
    expect(screen.queryByText('柄別内訳/数量テンプレート')).toBeNull();
    expect(screen.queryByText('セット内容/図柄テンプレート')).toBeNull();
    expect(screen.queryByText('対象項目')).toBeNull();
    expect(screen.queryByRole('columnheader', { name: '項目' })).toBeNull();
    expect(screen.queryByText('出力マッピング')).toBeNull();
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

  it('does not show factory progress controls on the production contact page', async () => {
    saveTestSession(testUser('FACTORY'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByText('工場進行 / 出力')).toBeNull();
    expect(screen.queryByRole('button', { name: /生産開始にする/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /工場へ送信/ })).toBeNull();
  });

  it('does not show removed document completeness guidance on the production contact page', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('production-package-mode', 'missing-documents');
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByText(/未完了: 仕様書、発注書/)).toBeNull();
    expect(screen.queryByText(/工場へ送信できません: 仕様書、発注書/)).toBeNull();
    expect(screen.queryByRole('button', { name: /アップロード仕様書/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /アップロード工場発注書/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /アップロード仕入発注書/ })).toBeNull();
  });

  it('creates a reprint from the estimate list with selected sales owner and all sku targets', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('case-list-mode', 'reprint-source');
    window.history.pushState({}, '', '/estimates');
    render(<App />);

    await waitFor(() => expect(screen.getByText('QF-2025-00568')).toBeTruthy());
    const actionButtons = screen.getAllByRole('button');
    fireEvent.click(actionButtons[actionButtons.length - 1]);
    await waitFor(() => expect(screen.getByText('再版作成')).toBeTruthy());
    fireEvent.click(screen.getByText('再版作成'));

    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    await waitFor(() => expect(screen.getByText('柄A')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /再版案件を作成/ }));

    await waitFor(() => expect(lastReprintInput).toBeTruthy());
    expect(lastReprintInput?.salesUserId).toBe(2);
    await waitFor(() => expect(window.location.pathname).toBe('/production/QF-2025-00568-R1/instruction'));
  });

  it('shows supplied materials from quote grid source only', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('tab', { name: /支給資材/ }));
    await waitFor(() => expect(screen.getByText('台紙')).toBeTruthy());
    expect(screen.getByText('カード210g/㎡ / 90×140 / 4C/0C')).toBeTruthy();
    expect(screen.getByText('10,800 pcs')).toBeTruthy();
    expect(screen.getByText('資料')).toBeTruthy();
    expect(screen.queryByText('単価')).toBeNull();
    expect(screen.queryByText('金額')).toBeNull();
    expect(screen.getByRole('button', { name: /保存支給資材/ })).toBeTruthy();
  });

	  it('shows style breakdown quantities from proof sample distribution data', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('tab', { name: /柄別内訳/ }));
    await waitFor(() => expect(screen.getByDisplayValue('柄A')).toBeTruthy());
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('16')).toBeTruthy();
	    expect(screen.getAllByText('10,800').length).toBeGreaterThan(0);
	    expect(screen.getByDisplayValue('PT-A4-001')).toBeTruthy();
	    expect(screen.getAllByText(/下版後生産資料/).length).toBeGreaterThan(0);
	    expect((screen.getByRole('button', { name: /校正・制版資料を閲覧/ }) as HTMLButtonElement).disabled).toBe(false);
	    expect(screen.queryByRole('button', { name: /閲覧デザイン資料/ })).toBeNull();
	  });

	  it('deletes a saved style row from the style breakdown table', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('tab', { name: /柄別内訳/ }));
    await waitFor(() => expect(screen.getByDisplayValue('柄A')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /柄Aを削除/ }));
    await waitFor(() => expect(screen.getByText('この柄を削除しますか?')).toBeTruthy());
    const confirmButtons = screen.getAllByRole('button', { name: /削\s*除/ });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(screen.queryByDisplayValue('柄A')).toBeNull());
	  });

  it('locks reprint pattern rows and shows every copied sku row', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('production-package-mode', 'reprint-all');
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getByDisplayValue('山田 太郎')).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: /柄別内訳/ }));
    await waitFor(() => expect(screen.getByDisplayValue('柄A')).toBeTruthy());
    expect(screen.getByDisplayValue('柄B')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /スタイル追加/ })).toBeNull();
    expect((screen.getByDisplayValue('柄A') as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByText('対象外')).toBeNull();
    expect(screen.queryByText('自社部門配布数量合計')).toBeNull();
    expect(screen.queryByText('顧客送付数量')).toBeNull();
  });

	  it('shows plate release print items and package output price visibility', async () => {
	    saveTestSession(testUser('ADMIN'));
	    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
	    render(<App />);

	    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
	    expect(screen.getByDisplayValue('A4チラシ ラベル')).toBeTruthy();

	    fireEvent.click(screen.getByRole('tab', { name: /印刷物発注/ }));
	    await waitFor(() => expect(screen.getByDisplayValue('BOX')).toBeTruthy());
	    expect(screen.getByDisplayValue('価格タグシール')).toBeTruthy();
	    expect(screen.getByText('BOX-送信控え.pdf')).toBeTruthy();
	    expect(screen.getByRole('button', { name: /印刷物発注を保存/ })).toBeTruthy();

	    fireEvent.click(screen.getByRole('tab', { name: /生産資料出力/ }));
	    await waitFor(() => expect(screen.getByText('外部委託先向けでは製造単価・金額を表示しません')).toBeTruthy());
	    expect(screen.queryByText('製造単価')).toBeNull();
	    fireEvent.click(screen.getByLabelText('自社工場向け'));
	    await waitFor(() => expect(screen.getByText('自社工場向け出力には製造単価を表示します')).toBeTruthy());
	    expect(screen.getAllByText('製造単価').length).toBeGreaterThan(0);
	    expect(screen.getByText('12.34')).toBeTruthy();
	  });

  it('keeps production contact text fields when saving header information', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getByDisplayValue('既存色味指定')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /保存ヘッダー情報/ }));

    await waitFor(() => expect(lastProductionPackageUpdateInput?.colorPrintInstruction).toBe('既存色味指定'));
    expect(lastProductionPackageUpdateInput?.contactRemark).toBe('既存備考');
    expect(lastProductionPackageUpdateInput?.packingInstruction).toBe('既存梱包説明');
  });

  it('shows auto-carried proof color print instruction in production contact', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('production-package-mode', 'auto-color');
    window.history.pushState({}, '', '/production/QF-2025-00568/instruction');
    render(<App />);

    await waitFor(() => expect(screen.getByDisplayValue(/校正OK柄/)).toBeTruthy());
    expect(screen.getByDisplayValue(/青味を調整/)).toBeTruthy();
  });

  it('keeps shipped production packages visible from the instruction list as readonly history', async () => {
    saveTestSession(testUser('ADMIN'));
    window.localStorage.setItem('production-package-mode', 'shipped-readonly');
    window.history.pushState({}, '', '/production/instructions');
    render(<App />);

    await waitFor(() => expect(screen.getByText('QF-2025-00568')).toBeTruthy());
    expect(screen.getByText('生産完了')).toBeTruthy();
    expect(screen.queryByText('出荷済み')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /開く/ }));

    await waitFor(() => expect(screen.getAllByText('下版・生産連絡').length).toBeGreaterThan(0));
    expect(screen.queryByText('工場進行 / 出力')).toBeNull();
    expect(screen.queryByRole('button', { name: /工場へ送信/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /生産開始にする/ })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /柄別内訳/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /保存柄別内訳/ })).toBeTruthy());
    expect((screen.getByRole('button', { name: /保存柄別内訳/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('allows admin users to finalize sales posting, export, and mark Aladdin imported', async () => {
    saveTestSession(testUser('ADMIN'));
    window.history.pushState({}, '', '/finance/QF-2025-00568/sales-posting');
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: /入金\/掛けを確認/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /入金\/掛けを確認/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /売上計上データ確定/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /売上計上データ確定/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /出力/ }) as HTMLButtonElement).disabled).toBe(false));
    expect((screen.getByRole('button', { name: /出力/ }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /出力/ }));
    await waitFor(() => expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false));
    expect((screen.getByRole('button', { name: /アラジン取込済みにする/ }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not expose the removed sales import route to sales users', async () => {
    saveTestSession(testUser('SALES'));
    window.history.pushState({}, '', '/sales/QF-2025-00568/import');
    render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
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
