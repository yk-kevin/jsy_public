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

const file = (id: string, name: string, type: string, source: string, owner: string, styleCode?: string) => ({
  id,
  name,
  type,
  source,
  uploadedAt: '2026-05-04 09:30',
  owner,
  styleCode
});

export const caseFlow: CaseFlow = {
  caseId: 'QF-PROTOTYPE-0504',
  customerName: '株式会社サンプル企画',
  tokuisakiName: 'サンプル得意先 東京本部',
  productName: 'アクリルスタンド 0504 展示会モデル',
  owner: '山田 太郎',
  currentStage: '量産資料パッケージ',
  nextAction: '数量明細と顧客納品注意を確認し、工場共有可否を判断',
  statusSummary: '下版確認済み / 生産資料 82% / 工場共有前',
  productionPath: '海外工場 → 国内検品 → 得意先直送',
  downplateStatus: 'confirmed',
  packageCompleteness: 82,
  modules: [
    { key: 'case', label: '案件基本情報', status: 'done', summary: '顧客・商品・営業担当登録済み' },
    { key: 'quote', label: '概算見積', status: 'done', summary: 'V3 / 10,800 個が最終選択' },
    { key: 'correction', label: '校正依頼', status: 'done', summary: '共有版 v2 を工場確認済み' },
    { key: 'samples', label: 'サンプル管理', status: 'done', summary: '3 スタイルすべて OK' },
    { key: 'downplate', label: '下版確認', status: 'done', summary: '2026-05-04 メール確認' },
    { key: 'package', label: '量産資料', status: 'current', summary: '必須 2 項目が未完了' },
    { key: 'factory', label: '工場生産 / 出荷', status: 'pending', summary: '工場共有後に開始' },
    { key: 'receiving', label: '入荷 / 直送確認', status: 'pending', summary: '出荷後に確認' },
    { key: 'purchaseOrder', label: '発注書確認', status: 'blocked', summary: '入荷/直送確認待ち' },
    { key: 'finalEstimate', label: '最終見積', status: 'pending', summary: '発注書確認後に生成' },
    { key: 'salesExport', label: '売上データ出力', status: 'pending', summary: '最終見積後に出力' }
  ],
  blockers: [
    { area: '数量明細', reason: 'スタイル B の必要資材数量が未入力', severity: 'error' },
    { area: '顧客納品注意', reason: 'ラベル貼付画像の確認が未完了', severity: 'warning' }
  ],
  risks: [
    {
      title: '量産工場とサンプル工場が異なります',
      description: '色、材質、工法、品質差が出る可能性があります。営業確認後に工場共有してください。'
    }
  ],
  activities: [
    { time: '2026-05-04 10:20', actor: '山田 太郎', action: '下版確認を登録' },
    { time: '2026-05-04 10:42', actor: '佐藤 花子', action: '量産資料パッケージを更新' },
    { time: '2026-05-04 11:05', actor: 'システム', action: '顧客納品注意 Master から 4 件を自動反映' }
  ],
  files: [
    file('f-spec', '仕様書_preview.pdf', '仕様書', 'システム生成', 'システム'),
    file('f-art-a', 'style_A_final.ai', '最終デザイン', '営業アップロード', '山田 太郎', 'A'),
    file('f-label', 'CT_label_A_preview.png', 'CTラベル', 'システム生成', 'システム', 'A')
  ]
};

