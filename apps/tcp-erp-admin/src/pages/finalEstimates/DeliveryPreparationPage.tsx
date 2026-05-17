import { DownloadOutlined } from '@ant-design/icons';
import type { ProductionDeliveryAddress, ProductionDeliveryPackage, ProductionSkuItem } from '@tcp/api-client';
import { Alert, Button, Card, Empty, Input, Select, Space, Table, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

type DeliveryDocumentKind = 'sample' | 'mass';

type DeliveryDocumentRow = {
  itemName: string;
  quantity: string;
  remark: string;
};

type DeliveryDocumentDraft = {
  key: string;
  kind: DeliveryDocumentKind;
  title: string;
  addressLabel: string;
  deliveryDate: string;
  recipientCompany: string;
  recipientDepartment: string;
  senderCompany: string;
  senderPostalAddress: string;
  senderBuilding: string;
  senderTelFax: string;
  message: string;
  rows: DeliveryDocumentRow[];
  confirmed: boolean;
  confirmedAt?: string;
  deliveryAddressId?: number;
};

function todayText() {
  return new Date().toISOString().slice(0, 10);
}

function n(value?: number) {
  return value ?? 0;
}

const deliveryEditableStatuses = new Set([
  'DRAFT',
  'WAITING_PLATE_RELEASE',
  'PLATE_RELEASED_BOM_LOCKED',
  'WAITING_PRODUCTION_ORDER',
  'PRODUCTION_INSTRUCTION_SENT',
  'FACTORY_NOTIFIED',
  'PRODUCTION_IN_PROGRESS'
]);

function canEditDeliveryPreparation(data?: ProductionDeliveryPackage) {
  return Boolean(data && (deliveryEditableStatuses.has(data.caseStatus) || deliveryEditableStatuses.has(data.packageStatus)));
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatJapaneseDate(value?: string) {
  const dateText = value || todayText();
  const [year, month, day] = dateText.split('-').map((part) => Number(part));
  if (!year || !month || !day) return dateText;
  return `${year}年${month}月${day}日`;
}

function formatDateTime(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function receivingAddressKey(address: ProductionDeliveryAddress) {
  return [
    address.recipientCompany,
    address.recipientDepartment,
    address.recipientName,
    address.postalCode,
    address.address,
    address.phone
  ].map((value) => value?.trim() ?? '').join('|');
}

function receivingAddressLabel(address: ProductionDeliveryAddress, fallback: string) {
  const recipient = [address.recipientCompany, address.recipientDepartment || address.recipientName].filter(Boolean).join(' / ');
  const place = [address.postalCode, address.address].filter(Boolean).join(' ');
  return [recipient || fallback, place].filter(Boolean).join(' ｜ ');
}

function itemName(packageData: ProductionDeliveryPackage, row: ProductionSkuItem) {
  return [packageData.productName, row.patternName || row.productName || row.skuCode || ''].filter(Boolean).join('　');
}

function baseDocument(packageData: ProductionDeliveryPackage, address?: ProductionDeliveryAddress): Omit<DeliveryDocumentDraft, 'key' | 'kind' | 'title' | 'addressLabel' | 'rows' | 'confirmed'> {
  return {
    deliveryDate: address?.deliveryStartDate ?? todayText(),
    recipientCompany: address?.recipientCompany || packageData.customerName || '',
    recipientDepartment: address?.recipientDepartment || address?.recipientName || '',
    senderCompany: '(株) ティー・シー・ピー',
    senderPostalAddress: '〒101-0021 東京都千代田区外神田6-1-8',
    senderBuilding: '思い出ビル4階',
    senderTelFax: 'TEL: 03-5807-7833 / FAX: 03-5807-7830',
    message: '下記のとおり納品いたしました',
    deliveryAddressId: address && address.addressId > 0 ? address.addressId : undefined
  };
}

function defaultDocuments(packageData: ProductionDeliveryPackage): DeliveryDocumentDraft[] {
  const skuRows = packageData.skuItems.filter((row) => !row.excludedFromProduction);
  const massAddress = packageData.addresses.find((address) => address.addressType === 'MASS_PRODUCTION') ?? packageData.addresses[0];
  const massDoc: DeliveryDocumentDraft = {
    ...baseDocument(packageData, massAddress),
    key: 'mass',
    kind: 'mass',
    title: '量産納品書',
    addressLabel: massAddress ? receivingAddressLabel(massAddress, '量産受領住所') : '量産受領住所',
    rows: skuRows.map((row) => ({
      itemName: itemName(packageData, row),
      quantity: n(row.massProductionQuantity) ? String(n(row.massProductionQuantity)) : '',
      remark: ''
    })),
    confirmed: false
  };
  return [massDoc];
}

function withConfirmations(packageData: ProductionDeliveryPackage, drafts: DeliveryDocumentDraft[]) {
  const confirmations = new Map((packageData.deliveryDocumentConfirmations ?? []).map((item) => [item.documentKey, item]));
  return drafts.map((draft) => {
    const confirmation = confirmations.get(draft.key);
    if (!confirmation) return draft;
    return {
      ...draft,
      title: confirmation.documentTitle ?? draft.title,
      deliveryDate: confirmation.deliveryDate ?? draft.deliveryDate,
      confirmed: confirmation.status === 'CONFIRMED',
      confirmedAt: confirmation.confirmedAt,
      deliveryAddressId: confirmation.deliveryAddressId ?? draft.deliveryAddressId
    };
  });
}

function rowsHtml(rows: DeliveryDocumentRow[]) {
  const outputRows = [...rows];
  while (outputRows.length < 16) outputRows.push({ itemName: '', quantity: '', remark: '' });
  return outputRows.map((row) => `
    <tr>
      <td>${escapeHtml(row.itemName)}</td>
      <td>${escapeHtml(row.quantity)}</td>
      <td>${escapeHtml(row.remark)}</td>
    </tr>
  `).join('');
}

function deliveryDocumentPageHtml(draft: DeliveryDocumentDraft) {
  return `
    <section class="delivery-note-page">
      <div class="delivery-note-header">
        <div>
          <div class="delivery-note-title">納品書</div>
          <div class="delivery-note-recipient">
            <div class="company">${escapeHtml(draft.recipientCompany)}</div>
            <div class="department">${escapeHtml(draft.recipientDepartment)}</div>
          </div>
        </div>
        <div>
          <div class="delivery-note-date">${escapeHtml(formatJapaneseDate(draft.deliveryDate))}</div>
          <div class="delivery-note-sender">
            <div>${escapeHtml(draft.senderCompany)}</div>
            <div>${escapeHtml(draft.senderPostalAddress)}</div>
            <div>${escapeHtml(draft.senderBuilding)}</div>
            <div>${escapeHtml(draft.senderTelFax)}</div>
          </div>
        </div>
      </div>
      <div class="delivery-note-message">${escapeHtml(draft.message)}</div>
      <table class="delivery-note-table">
        <thead><tr><th>品名</th><th>数量</th><th>備考</th></tr></thead>
        <tbody>${rowsHtml(draft.rows)}</tbody>
      </table>
    </section>`;
}

function deliveryDocumentHtml(packageData: ProductionDeliveryPackage, drafts: DeliveryDocumentDraft[]) {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(packageData.caseNo)} 納品書</title>
  <style>
    @page { size: A4 portrait; margin: 7mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #000; font-family: Arial, "Noto Sans CJK JP", "Noto Sans CJK SC", sans-serif; }
    .delivery-note-page { width: 196mm; min-height: 283mm; padding: 0; background: #fff; page-break-after: always; }
    .delivery-note-page:last-child { page-break-after: auto; }
    .delivery-note-header { display: grid; grid-template-columns: 1fr 74mm; column-gap: 8mm; min-height: 92mm; border-bottom: 1.4pt solid #000; }
    .delivery-note-title { font-size: 34pt; font-weight: 800; line-height: 1; }
    .delivery-note-date { font-size: 16pt; text-align: right; padding-top: 7mm; }
    .delivery-note-recipient { align-self: end; padding: 0 0 22mm 8mm; text-align: center; }
    .delivery-note-recipient .company { font-size: 18pt; margin-bottom: 9mm; }
    .delivery-note-recipient .department { border-bottom: 2pt double #000; display: inline-block; font-size: 15pt; padding: 0 8mm 1mm; }
    .delivery-note-sender { align-self: end; padding-bottom: 14mm; text-align: right; font-size: 12pt; line-height: 1.75; }
    .delivery-note-message { font-size: 16pt; margin: -14mm 0 16mm 18mm; }
    .delivery-note-table { border-collapse: collapse; table-layout: fixed; width: 100%; font-size: 15pt; }
    .delivery-note-table th, .delivery-note-table td { border: 1.1pt solid #000; height: 11.2mm; padding: 1.4mm 2mm; vertical-align: middle; }
    .delivery-note-table th { font-size: 15pt; font-weight: 500; text-align: center; }
    .delivery-note-table td:nth-child(1) { width: 63%; }
    .delivery-note-table td:nth-child(2), .delivery-note-table th:nth-child(2) { width: 16%; text-align: center; }
    .delivery-note-table td:nth-child(3), .delivery-note-table th:nth-child(3) { width: 21%; }
  </style>
</head>
<body>${drafts.map((draft) => deliveryDocumentPageHtml(draft)).join('')}</body>
</html>`;
}

function downloadHtml(fileName: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function paddedRows(rows: DeliveryDocumentRow[]) {
  const outputRows = [...rows];
  while (outputRows.length < 16) outputRows.push({ itemName: '', quantity: '', remark: '' });
  return outputRows;
}

function DeliveryDocumentPreview({ draft }: { draft: DeliveryDocumentDraft }) {
  return (
    <div style={{ overflowX: 'auto', padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f8fafc' }}>
      <div
        style={{
          width: 560,
          minHeight: 792,
          margin: '0 auto',
          padding: 20,
          background: '#fff',
          color: '#000',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
          fontFamily: 'Arial, "Noto Sans CJK JP", "Noto Sans CJK SC", sans-serif'
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', columnGap: 20, minHeight: 258, borderBottom: '2px solid #000' }}>
          <div>
            <div style={{ fontSize: 42, fontWeight: 800, lineHeight: 1 }}>納品書</div>
            <div style={{ marginTop: 110, textAlign: 'center' }}>
              <div style={{ fontSize: 20, marginBottom: 28 }}>{draft.recipientCompany}</div>
              <div style={{ display: 'inline-block', borderBottom: '3px double #000', padding: '0 18px 3px', fontSize: 16 }}>
                {draft.recipientDepartment}
              </div>
            </div>
          </div>
          <div>
            <div style={{ textAlign: 'right', fontSize: 18, paddingTop: 12 }}>{formatJapaneseDate(draft.deliveryDate)}</div>
            <div style={{ marginTop: 90, textAlign: 'right', fontSize: 12, lineHeight: 1.8 }}>
              <div>{draft.senderCompany}</div>
              <div>{draft.senderPostalAddress}</div>
              <div>{draft.senderBuilding}</div>
              <div>{draft.senderTelFax}</div>
            </div>
          </div>
        </div>
        <div style={{ margin: '26px 0 28px 42px', fontSize: 18 }}>{draft.message}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 15 }}>
          <thead>
            <tr>
              <th style={{ border: '1.5px solid #000', height: 28, fontWeight: 500 }}>品名</th>
              <th style={{ border: '1.5px solid #000', height: 28, width: 92, fontWeight: 500 }}>数量</th>
              <th style={{ border: '1.5px solid #000', height: 28, width: 120, fontWeight: 500 }}>備考</th>
            </tr>
          </thead>
          <tbody>
            {paddedRows(draft.rows).map((row, index) => (
              <tr key={`${row.itemName}-${index}`}>
                <td style={{ border: '1.5px solid #000', height: 28, padding: '2px 6px' }}>{row.itemName}</td>
                <td style={{ border: '1.5px solid #000', height: 28, textAlign: 'center' }}>{row.quantity}</td>
                <td style={{ border: '1.5px solid #000', height: 28, padding: '2px 6px' }}>{row.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DeliveryPreparationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [packageData, setPackageData] = useState<ProductionDeliveryPackage>();
  const [documents, setDocuments] = useState<DeliveryDocumentDraft[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      const caseRecord = await platformClient.getCaseByNo(id);
      const loaded = await platformClient.getProductionDeliveryPackage(caseRecord.caseId);
      const drafts = withConfirmations(loaded, defaultDocuments(loaded));
      setPackageData(loaded);
      setDocuments(drafts);
      setSelectedKey(drafts[0]?.key ?? '');
      setLoading(false);
    }
    void load().catch((caught) => {
      setLoading(false);
      message.error(caught instanceof Error ? caught.message : '納品準備データ読み込み失敗しました');
    });
  }, [id]);

  const selected = documents.find((item) => item.key === selectedKey) ?? documents[0];
  const massDocuments = useMemo(() => documents.filter((item) => item.kind === 'mass'), [documents]);
  const allConfirmed = massDocuments.length > 0 && massDocuments.every((item) => item.confirmed);
  const readonly = !canEditDeliveryPreparation(packageData);

  function updateSelected(patch: Partial<DeliveryDocumentDraft>) {
    if (readonly) return;
    setDocuments((current) => current.map((item) => item.key === selected.key ? { ...item, ...patch, confirmed: patch.confirmed ?? false, confirmedAt: patch.confirmedAt } : item));
  }

  function updateRow(index: number, patch: Partial<DeliveryDocumentRow>) {
    if (readonly) return;
    updateSelected({ rows: selected.rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row) });
  }

  async function confirmSelected() {
    if (!packageData || readonly) return;
    const updatedPackage = await platformClient.confirmProductionDeliveryDocument(packageData.packageId, {
      documentKey: selected.key,
      documentKind: selected.kind,
      deliveryAddressId: selected.deliveryAddressId,
      documentTitle: selected.title,
      deliveryDate: selected.deliveryDate
    });
    const confirmedAt = updatedPackage.deliveryDocumentConfirmations.find((item) => item.documentKey === selected.key)?.confirmedAt;
    const nextDocuments = documents.map((item) => item.key === selected.key ? { ...item, confirmed: true, confirmedAt } : item);
    setDocuments(nextDocuments);
    if (nextDocuments.filter((item) => item.kind === 'mass').every((item) => item.confirmed)) {
      const updated = await platformClient.updateProductionDeliveryPackageStatus(packageData.packageId, 'PRODUCTION_COMPLETED');
      setPackageData(updated);
      message.success('量産納品書を確認し、生産完了にしました');
    }
  }

  function downloadCurrent() {
    if (!packageData || !selected?.confirmed) return;
    downloadHtml(`${packageData.caseNo}-${selected.title}.html`, deliveryDocumentHtml(packageData, [selected]));
  }

  function downloadAll() {
    if (!packageData || !allConfirmed) return;
    downloadHtml(`${packageData.caseNo}-量産納品書.html`, deliveryDocumentHtml(packageData, massDocuments));
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="納品準備" breadcrumb={['QuoteFlow', '生産・仕入管理', '納品準備']} />
        <Alert type="info" showIcon title="読み込み中" />
      </div>
    );
  }

  if (!packageData || !selected) {
    return (
      <div className="page">
        <PageHeader title="納品準備" breadcrumb={['QuoteFlow', '生産・仕入管理', '納品準備']} />
        <Empty description="納品書データがありません" />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="納品準備"
        breadcrumb={['QuoteFlow', '生産・仕入管理', '納品準備']}
        actions={<Button onClick={() => navigate(`/production/${encodeURIComponent(packageData.caseNo)}/instruction`)}>生産連絡へ戻る</Button>}
      />
      <Card className="qf-card" title="納品書準備">
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Space wrap>
            <Tag color="blue">量産納品書 {massDocuments.length} 件</Tag>
            <span style={{ color: '#64748b', fontWeight: 600 }}>納品書</span>
            <Select
              style={{ minWidth: 320 }}
              value={selected.key}
              onChange={setSelectedKey}
              options={massDocuments.map((item, index) => ({
                value: item.key,
                label: `${index + 1}. ${item.title} / ${item.addressLabel}`
              }))}
            />
            {selected.confirmed ? <Tag color="green">確認済み</Tag> : <Tag color="orange">確認待ち</Tag>}
            <span style={{ color: '#64748b', fontWeight: 600 }}>
              確認日時：{formatDateTime(selected.confirmedAt)}
            </span>
          </Space>

          <div className="production-contact-form-grid">
            <label><span>納品書名称</span><Input disabled={readonly} value={selected.title} onChange={(event) => updateSelected({ title: event.target.value })} /></label>
            <label><span>納品日付</span><Input disabled={readonly} type="date" value={selected.deliveryDate} onChange={(event) => updateSelected({ deliveryDate: event.target.value })} /></label>
            <label><span>量産納品書確認日時</span><Input value={formatDateTime(selected.confirmedAt)} disabled /></label>
            <label><span>納品住所</span><Input value={selected.addressLabel} disabled /></label>
            <label><span>受取会社</span><Input disabled={readonly} value={selected.recipientCompany} onChange={(event) => updateSelected({ recipientCompany: event.target.value })} /></label>
            <label><span>受取部門 / 担当</span><Input disabled={readonly} value={selected.recipientDepartment} onChange={(event) => updateSelected({ recipientDepartment: event.target.value })} /></label>
            <label><span>発送元会社</span><Input disabled={readonly} value={selected.senderCompany} onChange={(event) => updateSelected({ senderCompany: event.target.value })} /></label>
            <label><span>発送元住所</span><Input disabled={readonly} value={selected.senderPostalAddress} onChange={(event) => updateSelected({ senderPostalAddress: event.target.value })} /></label>
            <label><span>発送元フロア</span><Input disabled={readonly} value={selected.senderBuilding} onChange={(event) => updateSelected({ senderBuilding: event.target.value })} /></label>
            <label><span>TEL / FAX</span><Input disabled={readonly} value={selected.senderTelFax} onChange={(event) => updateSelected({ senderTelFax: event.target.value })} /></label>
            <label className="production-contact-wide-field"><span>本文</span><Input.TextArea disabled={readonly} rows={2} value={selected.message} onChange={(event) => updateSelected({ message: event.target.value })} /></label>
          </div>

          <Table
            rowKey={(_, index) => String(index ?? 0)}
            size="small"
            pagination={false}
            dataSource={selected.rows}
            columns={[
              { title: '品名', dataIndex: 'itemName', render: (value, _row, index) => <Input disabled={readonly} value={value} onChange={(event) => updateRow(index, { itemName: event.target.value })} /> },
              { title: '数量', dataIndex: 'quantity', width: 160, render: (value, _row, index) => <Input disabled={readonly} value={value} onChange={(event) => updateRow(index, { quantity: event.target.value })} /> },
              { title: '備考', dataIndex: 'remark', width: 220, render: (value, _row, index) => <Input disabled={readonly} value={value} onChange={(event) => updateRow(index, { remark: event.target.value })} /> }
            ]}
          />

          <Card size="small" title="納品書プレビュー">
            <DeliveryDocumentPreview draft={selected} />
          </Card>

          <Space wrap>
            <Button type="primary" disabled={readonly} onClick={() => void confirmSelected()}>内容確認済みにする</Button>
            <Button icon={<DownloadOutlined />} disabled={!selected.confirmed} onClick={downloadCurrent}>ダウンロード現行納品書</Button>
            <Button icon={<DownloadOutlined />} disabled={!allConfirmed} onClick={downloadAll}>量産納品書を一括ダウンロード</Button>
          </Space>
          {!allConfirmed && <Alert type="warning" showIcon title="すべての量産納品書を確認済みにすると、一括ダウンロードできます。" />}
          {readonly && <Alert type="info" showIcon title="現在の状態では納品書の閲覧のみ可能で、再編集はできません。" />}
        </Space>
      </Card>
    </div>
  );
}
