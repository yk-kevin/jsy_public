import { ClipboardList, FileSpreadsheet, Gauge, Settings, Truck } from 'lucide-react';
import { AppShell, Button, StatusBadge } from '@tcp/ui';

const menu = [
  ['工作台', Gauge],
  ['案件中心', ClipboardList],
  ['見積・原価中心', FileSpreadsheet],
  ['納品・仕入中心', Truck],
  ['系统管理', Settings]
] as const;

const cases = [
  { caseNo: 'CASE-001001', customerName: 'Tokyo Character Planning', productName: 'Acrylic stand', status: 'INQUIRY_DRAFT' as const },
  { caseNo: 'CASE-001002', customerName: 'Osaka Retail Co.', productName: 'Trading card case', status: 'WAITING_ESTIMATE' as const },
  { caseNo: 'CASE-001003', customerName: 'Nagoya Event Studio', productName: 'Key holder', status: 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION' as const }
];

export function App() {
  return (
    <AppShell
      eyebrow="内部 ERP 管理端"
      title="TCP ERP"
      actions={<Button>新建案件</Button>}
    >
      <div className="workspace">
        <nav className="side-nav" aria-label="Main menu">
          {menu.map(([label, Icon]) => (
            <button key={label} className="nav-item">
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <section className="content-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Phase 1</p>
              <h2>案件到报价</h2>
            </div>
            <Button variant="secondary">OpenAPI 契约</Button>
          </div>
          <div className="metric-grid">
            <div>
              <span>待规格录入</span>
              <strong>8</strong>
            </div>
            <div>
              <span>待概算核价</span>
              <strong>5</strong>
            </div>
            <div>
              <span>客户确认中</span>
              <strong>3</strong>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>案件</th>
                <th>客户</th>
                <th>商品</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((item) => (
                <tr key={item.caseNo}>
                  <td>{item.caseNo}</td>
                  <td>{item.customerName}</td>
                  <td>{item.productName}</td>
                  <td><StatusBadge status={item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AppShell>
  );
}
