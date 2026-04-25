import { CheckCircle, Download, MessageSquare, Upload } from 'lucide-react';
import { AppShell, Button } from '@tcp/ui';

const steps = [
  ['报价确认', CheckCircle],
  ['入稿上传', Upload],
  ['校正确认', MessageSquare],
  ['文件下载', Download]
] as const;

export function App() {
  return (
    <AppShell eyebrow="客户轻门户" title="报价确认">
      <section className="portal-layout">
        <div className="quote-summary">
          <p className="eyebrow">Quote No. Q-2026-0001</p>
          <h2>Acrylic stand / 1,000 pcs</h2>
          <dl>
            <div>
              <dt>客户</dt>
              <dd>Tokyo Character Planning</dd>
            </div>
            <div>
              <dt>报价金额</dt>
              <dd>JPY 480,000</dd>
            </div>
            <div>
              <dt>回答期限</dt>
              <dd>2026-05-10</dd>
            </div>
          </dl>
          <div className="action-row">
            <Button>確認する</Button>
            <Button variant="secondary">変更を依頼</Button>
          </div>
        </div>
        <aside className="step-list" aria-label="Portal steps">
          {steps.map(([label, Icon]) => (
            <div key={label} className="step-item">
              <Icon size={18} />
              <span>{label}</span>
            </div>
          ))}
        </aside>
      </section>
    </AppShell>
  );
}