export const quoteHistory: QuoteHistory = {
  selectedVersion: 'V3',
  selectedQuantity: 10800,
  grossSummary: '最終選択: 10,800 個 / 粗利率 31.2%',
  versions: [
    {
      versionNo: 'V1',
      quoteType: 'estimate',
      status: 'sent',
      quantities: [
        { quantity: 5400, unitPrice: 248, totalPrice: 1339200, selected: false },
        { quantity: 10800, unitPrice: 221, totalPrice: 2386800, selected: false }
      ],
      fileName: 'estimate_v1.pdf',
      createdAt: '2026-05-01 11:00',
      createdBy: '山田 太郎'
    },
    {
      versionNo: 'V2',
      quoteType: 'estimate',
      status: 'obsolete',
      quantities: [
        { quantity: 5400, unitPrice: 242, totalPrice: 1306800, selected: false },
        { quantity: 10800, unitPrice: 216, totalPrice: 2332800, selected: false }
      ],
      fileName: 'estimate_v2.pdf',
      createdAt: '2026-05-02 15:40',
      createdBy: '山田 太郎'
    },
    {
      versionNo: 'V3',
      quoteType: 'estimate',
      status: 'selected',
      quantities: [
        { quantity: 5400, unitPrice: 239, totalPrice: 1290600, selected: false },
        { quantity: 10800, unitPrice: 212, totalPrice: 2289600, selected: true },
        { quantity: 16200, unitPrice: 205, totalPrice: 3321000, selected: false }
      ],
      fileName: 'estimate_v3_selected.pdf',
      createdAt: '2026-05-03 09:15',
      createdBy: '山田 太郎'
    }
  ]
};

export const correctionRequest: CorrectionRequest = {
  requestNo: 'CR-QF-PROTOTYPE-0504',
  status: 'revised',
  currentVersion: 'v3 draft',
  productionPath: '海外工場 → 国内検品 → 得意先直送',
  factoryType: '国内協力工場',
  sampleFactory: 'TCP 自社サンプル工場',
  massProductionFactory: '深セン協力工場 A',
  factoryOptions: [
    { id: 'self-sample', type: '自社サンプル工場', name: 'TCP 自社サンプル工場', region: '日本 / 東京' },
    { id: 'jp-partner-a', type: '国内協力工場', name: '関東協力工場 A', region: '日本 / 埼玉' },
    { id: 'sz-partner-a', type: '海外工場', name: '深セン協力工場 A', region: '中国 / 深圳' }
  ],
  styles: [
    {
      code: 'A',
      name: '展示会モデル A',
      originalRequirement: '得意先原稿要望: 白版あり、台座透明、展示会ロゴを右下に配置。',
      samplePlanQuantity: 6,
      plateCompletionNote: '制版完了: 白版 0.15mm 内側。印刷濃度 95%。',
      note: '白版あり / 台座透明',
      pngFile: file('style-a-png', 'style_A_preview.png', 'スタイル PNG', '制版アップロード', '制版 田中', 'A'),
      files: [
        file('cr-design-a', 'design_A.pdf', 'デザイン原稿', '営業アップロード', '山田 太郎', 'A'),
        file('cr-plate-a', 'plate_A.ai', '制版資料', '制版アップロード', '制版 田中', 'A'),
        file('cr-sample-a', 'customer_sample_A.jpg', '顧客サンプル資料', '営業アップロード', '山田 太郎', 'A')
      ]
    },
    {
      code: 'B',
      name: '展示会モデル B',
      originalRequirement: '得意先原稿要望: 背景パーツ差し替え、台座は A と共通、色味は少し淡く。',
      samplePlanQuantity: 4,
      plateCompletionNote: '制版完了: 背景パーツ差し替え済み。カット線注意。',
      note: '背景パーツ差し替え',
      pngFile: file('style-b-png', 'style_B_preview.png', 'スタイル PNG', '制版アップロード', '制版 田中', 'B'),
      files: [
        file('cr-design-b', 'design_B.pdf', 'デザイン原稿', '営業アップロード', '山田 太郎', 'B'),
        file('cr-plate-b', 'plate_B.ai', '制版資料', '制版アップロード', '制版 田中', 'B')
      ]
    },
    {
      code: 'C',
      name: '展示会モデル C',
      originalRequirement: '得意先原稿要望: 顧客現物サンプルに色合わせ。台座 fit を重点確認。',
      samplePlanQuantity: 5,
      plateCompletionNote: '制版完了: 現物サンプル色合わせ版。量産前に再度色確認。',
      note: '顧客サンプル色合わせ',
      pngFile: file('style-c-png', 'style_C_preview.png', 'スタイル PNG', '制版アップロード', '制版 田中', 'C'),
      files: [
        file('cr-design-c', 'design_C.pdf', 'デザイン原稿', '営業アップロード', '山田 太郎', 'C'),
        file('cr-plate-c', 'plate_C.ai', '制版資料', '制版アップロード', '制版 田中', 'C'),
        file('cr-sample-c', 'customer_sample_C.jpg', '顧客サンプル資料', '営業アップロード', '山田 太郎', 'C')
      ]
    }
  ],
  proofRequestSheet: {
    status: 'draft',
    updatedBy: '山田 太郎',
    updatedAt: '2026-05-04 10:10',
    fields: [
      { key: '校正目的', value: '展示会前顧客確認', inputType: 'manual', ownerRole: 'sales' },
      { key: '希望校正種別', value: '実物サンプル', inputType: 'select', options: ['PDF 校正', '色校正', '実物サンプル'], ownerRole: 'sales' },
      { key: '顧客重点確認点', value: '白版、台座 fit、顧客サンプル色合わせ', inputType: 'manual', ownerRole: 'sales' },
      { key: '制版注意', value: '白版内側縮小 0.15mm。style B 背景差替', inputType: 'manual', ownerRole: 'prepress' },
      { key: 'サンプル交付方式', value: '営業持ち帰り後に顧客へ発送', inputType: 'select', options: ['営業持ち帰り後に顧客へ発送', '工場直送顧客', '本社確認後に発送'], ownerRole: 'sales' }
    ]
  },
  assemblyMethod: {
    description: '全スタイル共通: 台座差し込み後、OPP 個装。背景パーツは style B のみ別袋同梱。サンプル段階でもこの組立方法で fit を確認。',
    materials: [
      file('cr-assembly', 'sample_assembly_method.png', '組立方法画像', '営業アップロード', '山田 太郎')
    ]
  },
  shareBlockingReasons: [
    { area: '工場選択', reason: '共有前に工場タイプと工場を Modal で確認してください', severity: 'warning' },
    { area: 'サンプル/量産工場', reason: 'サンプル生産サンプルと量産は原則として同一工場。不一致の場合はリスク確認を記録してください。', severity: 'warning' }
  ],
  sharedHistory: [
    { version: 'v1', sharedAt: '2026-05-02 13:00', sharedBy: '制版 田中', note: '初回共有' },
    { version: 'v2', sharedAt: '2026-05-03 16:20', sharedBy: '制版 田中', note: '色指定を更新して再共有' }
  ],
  risk: {
    title: 'サンプル工場と量産工場が異なる',
    description: '量産時に色、材質、工法、品質差が出る可能性があります。営業確認が必要です。'
  }
};

