export const customers = [
  { key: 'C001', code: 'C001', name: '株式会社山田商事', contact: '山田 一郎', email: 'ichiro@yamada.jp', tel: '03-1234-5678', terms: '月末締め翌月末', owner: '山田 太郎', status: '有効' },
  { key: 'C002', code: 'C002', name: '株式会社鈴木製作所', contact: '鈴木 恵', email: 'megumi@suzuki.jp', tel: '045-222-1111', terms: '都度請求', owner: '佐藤 花子', status: '有効' }
];

export const products = [
  { key: 'P001', code: 'P001', category: '印刷物', name: 'A4チラシ', size: 'A4', material: 'コート紙', print: 'オフセット', process: '断裁', route: '自社工場' },
  { key: 'P002', code: 'P002', category: '冊子', name: '中綴じ冊子', size: 'B5', material: '上質紙', print: 'オンデマンド', process: '中綴じ', route: '外包工場' }
];

export const factories = [
  { key: 'F001', code: 'F001', name: '東京第一工場', type: '自社', contact: '工藤 誠', tel: '03-5555-1000', email: 'factory@tcp.jp', notice: 'システム通知', status: '有効' },
  { key: 'F002', code: 'F002', name: '横浜印刷', type: '外包', contact: '横浜 太一', tel: '045-555-2000', email: 'print@yokohama.jp', notice: 'FAX', status: '有効' },
  { key: 'F003', code: 'F003', name: '深圳協力工場', type: '海外', contact: 'Li Wei', tel: '+86-755-0000', email: 'ops@szfactory.cn', notice: 'メール', status: '確認中' }
];

export const users = [
  { key: 'U001', name: '山田 太郎', department: '営業部', role: '営業', email: 'taro@tcp.jp', status: '有効' },
  { key: 'U002', name: '田中 健', department: '制版部', role: '制版担当', email: 'tanaka@tcp.jp', status: '有効' },
  { key: 'U003', name: '工藤 誠', department: '工場', role: '工場担当', email: 'kudo@tcp.jp', status: '有効' }
];
