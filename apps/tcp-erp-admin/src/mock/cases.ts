export type EstimateCase = {
  id: string;
  customer: string;
  product: string;
  quantities: string;
  versions: number;
  status: string;
  updatedAt: string;
  owner: string;
  category: string;
  deadline: string;
};

export const estimateCases: EstimateCase[] = [
  {
    id: 'QF-2025-00568',
    customer: '株式会社山田商事',
    product: 'A4チラシ',
    quantities: '5,400 / 10,800 / 16,200',
    versions: 3,
    status: '概算待ち',
    updatedAt: '2025/05/26',
    owner: '山田 太郎',
    category: '印刷物',
    deadline: '2025/05/30'
  },
  {
    id: 'QF-2025-00567',
    customer: '株式会社鈴木製作所',
    product: '中綴じ冊子',
    quantities: '2,000',
    versions: 2,
    status: '校正中',
    updatedAt: '2025/05/25',
    owner: '佐藤 花子',
    category: '冊子',
    deadline: '2025/06/03'
  },
  {
    id: 'QF-2025-00566',
    customer: '株式会社高さ橋企画',
    product: 'ポスター',
    quantities: '300 / 500',
    versions: 4,
    status: '最終見積待ち',
    updatedAt: '2025/05/24',
    owner: '山田 太郎',
    category: '販促',
    deadline: '2025/06/05'
  }
];

export const estimateSummary = estimateCases[0];

export const quantityTiers = [
  { key: '5400', quantity: '5,400 部', unitPrice: 13.6, amount: 73440, diff: '-3.2%' },
  { key: '10800', quantity: '10,800 部', unitPrice: 11.8, amount: 127440, diff: '-4.1%' },
  { key: '16200', quantity: '16,200 部', unitPrice: 10.8, amount: 174960, diff: '-4.4%' }
];

export const costItems = [
  { key: 'material', name: '材料費', vendor: '東京ペーパー', amount: 42800, note: 'A4 コート紙' },
  { key: 'process', name: '加工費', vendor: '内製', amount: 15600, note: '断裁・折り' },
  { key: 'package', name: '包装費', vendor: '倉庫', amount: 5200, note: 'PP袋 / 箱詰め' },
  { key: 'logistics', name: '物流費', vendor: '佐川急便', amount: 6800, note: '一括納品' },
  { key: 'other', name: 'その他', vendor: '管理', amount: 3600, note: '予備費' }
];

export const activities = [
  { user: '山田 太郎', action: '概算 V1.1 を作成', time: '10:24' },
  { user: '制版チーム', action: '参考画像を確認', time: '09:40' },
  { user: '佐藤 花子', action: '顧客へ条件変更メール送信', time: '昨日' },
  { user: '工場担当', action: '校正品の発送予定を更新', time: '昨日' }
];

export const quoteLines = [
  { key: 'line-1', product: 'A4チラシ', quantity: '5,400', unitPrice: 13.6, amount: 73440 },
  { key: 'line-2', product: 'A4チラシ', quantity: '10,800', unitPrice: 11.8, amount: 127440 }
];

export const quoteVersions = [
  { key: 'v10', version: 'V1.0', changedAt: '2025/05/24 14:20', owner: '山田 太郎', change: '初回概算作成', status: '履歴' },
  { key: 'v11', version: 'V1.1', changedAt: '2025/05/25 09:30', owner: '山田 太郎', change: '数量 16,200 部を追加', status: '現行' },
  { key: 'v20', version: 'V2.0', changedAt: '2025/05/26 10:24', owner: '佐藤 花子', change: '顧客条件変更案として複製', status: '作成中' }
];

export const estimateTimeline = [
  { actor: '営業', time: '2025/05/24 14:20', action: '基本情報と商品仕様を登録', color: 'green' },
  { actor: '見積担当', time: '2025/05/25 09:30', action: '数量別単価を更新', color: 'green' },
  { actor: '営業', time: '2025/05/26 10:24', action: '概算見積書を顧客へメール送信', color: 'blue' }
];

export const customerFeedbackOptions = [
  { label: '確認してサンプル作成へ', value: 'sample', description: '営業が顧客確認を登録し、校正依頼へ進めます' },
  { label: '数量/条件変更', value: 'change', description: '前回概算を複製し、数量・条件を調整して再見積' },
  { label: '拒否/保留', value: 'lost', description: '引合をクローズし、失注または保留理由を記録' }
];