export const factoryCorrectionPackage: FactoryCorrectionPackage = {
  version: 'v2',
  sharedAt: '2026-05-03 16:20',
  sharedBy: '制版 田中',
  confirmedAt: '2026-05-03 17:02',
  styles: [
    { code: 'A', name: '展示会モデル A', instruction: '白版あり。印刷濃度はサンプル 95% 基準。' },
    { code: 'B', name: '展示会モデル B', instruction: '背景パーツ差し替え。カット線注意。' },
    { code: 'C', name: '展示会モデル C', instruction: '顧客サンプル色合わせ。' }
  ],
  files: correctionRequest.styles.flatMap((style) => style.files)
};

export const sampleResults: SampleResults = {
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
  styles: [
    {
      code: 'A',
      name: '展示会モデル A',
      readonly: true,
      readonlyReason: 'R1 で顧客 OK 済み。R2 では確認用に反映のみ。',
      factoryProducedQuantity: 0,
      factoryDeliveredQuantity: 0,
      salesReceivedQuantity: 0,
      departmentDistributions: [{ departmentId: 'archive', departmentName: '社内保管サンプル棚', quantity: 1 }],
      customerSentQuantity: 0,
      customerResult: 'ok',
      carriedFromPreviousRound: true,
      note: 'R1 OK を R2 に参照のみ反映'
    },
    {
      code: 'B',
      name: '展示会モデル B',
      readonly: false,
      factoryProducedQuantity: 8,
      factoryDeliveredQuantity: 8,
      salesReceivedQuantity: 8,
      departmentDistributions: [
        { departmentId: 'quality', departmentName: '品質確認チーム', quantity: 2 },
        { departmentId: 'sales-tokyo', departmentName: '営業部 東京', quantity: 1 }
      ],
      customerSentQuantity: 5,
      customerResult: 'pending',
      remakeReason: '',
      note: 'R1 差し戻し後の再サンプル。顧客確認待ち。'
    },
    {
      code: 'C',
      name: '展示会モデル C',
      readonly: true,
      readonlyReason: 'R1 で顧客 OK 済み。R2 では確認用に反映のみ。',
      factoryProducedQuantity: 0,
      factoryDeliveredQuantity: 0,
      salesReceivedQuantity: 0,
      departmentDistributions: [{ departmentId: 'archive', departmentName: '社内保管サンプル棚', quantity: 1 }],
      customerSentQuantity: 0,
      customerResult: 'ok',
      carriedFromPreviousRound: true,
      note: 'R1 OK を R2 に参照のみ反映'
    }
  ]
};

