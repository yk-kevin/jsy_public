import { DownloadOutlined, InboxOutlined, PrinterOutlined } from '@ant-design/icons';
import type {
  BusinessFile,
  CustomerAddress,
  PlatformFactory,
  ProductionDeliveryAddress,
  ProductionDeliveryDetailItem,
  ProductionDeliveryOverviewKey,
  ProductionDeliveryPackage,
  ProductionDeliveryPlan,
  ProductionSuppliedMaterial,
  ProductionSkuItem
} from '@tcp/api-client';
import { Alert, Button, Card, Collapse, Empty, Form, Input, InputNumber, Modal, Radio, Select, Space, Table, Tabs, Upload, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { loadSession, platformClient } from '../../services/platformClient';

const productionEditableStatuses = new Set([
  'DRAFT',
  'WAITING_PLATE_RELEASE',
  'PLATE_RELEASED_BOM_LOCKED',
  'WAITING_PRODUCTION_ORDER',
  'PRODUCTION_INSTRUCTION_SENT',
  'FACTORY_NOTIFIED',
  'PRODUCTION_IN_PROGRESS'
]);

function productionContactStatus(status?: string) {
  switch (status) {
    case 'PRODUCTION_IN_PROGRESS':
      return '生産中';
    case 'PRODUCTION_COMPLETED':
    case 'SHIPPED':
    case 'RECEIVED':
    case 'WAITING_PURCHASE_POSTING':
    case 'WAITING_FINAL_ESTIMATE':
      return '生産完了';
    case 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK':
    case 'CUSTOMER_ORDER_NOT_RECEIVED':
    case 'SALES_DATA_NOT_IMPORTED':
      return '最終見積';
    case 'POSTED':
    case 'COMPLETED':
      return '計上済み';
    case 'LOST_OR_CANCELLED':
      return '失注/キャンセル';
    default:
      return '下版・生産連絡';
  }
}

function canStartFactoryProduction(data?: ProductionDeliveryPackage) {
  if (!data) return false;
  return productionEditableStatuses.has(data.caseStatus) && data.caseStatus !== 'PRODUCTION_IN_PROGRESS';
}

const deliveryTypeOptions = [
  { value: 'MOVIC_SAMPLE', label: 'Movic サンプル' },
  { value: 'LICENSOR_SAMPLE', label: '版権元サンプル' },
  { value: 'TCP_SAMPLE', label: 'TCP サンプル' },
  { value: 'MASS_PRODUCTION', label: '量産' },
  { value: 'FINAL_CUSTOMER_DELIVERY', label: '最終顧客納品' }
];

const addressTypeOptions = [
  { value: 'MOVIC_SAMPLE', label: 'Movic サンプル' },
  { value: 'LICENSOR_SAMPLE', label: '版権元サンプル' },
  { value: 'TCP_SAMPLE', label: 'TCP サンプル' },
  { value: 'MASS_PRODUCTION', label: '量産' },
  { value: 'FINAL_CUSTOMER', label: '最終顧客' },
  { value: 'CUSTOMER_SAMPLE', label: 'サンプル納品 / 顧客' },
  { value: 'INTERNAL_SAMPLE', label: 'サンプル納品 / 自社部門' }
];

function todayText() {
  return new Date().toISOString().slice(0, 10);
}

function asNumber(value: unknown) {
  return typeof value === 'number' ? value : undefined;
}

function n(value?: number) {
  return value ?? 0;
}

function rowTotal(row: ProductionSkuItem) {
  return n(row.massProductionQuantity) + proofInternalQuantity(row) + proofCustomerQuantity(row);
}

function proofProducedQuantity(row: ProductionSkuItem) {
  return row.proofProducedQuantity ?? proofInternalQuantity(row) + proofCustomerQuantity(row);
}

function proofInternalQuantity(row: ProductionSkuItem) {
  return row.proofInternalDistributionQuantity ?? n(row.sampleTcpQuantity) + n(row.sampleMovicQuantity) + n(row.extraQuantity);
}

function proofCustomerQuantity(row: ProductionSkuItem) {
  return row.proofCustomerSendQuantity ?? n(row.sampleLicensorQuantity);
}

function canEditProductionPackage(data?: ProductionDeliveryPackage) {
  if (!data) return false;
  return productionEditableStatuses.has(data.caseStatus);
}

function normalizePackageData(data: ProductionDeliveryPackage): ProductionDeliveryPackage {
  return {
    ...data,
    releaseType: data.releaseType ?? 'NEW',
    contactFilledDate: data.contactFilledDate ?? todayText(),
    deliveryNoteType: data.deliveryNoteType ?? 'TEMPORARY',
    customCartonLabelRequired: Boolean(data.customCartonLabelRequired),
    specification: data.specification ?? { specificationId: 0, packageId: data.packageId },
    skuItems: Array.isArray(data.skuItems) ? data.skuItems : [],
    route: data.route ?? {
      routeId: 0,
      packageId: data.packageId,
      quotationRequired: false,
      invoiceRequired: false,
      importExportFeeRequired: false,
      materialSupplyRequired: false,
      assemblyRequired: false
    },
    addresses: Array.isArray(data.addresses) ? data.addresses : [],
    deliveryPlans: Array.isArray(data.deliveryPlans) ? data.deliveryPlans : [],
    deliveryOverviewKeys: Array.isArray(data.deliveryOverviewKeys) ? data.deliveryOverviewKeys : [],
    deliveryDetails: Array.isArray(data.deliveryDetails) ? data.deliveryDetails : [],
    customerRequirements: Array.isArray(data.customerRequirements) ? data.customerRequirements : [],
    suppliedMaterials: Array.isArray(data.suppliedMaterials) ? data.suppliedMaterials : [],
    inspectionPlan: data.inspectionPlan ?? { inspectionPlanId: 0, packageId: data.packageId, inspectionRequired: false }
  };
}

function fileColumns() {
  return [
    { title: 'ファイル', dataIndex: 'fileName' },
    { title: '種別', dataIndex: 'fileType' },
    { title: '日時', dataIndex: 'uploadedAt' }
  ];
}

function patchOrCurrent<K extends keyof ProductionDeliveryPackage>(
  values: Partial<ProductionDeliveryPackage>,
  current: ProductionDeliveryPackage,
  key: K
) {
  return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : current[key];
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stickerFileName(value: string) {
  return value.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').slice(0, 80) || 'sticker';
}

function stickerCopiesHtml(input: {
  title: string;
  productName: string;
  styleName: string;
  janCode: string;
  cartonCount: string;
}) {
  const rows = [
    ['标题', input.title],
    ['商品名', input.productName],
    ['種別', input.styleName],
    ['JAN', input.janCode],
    ['箱入数', input.cartonCount || '個']
  ];
  const table = `
    <table class="sticker-label">
      <tbody>
        ${rows.map(([label, value]) => `
          <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
  return Array.from({ length: 4 }, () => table).join('');
}

function stickerDocumentHtml(
  packageData: ProductionDeliveryPackage,
  rows: StickerDraft[]
) {
  const pages = rows.map((row) => `
    <section class="sticker-page">
      <div class="sticker-sheet">
        ${stickerCopiesHtml({
          title: row.title,
          productName: row.productName,
          styleName: row.styleName,
          janCode: row.janCode,
          cartonCount: row.cartonCount
        })}
      </div>
    </section>
  `).join('');
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(packageData.caseNo)} 貼纸</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #000; font-family: Arial, "Noto Sans CJK SC", "Noto Sans JP", sans-serif; }
    .sticker-page { width: 194mm; min-height: 281mm; padding: 0; page-break-after: always; }
    .sticker-page:last-child { page-break-after: auto; }
    .sticker-sheet { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 16mm 8mm; width: 100%; min-height: 260mm; }
    .sticker-label { width: 100%; height: 112mm; border-collapse: collapse; table-layout: fixed; break-inside: avoid; }
    .sticker-label th, .sticker-label td { border: 1.2pt solid #000; text-align: center; vertical-align: middle; line-height: 1.25; }
    .sticker-label th { width: 26%; font-size: 18pt; font-weight: 500; }
    .sticker-label td { width: 74%; font-size: 18pt; white-space: pre-line; overflow-wrap: anywhere; }
    .sticker-label tr:nth-child(1) { height: 18mm; }
    .sticker-label tr:nth-child(2) { height: 32mm; }
    .sticker-label tr:nth-child(3) { height: 24mm; }
    .sticker-label tr:nth-child(4) { height: 20mm; }
    .sticker-label tr:nth-child(5) { height: 28mm; }
    @media screen {
      body { background: #e5e7eb; padding: 16px; }
      .sticker-page { background: #fff; margin: 0 auto 16px; padding: 8mm; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.15); }
    }
  </style>
</head>
<body>${pages}</body>
</html>`;
}

function defectiveStickerCopiesHtml(input: DefectiveStickerDraft) {
  const table = `
    <table class="defective-sticker-label">
      <tbody>
        <tr>
          <th>タイトル</th>
          <td colspan="5">${escapeHtml(input.title)}</td>
        </tr>
        <tr>
          <th>アイテム</th>
          <td colspan="5">${escapeHtml(input.itemName)}</td>
        </tr>
        <tr>
          <th>管理番号</th>
          <td colspan="5" class="defective-management">${escapeHtml(input.managementNo)}</td>
        </tr>
        <tr>
          <th>柄数</th>
          <td>${escapeHtml(input.patternCount)}</td>
          <th>納品</th>
          <td>${escapeHtml(input.deliveryYear)}</td>
          <td>年</td>
          <td>${escapeHtml(input.deliveryMonth)} 月</td>
        </tr>
      </tbody>
    </table>`;
  return Array.from({ length: 4 }, () => table).join('');
}

function defectiveStickerDocumentHtml(
  packageData: ProductionDeliveryPackage,
  input: DefectiveStickerDraft
) {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(packageData.caseNo)} 不良品貼纸</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #000; font-family: Arial, "Noto Sans CJK JP", "Noto Sans CJK SC", sans-serif; }
    .defective-sticker-page { width: 194mm; min-height: 281mm; padding: 0; }
    .defective-sticker-sheet { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(2, 57mm); gap: 18mm 8mm; width: 100%; }
    .defective-sticker-label { width: 100%; height: 57mm; border-collapse: collapse; table-layout: fixed; break-inside: avoid; border: 2pt solid #f00; }
    .defective-sticker-label th, .defective-sticker-label td { border: 1.1pt solid #000; text-align: center; vertical-align: middle; line-height: 1.15; }
    .defective-sticker-label th { width: 20%; background: #f00; color: #000; font-size: 13pt; font-weight: 700; }
    .defective-sticker-label td { font-size: 13pt; overflow-wrap: anywhere; }
    .defective-sticker-label tr:nth-child(1), .defective-sticker-label tr:nth-child(2) { height: 13mm; }
    .defective-sticker-label tr:nth-child(3) { height: 24mm; }
    .defective-sticker-label tr:nth-child(4) { height: 7mm; }
    .defective-sticker-label tr:nth-child(4) th { width: 20%; }
    .defective-management { font-size: 28pt !important; }
    @media screen {
      body { background: #e5e7eb; padding: 16px; }
      .defective-sticker-page { background: #fff; margin: 0 auto; padding: 8mm; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.15); }
    }
  </style>
</head>
<body>
  <section class="defective-sticker-page">
    <div class="defective-sticker-sheet">
      ${defectiveStickerCopiesHtml(input)}
    </div>
  </section>
</body>
</html>`;
}

function formatJapaneseDate(value?: string) {
  const dateText = value || todayText();
  const [year, month, day] = dateText.split('-').map((part) => Number(part));
  if (!year || !month || !day) return dateText;
  return `${year}年${month}月${day}日`;
}

function deliveryNoteRowsHtml(rows: DeliveryNoteRowDraft[]) {
  const displayRows = [...rows];
  while (displayRows.length < 16) {
    displayRows.push({ itemName: '', quantity: '', remark: '' });
  }
  return displayRows.map((row) => `
    <tr>
      <td>${escapeHtml(row.itemName)}</td>
      <td>${escapeHtml(row.quantity)}</td>
      <td>${escapeHtml(row.remark)}</td>
    </tr>
  `).join('');
}

function deliveryNotePageHtml(draft: DeliveryNoteDraft) {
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
      <thead>
        <tr>
          <th>品名</th>
          <th>数量</th>
          <th>備考</th>
        </tr>
      </thead>
      <tbody>
        ${deliveryNoteRowsHtml(draft.rows)}
      </tbody>
    </table>
  </section>`;
}

function deliveryNoteDocumentHtml(
  packageData: ProductionDeliveryPackage,
  input: DeliveryNoteDraft | DeliveryNoteDraft[]
) {
  const drafts = Array.isArray(input) ? input : [input];
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(packageData.caseNo)} ${escapeHtml(drafts[0]?.noteLabel ?? '納品書')}</title>
  <style>
    @page { size: A4 portrait; margin: 7mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #000; font-family: Arial, "Noto Sans CJK JP", "Noto Sans CJK SC", sans-serif; }
    .delivery-note-page { width: 196mm; min-height: 283mm; padding: 0; background: #fff; page-break-after: always; }
    .delivery-note-page:last-child { page-break-after: auto; }
    .delivery-note-header { display: grid; grid-template-columns: 1fr 74mm; column-gap: 8mm; min-height: 92mm; border-bottom: 1.4pt solid #000; }
    .delivery-note-title { font-size: 34pt; font-weight: 800; letter-spacing: 0; line-height: 1; }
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
    @media screen {
      body { background: #e5e7eb; padding: 16px; }
      .delivery-note-page { margin: 0 auto; padding: 7mm; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.15); }
    }
  </style>
</head>
<body>
  ${drafts.map((draft) => deliveryNotePageHtml(draft)).join('')}
</body>
</html>`;
}

function downloadHtmlFile(fileName: string, html: string) {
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

type StickerDraft = {
  title: string;
  productName: string;
  styleName: string;
  janCode: string;
  cartonCount: string;
};

type DefectiveStickerDraft = {
  title: string;
  itemName: string;
  managementNo: string;
  patternCount: string;
  deliveryYear: string;
  deliveryMonth: string;
};

type DeliveryNoteKind = 'sample' | 'mass';

type DeliveryNoteRowDraft = {
  itemName: string;
  quantity: string;
  remark: string;
};

type DeliveryNoteDraft = {
  sourceAddressKey?: string;
  noteLabel: string;
  deliveryDate: string;
  recipientCompany: string;
  recipientDepartment: string;
  senderCompany: string;
  senderPostalAddress: string;
  senderBuilding: string;
  senderTelFax: string;
  message: string;
  rows: DeliveryNoteRowDraft[];
};

function defaultStickerDraft(packageData: ProductionDeliveryPackage, row: ProductionSkuItem): StickerDraft {
  return {
    title: packageData.productName || packageData.caseNo || '',
    productName: packageData.productName || '',
    styleName: row.patternName || row.productName || row.skuCode || '',
    janCode: row.janCode || '',
    cartonCount: row.cartonPackingQuantity ? `${row.cartonPackingQuantity} 個` : ''
  };
}

function defaultDefectiveStickerDraft(packageData: ProductionDeliveryPackage, rows: ProductionSkuItem[]): DefectiveStickerDraft {
  const now = new Date();
  return {
    title: packageData.productName || packageData.caseNo || '',
    itemName: packageData.specification.productType || packageData.productName || '',
    managementNo: packageData.caseNo || '',
    patternCount: String(packageData.specification.patternCount ?? rows.length),
    deliveryYear: String(now.getFullYear()),
    deliveryMonth: String(now.getMonth() + 1)
  };
}

function deliveryAddressForKind(addresses: ProductionDeliveryAddress[], kind: DeliveryNoteKind) {
  if (kind === 'mass') {
    return addresses.find((address) => address.addressType === 'MASS_PRODUCTION') ?? addresses[0];
  }
  return addresses.find((address) => address.addressType !== 'MASS_PRODUCTION') ?? addresses[1] ?? addresses[0];
}

function sampleDeliveryAddresses(addresses: ProductionDeliveryAddress[]) {
  return addresses.filter((address) => address.addressType !== 'MASS_PRODUCTION');
}

function deliveryAddressKey(address: ProductionDeliveryAddress) {
  if (address.addressId > 0) return `address:${address.addressId}`;
  return [
    address.addressType,
    address.recipientCompany,
    address.recipientName,
    address.address,
    address.phone
  ].filter(Boolean).join('|');
}

function defaultDeliveryNoteDraft(
  packageData: ProductionDeliveryPackage,
  rows: ProductionSkuItem[],
  addresses: ProductionDeliveryAddress[],
  kind: DeliveryNoteKind,
  addressOverride?: ProductionDeliveryAddress
): DeliveryNoteDraft {
  const address = addressOverride ?? deliveryAddressForKind(addresses, kind);
  const noteRows = kind === 'sample' && address
    ? [{
        itemName: packageData.productName,
        quantity: address.deliveryQuantity ? String(address.deliveryQuantity) : '',
        remark: '*サンプル分'
      }]
    : rows.map((row) => {
        const styleName = row.patternName || row.productName || row.skuCode || '';
        const quantity = n(row.massProductionQuantity);
        return {
          itemName: [packageData.productName, styleName].filter(Boolean).join('　'),
          quantity: quantity ? String(quantity) : '',
          remark: ''
        };
      });
  return {
    sourceAddressKey: address ? deliveryAddressKey(address) : undefined,
    noteLabel: kind === 'sample' ? 'サンプル納品書' : '量産納品書',
    deliveryDate: address?.deliveryStartDate ?? todayText(),
    recipientCompany: address?.recipientCompany || packageData.customerName || '',
    recipientDepartment: address?.recipientDepartment || address?.recipientName || '',
    senderCompany: '(株) ティー・シー・ピー',
    senderPostalAddress: '〒101-0021 東京都千代田区外神田6-1-8',
    senderBuilding: '思い出ビル4階',
    senderTelFax: 'TEL: 03-5807-7833 / FAX: 03-5807-7830',
    message: '下記のとおり納品いたしました',
    rows: noteRows
  };
}

function defaultSampleDeliveryNoteDrafts(
  packageData: ProductionDeliveryPackage,
  rows: ProductionSkuItem[],
  addresses: ProductionDeliveryAddress[]
) {
  const sampleAddresses = sampleDeliveryAddresses(addresses);
  if (sampleAddresses.length === 0) {
    return [defaultDeliveryNoteDraft(packageData, rows, addresses, 'sample')];
  }
  return sampleAddresses.map((address) => defaultDeliveryNoteDraft(packageData, rows, addresses, 'sample', address));
}

function mergeDeliveryNoteDrafts(current: DeliveryNoteDraft[], next: DeliveryNoteDraft[]) {
  return next.map((draft, index) => {
    const matched = current.find((item) => item.sourceAddressKey && item.sourceAddressKey === draft.sourceAddressKey);
    return matched ?? current[index] ?? draft;
  });
}

function normalizedText(value?: string) {
  return (value ?? '').trim();
}

function sameText(left?: string, right?: string) {
  return normalizedText(left) !== '' && normalizedText(left) === normalizedText(right);
}

function dedupeBusinessFiles(files: BusinessFile[]) {
  const seen = new Set<string>();
  const result: BusinessFile[] = [];
  files.forEach((file) => {
    const key = file.id ? `id:${file.id}` : `${file.bizType}:${file.bizId}:${file.fileName}:${file.uploadedAt ?? ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(file);
    }
  });
  return result;
}

function customerAddressFilesForProductionAddress(
  address: ProductionDeliveryAddress,
  customerAddresses: CustomerAddress[]
) {
  if (address.addressType !== 'MASS_PRODUCTION' || customerAddresses.length === 0) {
    return [];
  }
  const matched =
    customerAddresses.find((customerAddress) =>
      sameText(customerAddress.address, address.address)
      && (!normalizedText(address.postalCode) || sameText(customerAddress.postalCode, address.postalCode))
    )
    ?? customerAddresses.find((customerAddress) => sameText(customerAddress.addressName, address.recipientCompany))
    ?? customerAddresses.find((customerAddress) => customerAddress.isDefaultDelivery)
    ?? customerAddresses[0];
  return matched.files ?? [];
}

export function ProductionInstructionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [packageData, setPackageData] = useState<ProductionDeliveryPackage>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [skuRows, setSkuRows] = useState<ProductionSkuItem[]>([]);
  const [addressRows, setAddressRows] = useState<ProductionDeliveryAddress[]>([]);
  const [customerAddresses, setCustomerAddresses] = useState<CustomerAddress[]>([]);
  const [addressNoteFiles, setAddressNoteFiles] = useState<Record<number, BusinessFile[]>>({});
  const [addressNoteNames, setAddressNoteNames] = useState<Record<number, string>>({});
  const [deliveryOverviewRows, setDeliveryOverviewRows] = useState<ProductionDeliveryOverviewKey[]>([]);
  const [deliveryDetailRows, setDeliveryDetailRows] = useState<ProductionDeliveryDetailItem[]>([]);
  const [suppliedMaterialRows, setSuppliedMaterialRows] = useState<ProductionSuppliedMaterial[]>([]);
  const [stickerMode, setStickerMode] = useState<'standard' | 'defective'>('standard');
  const [stickerDrafts, setStickerDrafts] = useState<Record<number, StickerDraft>>({});
  const [defectiveStickerDraft, setDefectiveStickerDraft] = useState<DefectiveStickerDraft>();
  const [deliveryNoteKind] = useState<DeliveryNoteKind>('mass');
  const [selectedSampleDeliveryNoteIndex, setSelectedSampleDeliveryNoteIndex] = useState(0);
  const [sampleDeliveryNoteDrafts, setSampleDeliveryNoteDrafts] = useState<DeliveryNoteDraft[]>([]);
  const [massDeliveryNoteDraft, setMassDeliveryNoteDraft] = useState<DeliveryNoteDraft>();
  const [designPreviewOpen, setDesignPreviewOpen] = useState(false);
  const [designPreviewTitle, setDesignPreviewTitle] = useState('デザイン資料');
  const [designPreviewFiles, setDesignPreviewFiles] = useState<BusinessFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [headerForm] = Form.useForm();

  async function reload(currentCaseNo = id) {
    if (!currentCaseNo) {
      throw new Error('案件番号が指定されていません。');
    }
    setLoading(true);
    const caseRecord = await platformClient.getCaseByNo(currentCaseNo);
    let loaded = normalizePackageData(await platformClient.getProductionDeliveryPackage(caseRecord.caseId));
    if (loaded.skuItems.length === 0) {
      loaded = normalizePackageData(await platformClient.initializeProductionSkus(loaded.packageId));
    }
    const [loadedFiles, loadedFactories, loadedCustomerAddresses] = await Promise.all([
      platformClient.listBusinessFiles('production_delivery_package', String(loaded.packageId)),
      platformClient.listFactories(),
      caseRecord.customerId ? platformClient.listCustomerDeliveryAddresses(caseRecord.customerId) : Promise.resolve([])
    ]);
    const loadedAddressNotes = Object.fromEntries(await Promise.all(
      loaded.addresses
        .filter((address) => address.addressId > 0)
        .map(async (address) => [
          address.addressId,
          await platformClient.listBusinessFiles('production_delivery_address', String(address.addressId))
        ] as const)
    ));
    setPackageData(loaded);
    setSkuRows(loaded.skuItems);
    setAddressRows(loaded.addresses);
    setCustomerAddresses(Array.isArray(loadedCustomerAddresses) ? loadedCustomerAddresses : []);
    setAddressNoteFiles(loadedAddressNotes);
    setDeliveryOverviewRows(loaded.deliveryOverviewKeys);
    setDeliveryDetailRows(loaded.deliveryDetails);
    setSuppliedMaterialRows(loaded.suppliedMaterials);
    setStickerDrafts((current) => {
      const next = { ...current };
      loaded.skuItems.forEach((row) => {
        if (!next[row.skuItemId]) {
          next[row.skuItemId] = defaultStickerDraft(loaded, row);
        }
      });
      return next;
    });
    setDefectiveStickerDraft((current) => current ?? defaultDefectiveStickerDraft(loaded, loaded.skuItems.filter((row) => !row.excludedFromProduction)));
    setSampleDeliveryNoteDrafts((current) => {
      const next = mergeDeliveryNoteDrafts(
        current,
        defaultSampleDeliveryNoteDrafts(loaded, loaded.skuItems.filter((row) => !row.excludedFromProduction), loaded.addresses)
      );
      setSelectedSampleDeliveryNoteIndex((index) => Math.min(index, Math.max(next.length - 1, 0)));
      return next;
    });
    setMassDeliveryNoteDraft((current) => current ?? defaultDeliveryNoteDraft(loaded, loaded.skuItems.filter((row) => !row.excludedFromProduction), loaded.addresses, 'mass'));
    setFiles(Array.isArray(loadedFiles) ? loadedFiles : []);
    setFactories((Array.isArray(loadedFactories) ? loadedFactories : []).filter((item) => item.status === 'ACTIVE'));
    setLoading(false);
  }

  useEffect(() => {
    void reload().catch((caught) => {
      setLoading(false);
      message.error(caught instanceof Error ? caught.message : '下版・生産連絡の取得に失敗しました');
    });
  }, [id]);

  const readonly = !canEditProductionPackage(packageData);
  const patternCount = packageData?.specification.patternCount ?? skuRows.length;
  const finalProductionTotal = useMemo(() => skuRows.filter((row) => !row.excludedFromProduction).reduce((sum, row) => sum + rowTotal(row), 0), [skuRows]);
  const firstAddress = addressRows[0] ?? packageData?.addresses[0];
  const firstPlan = packageData?.deliveryPlans[0];
  const firstPlanItem = firstPlan?.items[0];
  const salesOwner = loadSession()?.user.displayName ?? '-';
  const packingDiagramFiles = files.filter((file) => file.fileType === 'packing_diagram');
  const typeDetailImages = files.filter((file) => file.fileType === 'type_detail_image');
  const deliveryAddressMaterials = files.filter((file) => file.fileType === 'delivery_address_material');
  const manufacturingOwnerOptions = factories.map((factory) => ({ value: factory.factoryName, label: factory.factoryName }));
  const printableStickerRows = skuRows.filter((row) => !row.excludedFromProduction);

  function updateSku(index: number, patch: Partial<ProductionSkuItem>) {
    setSkuRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function updateAddress(index: number, patch: Partial<ProductionDeliveryAddress>) {
    setAddressRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function addDeliveryAddressRow() {
    setAddressRows((current) => [...current, {
      addressId: 0 - current.length - 1,
      packageId: packageData?.packageId ?? 0,
      addressType: 'MASS_PRODUCTION',
      deliveryStartDate: todayText(),
      deliveryEndDate: todayText()
    }]);
  }

  async function openDesignFiles(record: ProductionSkuItem) {
    setDesignPreviewTitle(`${record.patternName || record.productName || 'スタイル'} / デザイン資料`);
    let loadedFiles: BusinessFile[] = [];
    if (record.sourceSampleItemId) {
      loadedFiles = await platformClient.listBusinessFiles('proof-sample-item', String(record.sourceSampleItemId));
    }
    if (loadedFiles.length === 0 && record.sourceDesignFileId) {
      loadedFiles = [{
        id: record.sourceDesignFileId,
        bizType: 'proof-sample-item',
        bizId: String(record.sourceSampleItemId ?? ''),
        caseId: packageData?.caseId,
        fileType: 'design',
        fileName: `デザイン資料-${record.sourceDesignFileId}`,
        remark: '校正・制版段階から反映'
      }];
    }
    setDesignPreviewFiles(loadedFiles);
    setDesignPreviewOpen(true);
  }

  function updateDeliveryOverview(index: number, patch: Partial<ProductionDeliveryOverviewKey>) {
    setDeliveryOverviewRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function updateDeliveryDetail(index: number, patch: Partial<ProductionDeliveryDetailItem>) {
    setDeliveryDetailRows((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function updateSuppliedMaterial(index: number, patch: Partial<ProductionSuppliedMaterial>) {
    setSuppliedMaterialRows((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const consumed = patch.consumedQuantity ?? item.consumedQuantity ?? 0;
      const formal = patch.formalRequiredQuantity ?? item.formalRequiredQuantity ?? 0;
      return { ...item, ...patch, totalQuantity: consumed + formal };
    }));
  }

  async function uploadProductionFile(file: File, fileType: string) {
    if (!packageData) return false;
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'production_delivery_package',
      bizId: String(packageData.packageId),
      caseId: packageData.caseId,
      fileType
    });
    setFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function uploadAddressNote(file: File, address: ProductionDeliveryAddress) {
    if (!packageData || address.addressId <= 0) return false;
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'production_delivery_address',
      bizId: String(address.addressId),
      caseId: packageData.caseId,
      fileType: 'delivery_address_note',
      remark: addressNoteNames[address.addressId] || file.name
    });
    setAddressNoteFiles((current) => ({
      ...current,
      [address.addressId]: [uploaded, ...(current[address.addressId] ?? [])]
    }));
    setAddressNoteNames((current) => ({ ...current, [address.addressId]: '' }));
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function saveContact(values: Partial<ProductionDeliveryPackage>) {
    if (!packageData) return;
    const updated = normalizePackageData(await platformClient.updateProductionDeliveryPackage(packageData.packageId, {
      customerOrderNo: patchOrCurrent(values, packageData, 'customerOrderNo'),
      productionNote: patchOrCurrent(values, packageData, 'productionNote'),
      deliveryNote: patchOrCurrent(values, packageData, 'deliveryNote'),
      deliveryAddressText: patchOrCurrent(values, packageData, 'deliveryAddressText'),
      releaseType: patchOrCurrent(values, packageData, 'releaseType'),
      contactFilledDate: patchOrCurrent(values, packageData, 'contactFilledDate'),
      manufacturingOwner: patchOrCurrent(values, packageData, 'manufacturingOwner'),
      colorPrintInstruction: patchOrCurrent(values, packageData, 'colorPrintInstruction'),
      contactRemark: patchOrCurrent(values, packageData, 'contactRemark'),
      bundleCount: patchOrCurrent(values, packageData, 'bundleCount'),
      cartonInnerCount: patchOrCurrent(values, packageData, 'cartonInnerCount'),
      deliveryNoteType: patchOrCurrent(values, packageData, 'deliveryNoteType'),
      customCartonLabelRequired: patchOrCurrent(values, packageData, 'customCartonLabelRequired'),
      packingInstruction: patchOrCurrent(values, packageData, 'packingInstruction'),
      typeDetailText: patchOrCurrent(values, packageData, 'typeDetailText')
    }));
    setPackageData(updated);
    message.success('下版・生産連絡を保存しました');
  }

  async function saveTextFields(values: Pick<ProductionDeliveryPackage, 'colorPrintInstruction' | 'contactRemark'>) {
    if (!packageData) return;
    const updated = normalizePackageData(await platformClient.updateProductionDeliveryPackage(packageData.packageId, {
      customerOrderNo: packageData.customerOrderNo,
      productionNote: packageData.productionNote,
      deliveryNote: packageData.deliveryNote,
      deliveryAddressText: packageData.deliveryAddressText,
      releaseType: packageData.releaseType,
      contactFilledDate: packageData.contactFilledDate,
      manufacturingOwner: packageData.manufacturingOwner,
      colorPrintInstruction: values.colorPrintInstruction ?? packageData.colorPrintInstruction,
      contactRemark: values.contactRemark ?? packageData.contactRemark,
      bundleCount: packageData.bundleCount,
      cartonInnerCount: packageData.cartonInnerCount,
      deliveryNoteType: packageData.deliveryNoteType,
      customCartonLabelRequired: packageData.customCartonLabelRequired,
      packingInstruction: packageData.packingInstruction,
      typeDetailText: packageData.typeDetailText
    }));
    setPackageData(updated);
    message.success('保存しました');
  }

  async function savePacking(values: Partial<ProductionDeliveryPackage>) {
    if (!packageData) return;
    await saveContact({
      ...packageData,
      bundleCount: values.bundleCount,
      cartonInnerCount: values.cartonInnerCount,
      deliveryNoteType: values.deliveryNoteType,
      customCartonLabelRequired: values.customCartonLabelRequired,
      packingInstruction: values.packingInstruction
    });
  }

  async function saveSkuRows() {
    if (!packageData) return;
    const payload = skuRows.map((item) => {
      const normalized = { ...item, manufacturingTotalQuantity: rowTotal(item) };
      if (item.skuItemId < 0) {
        const { skuItemId: _skuItemId, ...rest } = normalized;
        return rest;
      }
      return normalized;
    });
    const updated = normalizePackageData(await platformClient.saveProductionSkuItems(packageData.packageId, payload));
    setPackageData(updated);
    setSkuRows(updated.skuItems);
    message.success('柄別内訳を保存しました');
  }

  async function saveSuppliedMaterials() {
    if (!packageData) return;
    const updated = normalizePackageData(await platformClient.saveProductionSuppliedMaterials(packageData.packageId, suppliedMaterialRows.map((item) => ({
      sourceSuppliedMaterialId: item.sourceSuppliedMaterialId,
      formalRequiredQuantity: item.formalRequiredQuantity,
      remark: item.remark
    }))));
    setPackageData(updated);
    setSuppliedMaterialRows(updated.suppliedMaterials);
    message.success('支給資材を保存しました');
  }

  async function saveDeliveryAddress(values?: { deliveryAddressText?: string }) {
    if (!packageData) return;
    const updated = normalizePackageData(await platformClient.saveProductionDeliveryDetails(packageData.packageId, {
      deliveryAddressText: values?.deliveryAddressText ?? packageData.deliveryAddressText,
      overviewKeys: deliveryOverviewRows,
      details: deliveryDetailRows
    }));
    setPackageData(updated);
    setDeliveryOverviewRows(updated.deliveryOverviewKeys);
    setDeliveryDetailRows(updated.deliveryDetails);
    message.success('納品住所を保存しました');
  }

  async function saveDeliveryAddressList() {
    if (!packageData) return;
    const payload = addressRows.map((item, index) => {
      const normalized = {
        ...item,
        desiredDeliveryDate: item.deliveryStartDate ?? item.desiredDeliveryDate ?? todayText(),
        deliveryStartDate: item.deliveryStartDate ?? todayText(),
        deliveryEndDate: item.deliveryEndDate ?? item.deliveryStartDate ?? todayText(),
        deliveryQuantity: index === 0 ? item.deliveryQuantity ?? finalProductionTotal : item.deliveryQuantity
      };
      if (item.addressId < 0) {
        const { addressId: _addressId, sourceStockMovementId: _sourceStockMovementId, ...rest } = normalized;
        return rest;
      }
      return normalized;
    });
    const updated = normalizePackageData(await platformClient.saveProductionDeliveryAddresses(packageData.packageId, payload));
    setPackageData(updated);
    setAddressRows(updated.addresses);
    const loadedAddressNotes = Object.fromEntries(await Promise.all(
      updated.addresses
        .filter((address) => address.addressId > 0)
        .map(async (address) => [
          address.addressId,
          addressNoteFiles[address.addressId] ?? (await platformClient.listBusinessFiles('production_delivery_address', String(address.addressId)))
        ] as const)
    ));
    setAddressNoteFiles(loadedAddressNotes);
    message.success('納品住所を保存しました');
  }

  async function saveAddressRow(values: Partial<ProductionDeliveryAddress>) {
    if (!packageData) return;
    const address = { ...values, addressId: firstAddress?.addressId };
    const updated = normalizePackageData(await platformClient.saveProductionDeliveryAddresses(packageData.packageId, [address]));
    setPackageData(updated);
    message.success('住所を保存しました');
  }

  async function saveDeliveryPlan(values: {
    deliveryType: string;
    deliveryAddressId?: number;
    desiredDeliveryDate?: string;
    plannedShipDate?: string;
    plannedArrivalDate?: string;
    skuItemId?: number;
    quantity?: number;
    cartonCount?: number;
  }) {
    if (!packageData) return;
    const plan: Partial<ProductionDeliveryPlan> = {
      deliveryType: values.deliveryType,
      deliveryAddressId: values.deliveryAddressId,
      desiredDeliveryDate: values.desiredDeliveryDate,
      plannedShipDate: values.plannedShipDate,
      plannedArrivalDate: values.plannedArrivalDate,
      status: 'PLANNED',
      items: values.skuItemId && values.quantity ? [{
        deliveryPlanItemId: firstPlanItem?.deliveryPlanItemId ?? 0,
        deliveryPlanId: firstPlan?.deliveryPlanId ?? 0,
        skuItemId: values.skuItemId,
        quantity: values.quantity,
        cartonCount: values.cartonCount,
        labelRequired: true,
        overQuantityConfirmed: false
      }] : []
    };
    const updated = normalizePackageData(await platformClient.saveProductionDeliveryPlans(packageData.packageId, [plan]));
    setPackageData(updated);
    message.success('納品日付明細を保存しました');
  }

  function stickerDraft(row: ProductionSkuItem) {
    if (!packageData) {
      return {
        title: '',
        productName: '',
        styleName: row.patternName || row.productName || row.skuCode || '',
        janCode: row.janCode || '',
        cartonCount: row.cartonPackingQuantity ? `${row.cartonPackingQuantity} 個` : ''
      };
    }
    return stickerDrafts[row.skuItemId] ?? defaultStickerDraft(packageData, row);
  }

  function updateStickerDraft(row: ProductionSkuItem, patch: Partial<StickerDraft>) {
    setStickerDrafts((current) => ({
      ...current,
      [row.skuItemId]: {
        ...stickerDraft(row),
        ...current[row.skuItemId],
        ...patch
      }
    }));
  }

  function currentDefectiveStickerDraft() {
    if (!packageData) {
      return {
        title: '',
        itemName: '',
        managementNo: '',
        patternCount: '',
        deliveryYear: String(new Date().getFullYear()),
        deliveryMonth: String(new Date().getMonth() + 1)
      };
    }
    return defectiveStickerDraft ?? defaultDefectiveStickerDraft(packageData, printableStickerRows);
  }

  function updateDefectiveStickerDraft(patch: Partial<DefectiveStickerDraft>) {
    setDefectiveStickerDraft((current) => ({
      ...currentDefectiveStickerDraft(),
      ...current,
      ...patch
    }));
  }

  function stickerHtml(rows: ProductionSkuItem[]) {
    if (!packageData) return '';
    return stickerDocumentHtml(packageData, rows.map((row) => stickerDraft(row)));
  }

  function downloadSticker(row: ProductionSkuItem) {
    if (!packageData) return;
    const styleName = stickerDraft(row).styleName || row.patternName || row.productName || row.skuCode || 'style';
    downloadHtmlFile(`${packageData.caseNo}-${stickerFileName(styleName)}-ラベル.html`, stickerHtml([row]));
  }

  function downloadAllStickers() {
    if (!packageData || printableStickerRows.length === 0) return;
    downloadHtmlFile(`${packageData.caseNo}-ラベル.html`, stickerHtml(printableStickerRows));
  }

  function printSticker(row?: ProductionSkuItem) {
    if (!packageData) return;
    const rows = row ? [row] : printableStickerRows;
    if (rows.length === 0) return;
    const opened = window.open('', '_blank');
    if (!opened) {
      message.error('ブラウザが印刷ウィンドウをブロックしました。ポップアップを許可してから再試行してください。');
      return;
    }
    opened.document.open();
    opened.document.write(stickerHtml(rows));
    opened.document.close();
    opened.focus();
    opened.print();
  }

  function defectiveStickerHtml() {
    if (!packageData) return '';
    return defectiveStickerDocumentHtml(packageData, currentDefectiveStickerDraft());
  }

  function downloadDefectiveSticker() {
    if (!packageData) return;
    downloadHtmlFile(`${packageData.caseNo}-不良品ラベル.html`, defectiveStickerHtml());
  }

  function printDefectiveSticker() {
    if (!packageData) return;
    const opened = window.open('', '_blank');
    if (!opened) {
      message.error('ブラウザが印刷ウィンドウをブロックしました。ポップアップを許可してから再試行してください。');
      return;
    }
    opened.document.open();
    opened.document.write(defectiveStickerHtml());
    opened.document.close();
    opened.focus();
    opened.print();
  }

  function currentDeliveryNoteDraft(kind = deliveryNoteKind) {
    if (!packageData) {
      return {
        noteLabel: kind === 'sample' ? 'サンプル納品書' : '量産納品書',
        deliveryDate: todayText(),
        recipientCompany: '',
        recipientDepartment: '',
        senderCompany: '',
        senderPostalAddress: '',
        senderBuilding: '',
        senderTelFax: '',
        message: '下記のとおり納品いたしました',
        rows: []
      };
    }
    if (kind === 'sample') {
      return sampleDeliveryNoteDrafts[selectedSampleDeliveryNoteIndex]
        ?? defaultSampleDeliveryNoteDrafts(packageData, printableStickerRows, addressRows)[0];
    }
    return massDeliveryNoteDraft ?? defaultDeliveryNoteDraft(packageData, printableStickerRows, addressRows, 'mass');
  }

  function updateDeliveryNoteDraft(patch: Partial<DeliveryNoteDraft>) {
    if (deliveryNoteKind === 'sample') {
      setSampleDeliveryNoteDrafts((current) => {
        const next = [...current];
        next[selectedSampleDeliveryNoteIndex] = {
          ...currentDeliveryNoteDraft('sample'),
          ...next[selectedSampleDeliveryNoteIndex],
          ...patch
        };
        return next;
      });
      return;
    }
    setMassDeliveryNoteDraft((current) => ({
      ...currentDeliveryNoteDraft('mass'),
      ...current,
      ...patch
    }));
  }

  function updateDeliveryNoteRow(index: number, patch: Partial<DeliveryNoteRowDraft>) {
    const draft = currentDeliveryNoteDraft();
    const rows = draft.rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row);
    updateDeliveryNoteDraft({ rows });
  }

  function addDeliveryNoteRow() {
    updateDeliveryNoteDraft({ rows: [...currentDeliveryNoteDraft().rows, { itemName: '', quantity: '', remark: '' }] });
  }

  function removeDeliveryNoteRow(index: number) {
    updateDeliveryNoteDraft({ rows: currentDeliveryNoteDraft().rows.filter((_, rowIndex) => rowIndex !== index) });
  }

  function downloadDeliveryNote(kind = deliveryNoteKind, onlyCurrent = false) {
    if (!packageData) return;
    if (kind === 'sample' && !onlyCurrent) {
      const drafts = sampleDeliveryNoteDrafts.length > 0
        ? sampleDeliveryNoteDrafts
        : defaultSampleDeliveryNoteDrafts(packageData, printableStickerRows, addressRows);
      downloadHtmlFile(`${packageData.caseNo}-サンプル納品書.html`, deliveryNoteDocumentHtml(packageData, drafts));
      return;
    }
    const draft = currentDeliveryNoteDraft(kind);
    downloadHtmlFile(`${packageData.caseNo}-${draft.noteLabel}.html`, deliveryNoteDocumentHtml(packageData, draft));
  }

  function currentCostOrderQuantity(detail: Awaited<ReturnType<typeof platformClient.getEstimateDetail>>) {
    const actualQuantity = detail.caseBrief.actualQuantity;
    if (actualQuantity && actualQuantity > 0) return actualQuantity;
    const candidates = detail.caseBrief.expectedQuantityCandidates ?? [];
    if (candidates.length === 1 && candidates[0] > 0) return candidates[0];
    if (detail.caseBrief.expectedQuantity && detail.caseBrief.expectedQuantity > 0) return detail.caseBrief.expectedQuantity;
    return detail.quantityTiers.find((tier) => tier.quantity > 0)?.quantity;
  }

  function isProductionSyncedQuoteVersion(version?: { changeSummary?: string | null }) {
    const summary = version?.changeSummary ?? '';
    return (
      summary.includes('下版・生産連絡') ||
      summary.includes('下版/生産連絡') ||
      summary.includes('納品数量')
    );
  }

  function costCalculationRoute(quoteVersionId?: number, deliveryQuantity = finalProductionTotal) {
    if (!packageData) return '/estimates';
    const query = new URLSearchParams();
    if (quoteVersionId) query.set('quoteVersionId', String(quoteVersionId));
    if (deliveryQuantity > 0) query.set('productionQuantity', String(deliveryQuantity));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return `/estimates/${encodeURIComponent(packageData.caseNo)}/calculation${suffix}`;
  }

  function openCostCalculation(route: string) {
    navigate(route);
    window.setTimeout(() => {
      const currentRoute = `${window.location.pathname}${window.location.search}`;
      if (currentRoute !== route) {
        window.location.assign(route);
      }
    }, 0);
  }

  async function syncProductionQuantityToNewCostRound(deliveryQuantity: number) {
    if (!packageData) return;
    const currentPackage = packageData;
    const targetPatternCount = patternCount > 0 ? patternCount : undefined;
    try {
      await platformClient.syncProductionCostInputs(currentPackage.caseId, {
        deliveryQuantity,
        styleCount: targetPatternCount
      });
      const nextVersion = await platformClient.createQuoteVersion(currentPackage.caseId, {
        sourceQuantities: [],
        additionalQuantities: [deliveryQuantity],
        changeSummary: '下版・生産連絡の納品数量・仕様書柄数から同期'
      });
      message.success('納品数量と柄数を原価計算の新しいラウンドへ同期しました');
      openCostCalculation(costCalculationRoute(nextVersion.quoteVersionId, deliveryQuantity));
    } catch (caught) {
      console.error(caught);
      message.error(caught instanceof Error ? caught.message : '原価計算の新しいラウンド作成に失敗しました');
      throw caught;
    }
  }

  async function handleOpenCostCalculation() {
    if (!packageData) return;
    const currentPackage = packageData;
    const deliveryQuantity = Number(headerForm.getFieldValue('quantity') ?? finalProductionTotal);
    if (!Number.isFinite(deliveryQuantity) || deliveryQuantity <= 0) {
      message.warning('納品数量を先に入力してください');
      return;
    }
    try {
      const detail = await platformClient.getEstimateDetail(currentPackage.caseId);
      const costQuantity = currentCostOrderQuantity(detail);
      const costPatternCount = detail.caseBrief.styleCount;
      const patternMismatch = patternCount > 0 && costPatternCount !== undefined && costPatternCount !== patternCount;
      const quantityMismatch = costQuantity !== deliveryQuantity;
      if (!quantityMismatch && !patternMismatch) {
        if (isProductionSyncedQuoteVersion(detail.currentVersion)) {
          openCostCalculation(costCalculationRoute(detail.currentVersion.quoteVersionId, deliveryQuantity));
          return;
        }
        await syncProductionQuantityToNewCostRound(deliveryQuantity);
        return;
      }
      const quantityLine = quantityMismatch
        ? `現行原価計算の発注数量は ${costQuantity?.toLocaleString() ?? '未設定'}、下版・生産連絡の納品数量は ${deliveryQuantity.toLocaleString()} です。`
        : `現行原価計算の発注数量と下版・生産連絡の納品数量は一致しています。どちらも ${deliveryQuantity.toLocaleString()} です。`;
      const patternLine = patternMismatch
        ? `現行原価計算の柄数は ${costPatternCount?.toLocaleString() ?? '未設定'}、仕様書の柄数は ${patternCount.toLocaleString()} です。`
        : `仕様書の柄数は ${patternCount.toLocaleString()} として同期します。`;
      Modal.confirm({
        title: '原価計算と下版・生産連絡が一致していません',
        content: (
          <Space direction="vertical" size={8}>
            <span>{quantityLine}</span>
            <span>{patternLine}</span>
            <span>納品数量と柄数を同期し、新しい原価計算ラウンドへ進みますか。同期後も前ラウンドの計算データは御見積履歴で参照できます。</span>
          </Space>
        ),
        okText: '同期して新しいラウンドへ進む',
        cancelText: '現行原価計算だけ開く',
        onOk: () => syncProductionQuantityToNewCostRound(deliveryQuantity),
        onCancel: () => openCostCalculation(costCalculationRoute(undefined, deliveryQuantity))
      });
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '原価計算情報の取得に失敗しました');
    }
  }

  async function startFactoryProduction() {
    if (!packageData) return;
    const updated = normalizePackageData(
      await platformClient.updateProductionDeliveryPackageStatus(packageData.packageId, 'PRODUCTION_IN_PROGRESS')
    );
    setPackageData(updated);
    message.success('ステータスを工場生産中に更新しました');
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="下版・生産連絡" breadcrumb={['QuoteFlow', '生産・仕入管理', '下版・生産連絡']} />
        <Alert type="info" showIcon title="読み込み中" />
      </div>
    );
  }

  if (!packageData) {
    return (
      <div className="page">
        <PageHeader title="下版・生産連絡" breadcrumb={['QuoteFlow', '生産・仕入管理', '下版・生産連絡']} />
        <Alert type="warning" showIcon title="下版・生産連絡データがありません" />
      </div>
    );
  }

  const headerInitialValues = {
    releaseType: packageData.releaseType ?? 'NEW',
    customerOrderNo: packageData.customerOrderNo ?? '',
    contactFilledDate: packageData.contactFilledDate ?? todayText(),
    manufacturingOwner: packageData.manufacturingOwner ?? packageData.route.factoryName,
    deliveryType: firstPlan?.deliveryType ?? 'MASS_PRODUCTION',
    deliveryAddressId: firstPlan?.deliveryAddressId ?? firstAddress?.addressId,
    desiredDeliveryDate: firstPlan?.desiredDeliveryDate ?? todayText(),
    plannedShipDate: firstPlan?.plannedShipDate ?? todayText(),
    plannedArrivalDate: firstPlan?.plannedArrivalDate ?? todayText(),
    skuItemId: firstPlanItem?.skuItemId ?? skuRows[0]?.skuItemId,
    quantity: finalProductionTotal,
    cartonCount: firstPlanItem?.cartonCount
  };

  const addressInitialValues = {
    ...(firstAddress ?? {}),
    addressType: firstAddress?.addressType ?? 'MASS_PRODUCTION',
    desiredDeliveryDate: firstAddress?.desiredDeliveryDate ?? todayText()
  };

  const renderHeader = () => (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div className="production-contact-summary">
        <Card className="qf-card" size="small">
          <span>管理番号</span>
          <strong>{packageData.caseNo}</strong>
        </Card>
        <Card className="qf-card" size="small">
          <span>顧客名</span>
          <strong>{packageData.customerName}</strong>
        </Card>
        <Card className="qf-card" size="small">
          <span>商品名</span>
          <strong>{packageData.productName}</strong>
        </Card>
        <Card className="qf-card" size="small">
          <span>図案数</span>
          <strong>{patternCount}</strong>
        </Card>
        <Card className="qf-card" size="small">
          <span>数量</span>
          <strong>{finalProductionTotal.toLocaleString()} pcs</strong>
          <small>柄別内訳から集計</small>
        </Card>
        <Card className="qf-card" size="small">
          <span>状態</span>
          <strong><StatusTag status={productionContactStatus(packageData.caseStatus)} /></strong>
        </Card>
      </div>

      <Card className="qf-card" title="主要生産連絡情報">
        <Form form={headerForm} key={`header-${packageData.packageId}-${finalProductionTotal}-${packageData.customerOrderNo ?? ''}-${packageData.contactFilledDate ?? ''}-${firstPlan?.desiredDeliveryDate ?? ''}-${firstPlan?.plannedShipDate ?? ''}-${firstPlan?.plannedArrivalDate ?? ''}-${packageData.manufacturingOwner ?? packageData.route.factoryName ?? ''}`} layout="vertical" disabled={readonly} initialValues={headerInitialValues} onFinish={async (values) => {
          await saveContact(values);
          await saveDeliveryPlan(values);
        }}>
          <div className="production-contact-form-grid">
            <Form.Item label="新版 / 再版" name="releaseType">
              <Select options={[{ value: 'NEW', label: '新版' }, { value: 'REPRINT', label: '再版' }]} />
            </Form.Item>
            <Form.Item label="ケース番号">
              <Input value={packageData.caseNo} disabled />
            </Form.Item>
            <Form.Item label="顧客注文書番号" name="customerOrderNo" rules={[{ required: true, message: '入力してください顧客注文書番号' }]}>
              <Input placeholder="顧客発注書 / 発注書番号" />
            </Form.Item>
            <Form.Item label="営業">
              <Input value={salesOwner} disabled />
            </Form.Item>
            <Form.Item label="制造" name="manufacturingOwner">
              <Select allowClear options={manufacturingOwnerOptions} placeholder="工場 / 製造担当" />
            </Form.Item>
            <Form.Item label="記入日" name="contactFilledDate">
              <Input type="date" />
            </Form.Item>
            <Form.Item label="納品種別" name="deliveryType">
              <Select options={deliveryTypeOptions} />
            </Form.Item>
            <Form.Item label="納品住所" name="deliveryAddressId">
              <Select allowClear options={addressRows.filter((address) => address.addressId > 0).map((address) => ({ value: address.addressId, label: address.recipientCompany || address.recipientName || address.addressType }))} />
            </Form.Item>
            <Form.Item label="希望日" name="desiredDeliveryDate">
              <Input type="date" />
            </Form.Item>
            <Form.Item label="出荷日" name="plannedShipDate">
              <Input type="date" />
            </Form.Item>
            <Form.Item label="入荷日" name="plannedArrivalDate">
              <Input type="date" />
            </Form.Item>
            <Form.Item label="納品数量" name="quantity">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="箱数" name="cartonCount">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </div>
        </Form>
        <Space wrap>
          <Button type="primary" disabled={readonly} onClick={() => headerForm.submit()}>保存ヘッダー情報</Button>
          <Button onClick={() => void handleOpenCostCalculation()}>
            原価計算へ
          </Button>
          <Button disabled={!canStartFactoryProduction(packageData)} onClick={() => void startFactoryProduction()}>
            工場生産
          </Button>
          <Button onClick={() => navigate(`/production/${encodeURIComponent(packageData.caseNo)}/delivery-preparation`)}>
            納品準備
          </Button>
        </Space>
      </Card>
    </Space>
  );

  const renderColorInstruction = () => (
    <Card className="qf-card" title="色味 / 印刷指定">
      <Form key={`color-${packageData.packageId}-${packageData.colorPrintInstruction ?? ''}`} layout="vertical" disabled={readonly} initialValues={{ colorPrintInstruction: packageData.colorPrintInstruction }} onFinish={(values) => void saveTextFields(values)}>
        <Form.Item name="colorPrintInstruction">
          <Input.TextArea rows={12} placeholder="色味、印刷方式、白版、特色、校正差異等。" />
        </Form.Item>
        <Button type="primary" htmlType="submit" disabled={readonly}>保存</Button>
      </Form>
    </Card>
  );

  const renderRemarks = () => (
    <Card className="qf-card" title="備考欄">
      <Form key={`remark-${packageData.packageId}-${packageData.contactRemark ?? ''}`} layout="vertical" disabled={readonly} initialValues={{ contactRemark: packageData.contactRemark }} onFinish={(values) => void saveTextFields(values)}>
        <Form.Item name="contactRemark">
          <Input.TextArea rows={12} placeholder="生産連絡備考。" />
        </Form.Item>
        <Button type="primary" htmlType="submit" disabled={readonly}>保存</Button>
      </Form>
    </Card>
  );

  const renderPacking = () => (
    <Card className="qf-card" title="梱包仕様">
      <Form key={`packing-${packageData.packageId}-${packageData.bundleCount ?? ''}-${packageData.cartonInnerCount ?? ''}-${packageData.deliveryNoteType ?? ''}-${packageData.customCartonLabelRequired ? 'Y' : 'N'}-${packageData.packingInstruction ?? ''}`} layout="vertical" disabled={readonly} initialValues={{
        bundleCount: packageData.bundleCount,
        cartonInnerCount: packageData.cartonInnerCount,
        deliveryNoteType: packageData.deliveryNoteType ?? 'TEMPORARY',
        customCartonLabelRequired: packageData.customCartonLabelRequired ? 'YES' : 'NO',
        packingInstruction: packageData.packingInstruction ?? 'カートンラベルは短側面2カ所にお願いいたします。'
      }} onFinish={(values) => void savePacking({
        bundleCount: values.bundleCount,
        cartonInnerCount: values.cartonInnerCount,
        deliveryNoteType: values.deliveryNoteType,
        customCartonLabelRequired: values.customCartonLabelRequired === 'YES',
        packingInstruction: values.packingInstruction
      })}>
        <div className="production-contact-form-grid">
          <Form.Item label="結束数" name="bundleCount">
            <InputNumber min={0} addonAfter="pcs" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="カートン入り数" name="cartonInnerCount">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {({ getFieldValue }) => {
              const total = n(getFieldValue('bundleCount')) * n(getFieldValue('cartonInnerCount'));
              return (
                <Form.Item label="自動計算">
                  <Input value={`${total.toLocaleString()} pcs`} disabled />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item label="納品書" name="deliveryNoteType">
            <Radio.Group optionType="button" buttonStyle="solid" options={[{ value: 'TEMPORARY', label: '仮納品書' }, { value: 'CUSTOM', label: '指定納品書' }]} />
          </Form.Item>
          <Form.Item label="指定カートンラベル" name="customCartonLabelRequired">
            <Radio.Group optionType="button" buttonStyle="solid" options={[{ value: 'YES', label: '有' }, { value: 'NO', label: '無' }]} />
          </Form.Item>
        </div>
        <Form.Item label="包装説明" name="packingInstruction">
          <Input.TextArea rows={4} />
        </Form.Item>
        <Space wrap>
          <Button type="primary" htmlType="submit" disabled={readonly}>保存梱包仕様</Button>
          <Upload showUploadList={false} disabled={readonly} beforeUpload={(file) => uploadProductionFile(file, 'packing_diagram')}>
            <Button icon={<InboxOutlined />} disabled={readonly}>アップロード / 替换包装示意图</Button>
          </Upload>
        </Space>
      </Form>
      <div style={{ marginTop: 16 }}>
        <FilePreviewGallery files={packingDiagramFiles} emptyText="包装示意图はまだアップロードされていません" />
      </div>
    </Card>
  );

  const renderSuppliedMaterials = () => (
    <Card className="qf-card" title="支給資材">
      <Table
        rowKey="sourceSuppliedMaterialId"
        pagination={false}
        dataSource={suppliedMaterialRows}
        locale={{ emptyText: '工場生産・発送で支給資材がまだ登録されていません' }}
        columns={[
          { title: '品目 / 資材対象', dataIndex: 'materialName' },
          { title: '詳細', dataIndex: 'detailText', render: (value?: string) => value || '-' },
          { title: '参照元ラウンド', dataIndex: 'proofRoundCount', render: (value?: number) => `${n(value).toLocaleString()} 回` },
          { title: '校正段階消費済み数量', dataIndex: 'consumedQuantity', render: (value?: number) => `${n(value).toLocaleString()} pcs` },
          {
            title: '予定期間',
            render: (_value, record) => [record.plannedFromDate, record.plannedToDate].filter(Boolean).join(' ~ ') || '-'
          },
          {
            title: '量産必要数量',
            dataIndex: 'formalRequiredQuantity',
            render: (value, _record, index) => (
              <Space.Compact style={{ width: '100%' }}>
                <InputNumber
                  disabled={readonly}
                  min={0}
                  value={value}
                  style={{ width: 'calc(100% - 48px)' }}
                  onChange={(next) => updateSuppliedMaterial(index, { formalRequiredQuantity: asNumber(next) })}
                />
                <Input value="pcs" disabled style={{ width: 48 }} />
              </Space.Compact>
            )
          },
          { title: '合計数量', dataIndex: 'totalQuantity', render: (value?: number) => `${n(value).toLocaleString()} pcs` },
          {
            title: '備考',
            dataIndex: 'remark',
            render: (value, _record, index) => (
              <Input disabled={readonly} value={value} onChange={(event) => updateSuppliedMaterial(index, { remark: event.target.value })} />
            )
          }
        ]}
      />
      <Button style={{ marginTop: 16 }} type="primary" disabled={readonly || suppliedMaterialRows.length === 0} onClick={() => void saveSuppliedMaterials()}>保存支給資材</Button>
    </Card>
  );

  const renderPatternBreakdown = () => (
    <Card className="qf-card" title="柄別内訳">
      <Table
        rowKey="skuItemId"
        pagination={false}
        scroll={{ x: 1300 }}
        dataSource={skuRows}
        columns={[
          { title: 'スタイル名 / 柄名', dataIndex: 'patternName', render: (_value, record, index) => <Input disabled={readonly} value={record.patternName} onChange={(event) => updateSku(index, { patternName: event.target.value })} /> },
          { title: '校正ラウンド数', render: (_value, record) => (record.proofSampleAttemptCount ?? 0).toLocaleString() },
          { title: '校正生産サンプル数', render: (_value, record) => proofProducedQuantity(record).toLocaleString() },
          { title: '自社部門配布数量合計', render: (_value, record) => proofInternalQuantity(record).toLocaleString() },
          { title: '顧客送付数量', render: (_value, record) => proofCustomerQuantity(record).toLocaleString() },
          { title: '顧客確認量産数量', dataIndex: 'massProductionQuantity', render: (_value, record, index) => <InputNumber disabled={readonly} min={0} value={record.massProductionQuantity} onChange={(value) => updateSku(index, { massProductionQuantity: asNumber(value) })} /> },
          { title: '累計生産数量', render: (_value, record) => rowTotal(record).toLocaleString() },
          {
            title: 'デザイン資料',
            render: (_value, record) => (
              <Button disabled={!record.sourceSampleItemId && !record.sourceDesignFileId} onClick={() => void openDesignFiles(record)}>
                閲覧デザイン資料
              </Button>
            )
          }
        ]}
      />
      <Space style={{ marginTop: 16 }} wrap>
        <Button disabled={readonly} onClick={() => setSkuRows((current) => [...current, {
          skuItemId: 0 - current.length - 1,
          packageId: packageData.packageId,
          sortOrder: current.length + 1,
          isAddedAfterProof: true,
          addedReason: '量産段階新規',
          excludedFromProduction: false
        }])}>スタイル追加</Button>
        <PermissionButton permission="createProductionInstruction" type="primary" disabled={readonly} onClick={() => void saveSkuRows()}>保存柄別内訳</PermissionButton>
      </Space>
    </Card>
  );

  const renderTypeDetails = () => (
    <Card className="qf-card" title="種別明細">
      <Form
        key={`type-detail-${packageData.packageId}-${packageData.typeDetailText ?? ''}`}
        layout="vertical"
        disabled={readonly}
        initialValues={{ typeDetailText: packageData.typeDetailText }}
        onFinish={(values) => void saveContact({ typeDetailText: values.typeDetailText })}
      >
        <Form.Item label="種別説明" name="typeDetailText">
          <Input.TextArea rows={8} placeholder="種別明細、仕様差異、補足説明など。" />
        </Form.Item>
        <Button type="primary" htmlType="submit" disabled={readonly}>保存種別明細</Button>
      </Form>
      <div style={{ marginTop: 16 }}>
        <Upload
          showUploadList={false}
          disabled={readonly}
          multiple
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          beforeUpload={(file) => uploadProductionFile(file, 'type_detail_image')}
        >
          <Button icon={<InboxOutlined />} disabled={readonly}>種別明細画像をアップロード</Button>
        </Upload>
      </div>
      <div style={{ marginTop: 16 }}>
        <FilePreviewGallery files={typeDetailImages} emptyText="種別明細画像はまだアップロードされていません" />
      </div>
    </Card>
  );

  const renderDeliveryAddresses = () => (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        className="qf-card"
        title="納品住所一覧"
        extra={<Button disabled={readonly} onClick={addDeliveryAddressRow}>納品住所追加</Button>}
      >
        {addressRows.filter((address) => address.addressType === 'MASS_PRODUCTION').length === 0 ? <Empty description="量産納品住所はまだありません" /> : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {addressRows.map((address, index) => ({ address, index })).filter((item) => item.address.addressType === 'MASS_PRODUCTION').map(({ address, index }) => {
              const title = '量産部分：顧客的納品住所';
              const productionFiles = address.addressId > 0 ? addressNoteFiles[address.addressId] ?? [] : [];
              const filesForAddress = dedupeBusinessFiles([
                ...customerAddressFilesForProductionAddress(address, customerAddresses),
                ...productionFiles
              ]);
              return (
                <Card key={address.addressId || index} className="qf-card" size="small" title={title}>
                  <div className="production-contact-form-grid">
                    <label>
                      <span>対象</span>
                      <Input
                        disabled={readonly || index === 0}
                        value={address.recipientCompany}
                        onChange={(event) => updateAddress(index, { recipientCompany: event.target.value })}
                      />
                    </label>
                    <label>
                      <span>納品开始日</span>
                      <Input
                        type="date"
                        disabled={readonly}
                        value={address.deliveryStartDate ?? address.desiredDeliveryDate ?? todayText()}
                        onChange={(event) => updateAddress(index, { deliveryStartDate: event.target.value, desiredDeliveryDate: event.target.value })}
                      />
                    </label>
                    <label>
                      <span>納品结束日</span>
                      <Input
                        type="date"
                        disabled={readonly}
                        value={address.deliveryEndDate ?? address.deliveryStartDate ?? address.desiredDeliveryDate ?? todayText()}
                        onChange={(event) => updateAddress(index, { deliveryEndDate: event.target.value })}
                      />
                    </label>
                    <label>
                      <span>納品数量</span>
                      <InputNumber
                        disabled={readonly}
                        min={0}
                        value={index === 0 ? address.deliveryQuantity ?? finalProductionTotal : address.deliveryQuantity}
                        style={{ width: '100%' }}
                        onChange={(value) => updateAddress(index, { deliveryQuantity: asNumber(value) })}
                      />
                    </label>
                    <label>
                      <span>住所種別</span>
                      <Select
                        disabled={readonly || index === 0}
                        value={address.addressType}
                        options={addressTypeOptions.filter((option) => option.value === 'MASS_PRODUCTION')}
                        onChange={(value) => updateAddress(index, { addressType: value })}
                      />
                    </label>
                    <label>
                      <span>受領者</span>
                      <Input
                        disabled={readonly}
                        value={address.recipientName}
                        onChange={(event) => updateAddress(index, { recipientName: event.target.value })}
                      />
                    </label>
                    <label>
                      <span>受領者手机</span>
                      <Input
                        disabled={readonly}
                        value={address.phone}
                        onChange={(event) => updateAddress(index, { phone: event.target.value })}
                      />
                    </label>
                    <label>
                      <span>郵便番号</span>
                      <Input
                        disabled={readonly}
                        value={address.postalCode}
                        onChange={(event) => updateAddress(index, { postalCode: event.target.value })}
                      />
                    </label>
                  </div>
                  <label className="production-contact-wide-field">
                    <span>納品住所</span>
                    <Input.TextArea
                      rows={2}
                      disabled={readonly}
                      value={address.address}
                      onChange={(event) => updateAddress(index, { address: event.target.value })}
                    />
                  </label>
                  <label className="production-contact-wide-field">
                    <span>納品備考</span>
                    <Input.TextArea
                      rows={2}
                      disabled={readonly}
                      value={address.remark}
                      onChange={(event) => updateAddress(index, { remark: event.target.value })}
                    />
                  </label>
                  <Collapse
                    style={{ marginTop: 12 }}
                    items={[{
                      key: 'notes',
                      label: `納品備考添付ファイル ${filesForAddress.length} 件`,
                      children: (
                        <Space direction="vertical" size={12} style={{ width: '100%' }}>
                          <FilePreviewGallery files={filesForAddress} emptyText="この納品住所には備考添付ファイルがありません" />
                          <Space.Compact style={{ width: '100%' }}>
                            <Input
                              disabled={readonly || address.addressId <= 0}
                              placeholder={address.addressId > 0 ? '備考名' : '住所を保存してから備考添付ファイルをアップロードしてください'}
                              value={address.addressId > 0 ? addressNoteNames[address.addressId] : ''}
                              onChange={(event) => setAddressNoteNames((current) => ({ ...current, [address.addressId]: event.target.value }))}
                            />
                            <Upload
                              showUploadList={false}
                              disabled={readonly || address.addressId <= 0}
                              accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                              beforeUpload={(file) => uploadAddressNote(file, address)}
                            >
                              <Button icon={<InboxOutlined />} disabled={readonly || address.addressId <= 0}>アップロード備考ファイル</Button>
                            </Upload>
                          </Space.Compact>
                        </Space>
                      )
                    }]}
                  />
                </Card>
              );
            })}
            <Button type="primary" disabled={readonly} onClick={() => void saveDeliveryAddressList()}>保存納品住所</Button>
          </Space>
        )}
      </Card>
    </Space>
  );

  const renderStickers = () => (
    <Card
      className="qf-card"
      title="ラベル"
      extra={(
        <Space wrap>
          {stickerMode === 'standard' ? (
            <>
              <Button
                icon={<PrinterOutlined />}
                disabled={printableStickerRows.length === 0}
                onClick={() => printSticker()}
              >
                すべて印刷
              </Button>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                disabled={printableStickerRows.length === 0}
                onClick={downloadAllStickers}
              >
                A4 を一括ダウンロード
              </Button>
            </>
          ) : (
            <>
              <Button icon={<PrinterOutlined />} onClick={printDefectiveSticker}>印刷</Button>
              <Button type="primary" icon={<DownloadOutlined />} onClick={downloadDefectiveSticker}>ダウンロード A4</Button>
            </>
          )}
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Radio.Group
          optionType="button"
          buttonStyle="solid"
          value={stickerMode}
          onChange={(event) => setStickerMode(event.target.value)}
          options={[
            { label: 'スタイルラベル', value: 'standard' },
            { label: '不良品ラベル', value: 'defective' }
          ]}
        />

        <div className="production-contact-form-grid">
          <label>
            <span>商品名</span>
            <Input value={packageData.productName} disabled />
          </label>
          <label>
            <span>スタイル数</span>
            <Input value={`${printableStickerRows.length.toLocaleString()} 件`} disabled />
          </label>
        </div>

        {stickerMode === 'defective' ? (() => {
          const draft = currentDefectiveStickerDraft();
          return (
            <Card className="qf-card" size="small" title="不良品ラベル">
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <div className="production-contact-form-grid">
                  <label>
                    <span>タイトル</span>
                    <Input value={draft.title} onChange={(event) => updateDefectiveStickerDraft({ title: event.target.value })} />
                  </label>
                  <label>
                    <span>アイテム</span>
                    <Input value={draft.itemName} onChange={(event) => updateDefectiveStickerDraft({ itemName: event.target.value })} />
                  </label>
                  <label>
                    <span>管理番号</span>
                    <Input value={draft.managementNo} onChange={(event) => updateDefectiveStickerDraft({ managementNo: event.target.value })} />
                  </label>
                  <label>
                    <span>柄数</span>
                    <Input value={draft.patternCount} onChange={(event) => updateDefectiveStickerDraft({ patternCount: event.target.value })} />
                  </label>
                  <label>
                    <span>納品年</span>
                    <Input value={draft.deliveryYear} onChange={(event) => updateDefectiveStickerDraft({ deliveryYear: event.target.value })} />
                  </label>
                  <label>
                    <span>納品月</span>
                    <Input value={draft.deliveryMonth} onChange={(event) => updateDefectiveStickerDraft({ deliveryMonth: event.target.value })} />
                  </label>
                </div>
                <div className="defective-sticker-preview-sheet">
                  <div className="defective-sticker-preview-label">
                    <div className="defective-sticker-preview-head">タイトル</div>
                    <div className="defective-sticker-preview-value">{draft.title}</div>
                    <div className="defective-sticker-preview-head">アイテム</div>
                    <div className="defective-sticker-preview-value">{draft.itemName}</div>
                    <div className="defective-sticker-preview-head defective-sticker-preview-management-head">管理番号</div>
                    <div className="defective-sticker-preview-value defective-sticker-preview-management">{draft.managementNo}</div>
                    <div className="defective-sticker-preview-head">柄数</div>
                    <div className="defective-sticker-preview-small">{draft.patternCount}</div>
                    <div className="defective-sticker-preview-head">納品</div>
                    <div className="defective-sticker-preview-small">{draft.deliveryYear}</div>
                    <div className="defective-sticker-preview-small">年</div>
                    <div className="defective-sticker-preview-small">{draft.deliveryMonth} 月</div>
                  </div>
                </div>
              </Space>
            </Card>
          );
        })() : printableStickerRows.length === 0 ? (
          <Empty description="ラベル対象のスタイルがありません" />
        ) : (
          <div className="sticker-style-grid">
            {printableStickerRows.map((row) => {
              const draft = stickerDraft(row);
              return (
                <Card
                  key={row.skuItemId}
                  className="qf-card"
                  size="small"
                  title={draft.styleName || row.patternName || row.productName || row.skuCode || '未命名スタイル'}
                  extra={(
                    <Space>
                      <Button size="small" icon={<PrinterOutlined />} onClick={() => printSticker(row)}>印刷</Button>
                      <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadSticker(row)}>ダウンロード</Button>
                    </Space>
                  )}
                >
                  <Space direction="vertical" size={12} style={{ width: '100%' }}>
                    <div className="production-contact-form-grid">
                      <label>
                        <span>标题</span>
                        <Input value={draft.title} onChange={(event) => updateStickerDraft(row, { title: event.target.value })} />
                      </label>
                      <label>
                        <span>商品名</span>
                        <Input value={draft.productName} onChange={(event) => updateStickerDraft(row, { productName: event.target.value })} />
                      </label>
                      <label>
                        <span>種別</span>
                        <Input value={draft.styleName} onChange={(event) => updateStickerDraft(row, { styleName: event.target.value })} />
                      </label>
                      <label>
                        <span>JAN</span>
                        <Input value={draft.janCode} onChange={(event) => updateStickerDraft(row, { janCode: event.target.value })} />
                      </label>
                      <label>
                        <span>箱入数</span>
                        <Input value={draft.cartonCount} onChange={(event) => updateStickerDraft(row, { cartonCount: event.target.value })} />
                      </label>
                    </div>
                    <div className="sticker-preview-sheet">
                      <div className="sticker-preview-label">
                        <div className="sticker-preview-cell sticker-preview-head">标题</div>
                        <div className="sticker-preview-cell">{draft.title}</div>
                        <div className="sticker-preview-cell sticker-preview-head">商品名</div>
                        <div className="sticker-preview-cell">{draft.productName}</div>
                        <div className="sticker-preview-cell sticker-preview-head">種別</div>
                        <div className="sticker-preview-cell">{draft.styleName}</div>
                        <div className="sticker-preview-cell sticker-preview-head">JAN</div>
                        <div className="sticker-preview-cell">{draft.janCode}</div>
                        <div className="sticker-preview-cell sticker-preview-head">箱入数</div>
                        <div className="sticker-preview-cell">{draft.cartonCount || '個'}</div>
                      </div>
                    </div>
                  </Space>
                </Card>
              );
            })}
          </div>
        )}
      </Space>
    </Card>
  );

  const renderDeliveryNoteExport = () => {
    const draft = currentDeliveryNoteDraft();
    return (
      <Card
        className="qf-card"
        title="納品書出力"
        extra={(
          <Space wrap>
            <Button type="primary" icon={<DownloadOutlined />} onClick={() => downloadDeliveryNote('mass')}>ダウンロード量産納品書</Button>
          </Space>
        )}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div className="production-contact-form-grid">
            <label>
              <span>納品書種別</span>
              <Input value={draft.noteLabel} onChange={(event) => updateDeliveryNoteDraft({ noteLabel: event.target.value })} />
            </label>
            <label>
              <span>納品日付</span>
              <Input type="date" value={draft.deliveryDate} onChange={(event) => updateDeliveryNoteDraft({ deliveryDate: event.target.value })} />
            </label>
            <label>
              <span>受取会社</span>
              <Input value={draft.recipientCompany} onChange={(event) => updateDeliveryNoteDraft({ recipientCompany: event.target.value })} />
            </label>
            <label>
              <span>受取部門 / 担当</span>
              <Input value={draft.recipientDepartment} onChange={(event) => updateDeliveryNoteDraft({ recipientDepartment: event.target.value })} />
            </label>
            <label>
              <span>発送元会社</span>
              <Input value={draft.senderCompany} onChange={(event) => updateDeliveryNoteDraft({ senderCompany: event.target.value })} />
            </label>
            <label>
              <span>発送元郵便番号住所</span>
              <Input value={draft.senderPostalAddress} onChange={(event) => updateDeliveryNoteDraft({ senderPostalAddress: event.target.value })} />
            </label>
            <label>
              <span>発送元楼层</span>
              <Input value={draft.senderBuilding} onChange={(event) => updateDeliveryNoteDraft({ senderBuilding: event.target.value })} />
            </label>
            <label>
              <span>TEL / FAX</span>
              <Input value={draft.senderTelFax} onChange={(event) => updateDeliveryNoteDraft({ senderTelFax: event.target.value })} />
            </label>
            <label className="production-contact-wide-field">
              <span>正文</span>
              <Input.TextArea rows={2} value={draft.message} onChange={(event) => updateDeliveryNoteDraft({ message: event.target.value })} />
            </label>
          </div>

          <Table
            rowKey={(_, index) => String(index ?? 0)}
            size="small"
            pagination={false}
            dataSource={draft.rows}
            columns={[
              {
                title: '品名',
                dataIndex: 'itemName',
                render: (value: string, _record: DeliveryNoteRowDraft, index: number) => (
                  <Input value={value} onChange={(event) => updateDeliveryNoteRow(index, { itemName: event.target.value })} />
                )
              },
              {
                title: '数量',
                dataIndex: 'quantity',
                width: 160,
                render: (value: string, _record: DeliveryNoteRowDraft, index: number) => (
                  <Input value={value} onChange={(event) => updateDeliveryNoteRow(index, { quantity: event.target.value })} />
                )
              },
              {
                title: '備考',
                dataIndex: 'remark',
                width: 220,
                render: (value: string, _record: DeliveryNoteRowDraft, index: number) => (
                  <Input value={value} onChange={(event) => updateDeliveryNoteRow(index, { remark: event.target.value })} />
                )
              },
              {
                title: 'アクション',
                width: 90,
                render: (_value: unknown, _record: DeliveryNoteRowDraft, index: number) => (
                  <Button danger size="small" onClick={() => removeDeliveryNoteRow(index)}>削除</Button>
                )
              }
            ]}
          />
          <Space>
            <Button onClick={addDeliveryNoteRow}>追加明細行</Button>
            <Button type="primary" icon={<DownloadOutlined />} onClick={() => downloadDeliveryNote('mass', true)}>
              ダウンロード量産納品書
            </Button>
          </Space>
        </Space>
      </Card>
    );
  };

  return (
    <div className="page production-workbench-page">
      <PageHeader
        title="下版・生産連絡"
        breadcrumb={['QuoteFlow', '生産・仕入管理', '下版・生産連絡']}
        actions={<Button onClick={() => navigate('/production/instructions')}>一覧へ戻る</Button>}
      />
      {renderHeader()}
      <Tabs
        className="production-contact-tabs"
        items={[
          { key: 'color', label: '色味 / 印刷指定', children: renderColorInstruction() },
          { key: 'remark', label: '備考欄', children: renderRemarks() },
          { key: 'packing', label: '梱包仕様', children: renderPacking() },
          { key: 'materials', label: '支給資材', children: renderSuppliedMaterials() },
          { key: 'patterns', label: '柄別内訳', children: renderPatternBreakdown() },
          { key: 'types', label: '種別明細', children: renderTypeDetails() },
          { key: 'stickers', label: 'ラベル', children: renderStickers() },
          { key: 'delivery-note-export', label: '納品書出力', children: renderDeliveryNoteExport() },
          { key: 'addresses', label: '納品住所', children: renderDeliveryAddresses() }
        ]}
      />
      <Modal
        title={designPreviewTitle}
        open={designPreviewOpen}
        onCancel={() => setDesignPreviewOpen(false)}
        footer={null}
        width={900}
        destroyOnHidden
      >
        <FilePreviewGallery files={designPreviewFiles} emptyText="このスタイルには校正・制版段階から引き継いだデザイン資料がありません" />
      </Modal>
    </div>
  );
}
