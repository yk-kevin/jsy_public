export type Proof = {
  id: string;
  caseId: string;
  customer: string;
  product: string;
  round: string;
  dueDate: string;
  status: string;
  salesOwner: string;
  prepressOwner: string;
  factory: string;
  updatedAt: string;
};

export const proofs: Proof[] = [
  {
    id: 'PR-2025-00128',
    caseId: 'QF-2025-00568',
    customer: '株式会社山田商事',
    product: 'A4チラシ',
    round: '第2回',
    dueDate: '2025/06/02',
    status: '制版依頼済み',
    salesOwner: '山田 太郎',
    prepressOwner: '田中 健',
    factory: '東京第一工場',
    updatedAt: '2025/05/26'
  },
  {
    id: 'PR-2025-00127',
    caseId: 'QF-2025-00567',
    customer: '株式会社鈴木製作所',
    product: '中綴じ冊子',
    round: '第1回',
    dueDate: '2025/06/04',
    status: '工場製作中',
    salesOwner: '佐藤 花子',
    prepressOwner: '田中 健',
    factory: '外包・横浜印刷',
    updatedAt: '2025/05/25'
  }
];

export const proofFiles = [
  '入稿データ_ai.zip',
  'デザイン指示書.pdf',
  '参考イメージ.jpg'
];

export const proofHistory = [
  { key: 1, round: '第1回', reason: '初回校正', author: '山田 太郎', updatedAt: '2025/05/20', status: '完了', note: '色味確認済み' },
  { key: 2, round: '第2回', reason: '色調整後の再校正', author: '山田 太郎', updatedAt: '2025/05/26', status: '制版依頼済み', note: '青を5%抑える' }
];

export const sortingRows = [
  { key: 'customer', destination: '顧客向け', quantity: 3, method: 'ヤマト便', status: '出荷待ち' },
  { key: 'sales', destination: '営業保管', quantity: 1, method: '社内保管', status: '受入済み' },
  { key: 'internal', destination: '社内確認', quantity: 2, method: '社内便', status: '仕分け済み' },
  { key: 'other', destination: 'その他部門', quantity: 1, method: '手渡し', status: '未着手' }
];

export const proofHandoffFiles = [
  { key: 'pdf', name: 'PDF校正データ', file: 'PR-2025-00128_proof_v2.pdf', owner: '制版', status: '準備済み' },
  { key: 'plate', name: '制版ファイル', file: 'plate_PR-2025-00128.zip', owner: '制版', status: '準備済み' },
  { key: 'production', name: '生産用ファイル', file: 'production_pack_PR-2025-00128.zip', owner: '制版', status: '確認中' }
];

export const proofTimeline = [
  { actor: '営業', time: '2025/05/26 09:00', action: 'サンプル条件を登録', color: 'green' },
  { actor: '制版', time: '2025/05/26 11:20', action: 'PDF校正データを補足', color: 'blue' },
  { actor: '工場', time: '未共有', action: '工場製作待ち', color: 'gray' }
];

export const receivingTimeline = [
  { actor: '工場', time: '2025/06/02 13:00', action: '校正品完了を連絡', color: 'green' },
  { actor: '物流', time: '2025/06/02 16:30', action: '営業宛に発送', color: 'green' },
  { actor: '営業', time: '2025/06/03 10:15', action: '受入・外観確認', color: 'blue' }
];

export const sampleFeedbackOptions = [
  { label: 'OK', value: 'ok', description: 'サンプル OK。下版・生産連絡へ進めます' },
  { label: '一部不満', value: 'partial', description: '不満理由を記録し、営業が再校正要否を判断' },
  { label: '再校正', value: 'reproof', description: '校正依頼書に戻って次回校正を作成' }
];