export const downplateConfirmation: DownplateConfirmation = {
  status: 'confirmed',
  confirmedAt: '2026-05-04 10:20',
  source: '顧客メール',
  note: '得意先担当より全スタイル下版 OK の返信あり。',
  attachment: file('downplate-mail', 'downplate_confirmation_mail.eml', '下版確認添付ファイル', '営業アップロード', '山田 太郎')
};

export const productionPackage: ProductionPackage = {
  packageNo: 'PDP-QF-PROTOTYPE-0504',
  status: 'draft',
  completeness: 82,
  missingItems: ['スタイル B の必要資材数量', 'ラベル貼付画像の確認'],
  basicInfo: {
    案件番号: 'QF-PROTOTYPE-0504',
    顧客名: '株式会社サンプル企画',
    商品名: 'アクリルスタンド 0504 展示会モデル',
    新版再版: '新版',
    図案数: '3',
    生産ルート: '海外工場 → 国内検品 → 得意先直送',
    量産工場: '深セン協力工場 A',
    納品希望日: '2026-06-10',
    担当営業: '山田 太郎'
  },
  styles: [
    { スタイル番号: 'A', スタイル名: '展示会モデル A', 最終デザインデータ: 'style_A_final.ai', 版下データ: 'plate_A.ai', 色備考: 'サンプル 95%' },
    { スタイル番号: 'B', スタイル名: '展示会モデル B', 最終デザインデータ: 'style_B_final.ai', 版下データ: 'plate_B.ai', 色備考: '背景差し替え' },
    { スタイル番号: 'C', スタイル名: '展示会モデル C', 最終デザインデータ: 'style_C_final.ai', 版下データ: 'plate_C.ai', 色備考: '顧客サンプル合わせ' }
  ],
  quantities: [
    { スタイル番号: 'A', 顧客交付数量: 3600, サンプル数量: 8, 内部保管サンプル数量: 12, 量産数量: 3650, 必要数量合計: 3670, 必要資材数量: 3720 },
    { スタイル番号: 'B', 顧客交付数量: 3600, サンプル数量: 8, 内部保管サンプル数量: 12, 量産数量: 3650, 必要数量合計: 3670, 必要資材数量: '未入力' },
    { スタイル番号: 'C', 顧客交付数量: 3600, サンプル数量: 8, 内部保管サンプル数量: 12, 量産数量: 3650, 必要数量合計: 3670, 必要資材数量: 3740 }
  ],
  materials: [
    { 要否: '必要', 予定日: '2026-05-15', 発注先: 'アクリル板 supplier', 数量: 11400, 詳細説明: '透明 3mm / 予備込み' },
    { 要否: '必要', 予定日: '2026-05-16', 発注先: 'OPP supplier', 数量: 11200, 詳細説明: '個装 OPP' }
  ],
  assembly: {
    description: '台座差し込み後、OPP 個装。背景パーツは style B のみ別袋同梱。',
    image: file('assembly-img', 'assembly_method.png', '組立方法画像', '営業アップロード', '山田 太郎')
  },
  packaging: {
    袋あたり数量: 1,
    箱あたり袋数: 100,
    箱あたり合計数量: 100,
    封緘方法: '透明テープ十字貼り',
    箱ラベル説明: '顧客指定ラベル右上貼付'
  },
  deliveryAddress: {
    inputText: '得意先からの指示: 発売日前日午前必着。サンプルは営業部と品質確認チームへ分納、量産発注分は東京本部イベント倉庫へ直送。搬入時は地下搬入口で受付番号を提示。',
    fields: {
      納品対象種別: '得意先 / 自社部門',
      納品対象名称: 'サンプル得意先 東京本部 / TCP 社内部署',
      住所: '東京都千代田区サンプル 1-2-3',
      担当者: '鈴木 様',
      電話: '03-0000-0000',
      受領時間指定: '午前必着',
      直送有無: 'true'
    },
    customerMaterials: [
      file('delivery-material-1', 'customer_delivery_instruction.xlsx', '得意先納品資料', '営業アップロード', '山田 太郎'),
      file('delivery-material-2', 'delivery_address_map.pdf', '得意先住所資料', '営業アップロード', '山田 太郎')
    ],
    overviewKeys: {
      発売日: '2026-06-15',
      JANコード: 'JAN-ACR-0504',
      部門: '営業部 / 品質確認チーム / イベント倉庫',
      '役割（大分類）': 'サンプル / 量産発注',
      '項目（中分類）': '社内確認 / 得意先納品',
      '内容（小分類）': 'サンプル配布 / 展示会販売分'
    },
    deliveryDetails: [
      { 荷物種別: 'サンプル', 送付先自社部門: '営業部 東京', 送付先住所: '東京都千代田区 TCP 本社 3F', 数量: 3, 用途: '営業持参・顧客説明用', 備考: 'A/B/C 各 1' },
      { 荷物種別: 'サンプル', 送付先自社部門: '品質確認チーム', 送付先住所: '東京都千代田区 TCP 本社 5F', 数量: 3, 用途: '量産前品質確認', 備考: 'A/B/C 各 1' },
      { 荷物種別: '量産発注', 送付先自社部門: 'イベント倉庫', 送付先住所: '東京都千代田区サンプル 1-2-3 地下搬入口', 数量: 10800, 用途: '展示会販売・配布', 備考: '午前必着 / 地下搬入口' }
    ]
  },
  customerRequirements: [
    {
      type: 'delivery_route',
      title: '納品導線',
      description: '注意点: 地下搬入口から搬入。到着 30 分前に得意先担当へ電話。受付番号を箱ラベル備考にも記載する。',
      materials: [file('req-route', 'delivery_route.png', '納品導線画像', 'Master', '管理者')]
    },
    {
      type: 'packing',
      title: '封緘ルール',
      description: '注意点: 透明テープのみ可。クラフトテープ不可。箱の右側面に検品済みシールを貼付。',
      materials: [file('req-pack', 'packing_rule.png', '封緘ルール画像', 'Master', '管理者')]
    },
    {
      type: 'label',
      title: 'ラベル貼付方法',
      description: '注意点: 箱右上に顧客指定ラベル。ラベル貼付位置は得意先資料を確認してから工場共有する。',
      materials: [file('req-label', 'label_position_sample.pdf', 'ラベル貼付方法資料', '営業アップロード', '山田 太郎')]
    }
  ],
  labels: [
    { スタイル番号: 'A', ラベル種別: 'CT', 印刷横幅mm: 90, 印刷高さmm: 55, 出力ファイル: 'ct_label_A.pdf' },
    { スタイル番号: 'B', ラベル種別: 'CT', 印刷横幅mm: 90, 印刷高さmm: 55, 出力ファイル: 'ct_label_B.pdf' },
    { スタイル番号: 'C', ラベル種別: 'CT', 印刷横幅mm: 90, 印刷高さmm: 55, 出力ファイル: 'ct_label_C.pdf' }
  ],
  files: [
    file('pdp-spec', '仕様書_preview.pdf', '仕様書', 'システム生成', 'システム'),
    file('pdp-sample', '試作仕様書_preview.pdf', '試作仕様書', 'システム生成', 'システム'),
    file('pdp-label', 'ct_labels_preview.pdf', 'ラベルファイル', 'システム生成', 'システム')
  ]
};

