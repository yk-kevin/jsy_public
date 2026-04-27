export const finalEstimate = {
  caseId: 'QF-2025-00568',
  customer: '株式会社山田商事',
  product: 'A4チラシ',
  route: '自社工場',
  shippingDate: '2025/06/18',
  status: '最終見積待ち',
  quantity: 10800,
  unitPrice: 11.8,
  subtotal: 127440,
  tax: 12744,
  total: 140184
};

export const workflow = [
  '下版',
  '生産連絡',
  '生産',
  '出荷',
  '入荷',
  '最終見積',
  '顧客発注書受領',
  '売上データ取込'
];

export const importHistory = [
  { key: 'a1', type: '仕入', no: 'PU-2025-00921', status: '取込済み', importedAt: '2025/06/19 09:30', user: '鈴木 一郎' },
  { key: 'a2', type: '売上', no: 'SL-2025-00318', status: '未取込', importedAt: '-', user: '-' }
];

export const productionAssets = [
  { key: 'spec', name: '仕様書', version: 'v2.0', owner: '制版', status: '準備済み' },
  { key: 'po', name: '工場発注書', version: 'v1.0', owner: '営業', status: '準備中' },
  { key: 'plate', name: '制版ファイル', version: 'v2.0', owner: '制版', status: '準備済み' },
  { key: 'bom', name: 'BOM', version: 'v1.1', owner: '生産管理', status: '確認待ち' }
];

export const finalQuoteFeedbackOptions = [
  { label: '確認', value: 'confirmed', description: '顧客発注書の受領へ進む' },
  { label: '数量/金額調整', value: 'adjust', description: '最終数量・単価・総額を調整して再送信' },
  { label: '拒否/保留', value: 'hold', description: '案件を保留または关闭理由を登记' }
];

export const completionChecks = [
  { key: 'purchase', name: '仕入側完成', detail: 'アラジン仕入データ取込済み', status: '完了' },
  { key: 'sales', name: '売上側完成', detail: '顧客発注書受領後に売上取込', status: '未完了' }
];

export const finalTimeline = [
  { actor: '制版', time: '2025/06/10 09:00', action: '下版・BOM ロック完了', color: 'green' },
  { actor: '工場', time: '2025/06/18 17:00', action: '生产完了・出荷済み', color: 'green' },
  { actor: '倉庫', time: '2025/06/19 10:00', action: '入荷確認・仕入取込済み', color: 'green' },
  { actor: '営業', time: '2025/06/20 11:00', action: '最終見積を顧客へ送信', color: 'blue' }
];