export const factoryProductionPackage: FactoryProductionPackage = {
  confirmedAt: undefined,
  factory: '深セン協力工場 A',
  packageSummary: '3 styles / total required 11,010 pcs / direct ship',
  quantities: productionPackage.quantities,
  requirements: [
    { title: '午前必着', description: '得意先倉庫午前搬入指定。' },
    { title: '封緘ルール', description: '透明テープ十字貼り。' },
    { title: 'ラベル貼付方法', description: '箱右上に顧客指定ラベル。画像確認待ち。' }
  ],
  files: productionPackage.files
};

export const receivingStatus: ReceivingStatus = {
  shipmentStatus: 'shipped',
  factory: '深セン協力工場 A',
  shippedAt: '2026-06-03',
  shippedQuantity: 10800,
  deliveryTarget: 'サンプル得意先 東京本部',
  directShip: true,
  receivedStatus: 'pending',
  note: '直送予定。顧客倉庫受領確認待ち。'
};

export const purchaseOrderConfirmation: PurchaseOrderConfirmation = {
  status: 'pending',
  file: file('po-file', 'customer_purchase_order.pdf', '発注書ファイル', '営業アップロード', '山田 太郎'),
  systemSummary: [
    { label: '正式数量', value: '10,800 pcs' },
    { label: '出荷数量', value: '10,800 pcs' },
    { label: '納品対象', value: 'サンプル得意先 東京本部' }
  ],
  note: '目視確認前。差異の自動判定は一期範囲外。'
};

export const finalEstimate: FinalEstimate = {
  status: 'not_generated',
  quantity: 10800,
  unitPrice: 212,
  totalPrice: 2289600,
  sourceSummary: [
    { label: '正式生産資料パッケージ', value: 'PDP-QF-PROTOTYPE-0504' },
    { label: '発注書確認', value: '待確認' },
    { label: '入荷/直送', value: '待確認' }
  ],
  files: [],
  feedback: '未送信'
};

export const salesExport: SalesExport = {
  status: 'blocked',
  checks: [
    { label: '最終見積', status: 'blocked', message: '最終見積未生成' },
    { label: '顧客マスタ', status: 'done', message: '売上顧客コード設定済み' },
    { label: '商品マスタ', status: 'warning', message: 'item_name2 が未入力です。本実装前に補完します' }
  ],
  rows: [
    { 売上日: '2026-06-10', 顧客コード: 'C-10020', 商品コード: 'ACR-STD-0504', 数量: 10800, 単価: 212, 金額: 2289600 }
  ],
  history: []
};

export const customerDeliveryRequirements: CustomerDeliveryRequirements = {
  customerName: '株式会社サンプル企画',
  requirements: [
    { type: 'delivery_route', title: '納品導線', description: '地下搬入口から搬入。事前電話必須。', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', image: file('master-route', 'delivery_route.png', '納品導線画像', 'Master', '管理者') },
    { type: 'packing', title: '封緘ルール', description: '透明テープのみ可。クラフトテープ不可。', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', image: file('master-packing', 'packing_rule.png', '封緘ルール画像', 'Master', '管理者') },
    { type: 'time_window', title: '受領時間', description: '午前必着。12 時以降は別日扱い。', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31' }
  ]
};
