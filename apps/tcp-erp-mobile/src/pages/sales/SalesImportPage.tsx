import { CheckCircleOutlined, DownloadOutlined, FileExcelOutlined, SyncOutlined } from '@ant-design/icons';
import type { SalesExportHistory, SalesImport, SalesImportPreview } from '@tcp/api-client';
import { Alert, Button, Card, Input, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { PermissionButton } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { yenFormatter } from '../../components/format';
import { platformClient } from '../../services/platformClient';

type SalesImportRow = Record<string, string | number>;

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function appendSheet(workbook: XLSX.WorkBook, name: string, rows: (string | number)[][]) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = rows[0]?.map(() => ({ wch: 18 })) ?? [];
  XLSX.utils.book_append_sheet(workbook, sheet, name);
}

function exportWorkbook(preview: SalesImportPreview, fileName: string) {
  const workbook = XLSX.utils.book_new();
  appendSheet(workbook, '取込テンプレート', [preview.headers, preview.headers.map((header) => preview.detail[header] ?? '')]);
  appendSheet(workbook, '生成前チェック', [['チェック項目', '結果', '詳細'], ...preview.checks.map((check) => [check.label, check.ok ? 'OK' : 'NG', check.detail])]);
  XLSX.writeFile(workbook, fileName);
  const workbookData = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new File([workbookData], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function asNumber(value: string | number | undefined) {
  if (typeof value === 'number') return value;
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function SalesImportPage() {
  const { id } = useParams();
  const [caseId, setCaseId] = useState<number>();
  const [salesImport, setSalesImport] = useState<SalesImport>();
  const [accountingDate, setAccountingDate] = useState(toDateInputValue(new Date()));
  const [preview, setPreview] = useState<SalesImportPreview>();
  const [previewRows, setPreviewRows] = useState<SalesImportRow[]>([]);
  const [outputHistory, setOutputHistory] = useState<SalesExportHistory[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    const [importData, previewData, histories] = await Promise.all([
      platformClient.getSalesImport(caseRecord.caseId),
      platformClient.getSalesImportPreview(caseRecord.caseId, accountingDate),
      platformClient.listSalesExportHistory(caseRecord.caseId)
    ]);
    setSalesImport(importData);
    setPreview(previewData);
    setPreviewRows([]);
    setOutputHistory(histories);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '売上取込データの取得に失敗しました')).finally(() => setLoading(false));
  }, [id, accountingDate]);

  const canGenerate = Boolean(preview && preview.checks.every((item) => item.ok));
  const missingText = useMemo(() => preview?.missingFields.join('、') ?? '', [preview]);

  function generatePreview() {
    if (!preview) {
      message.error('売上データ明細を取得できていません');
      return;
    }
    if (!canGenerate) {
      message.error(`生成前チェックに未解決の項目があります: ${missingText}`);
      return;
    }
    setPreviewRows([preview.detail]);
    message.success('売上データ明細を生成しました');
  }

  async function exportExcel() {
    if (!caseId || !preview || previewRows.length === 0 || !salesImport) {
      message.warning('先に売上データを生成してください');
      return;
    }
    const salesDate = String(preview.detail['売上日付'] ?? '').trim();
    const fileName = `売上データ取込_${salesImport.caseNo ?? id}_${salesDate}.xlsx`;
    const file = exportWorkbook(preview, fileName);
    await platformClient.uploadBusinessFile(file, {
      bizType: 'sales_import',
      bizId: String(salesImport.salesImportId),
      caseId,
      fileType: 'sales_excel',
      remark: '売上データ取込 Excel 出力'
    });
    const saved = await platformClient.createSalesExportHistory(caseId, {
      fileName,
      exportType: 'sales_excel',
      exportStatus: '出力済み',
      amount: asNumber(preview.detail['売上金額']),
      aladdinImportStatus: salesImport.importStatus,
      aladdinVoucherNo: salesImport.salesVoucherNo,
      remark: 'Excel出力'
    });
    setOutputHistory((current) => [saved, ...current]);
    message.success('Excel出力が完了しました');
  }

  async function markImported() {
    if (!caseId) return;
    setSalesImport(await platformClient.importSales(caseId));
    message.success('アラジン取込済みにしました');
  }

  const previewColumns = (preview?.headers ?? []).map((header) => ({ title: header, dataIndex: header, width: 150, render: (value: string | number) => value || '-' }));

  return (
    <MobilePage title="売上データ取込" breadcrumb={['QuoteFlow', '受注・売上']} loading={loading} backTo="/workbench">
      <Card className="qf-card" title="売上取込状態">
        <DataRows rows={[
          { label: '案件番号', value: salesImport?.caseNo ?? id },
          { label: '顧客名', value: salesImport?.customerName ?? '—' },
          { label: '顧客発注書番号', value: salesImport?.customerOrderNo || '—' },
          { label: '最終見積金額（税込）', value: yenFormatter.format(salesImport?.finalTotalAmount ?? 0) },
          { label: '売上伝票番号', value: salesImport?.salesVoucherNo ?? '—' },
          { label: '取込状態', value: <StatusTag status={salesImport?.importStatus ?? '未取込'} /> }
        ]} />
        <Alert style={{ marginTop: 12 }} type={salesImport?.importStatus === '取込済み' ? 'success' : 'info'} showIcon title={`現在の状態: ${salesImport?.importStatus ?? '未取込'}`} />
      </Card>

      <Card className="qf-card" title="生成前チェック">
        <Space orientation="vertical" className="full-width">
          <Alert type={canGenerate ? 'success' : 'warning'} showIcon title={canGenerate ? '売上データを生成できます' : '売上データ生成前に確認が必要です'} description={!canGenerate && missingText ? `未解決: ${missingText}` : undefined} />
          <Input type="date" value={accountingDate} onChange={(event) => setAccountingDate(event.target.value)} aria-label="売上計上日" />
          <div className="check-list">
            {(preview?.checks ?? []).map((item) => (
              <div className="check-row" key={item.key}>
                <CheckCircleOutlined className={item.ok ? 'check-ok' : 'check-ng'} />
                <div><strong>{item.label}</strong><span>{item.detail}</span></div>
                <Tag color={item.ok ? 'green' : 'red'}>{item.ok ? 'OK' : 'NG'}</Tag>
              </div>
            ))}
          </div>
          <Space wrap>
            <PermissionButton permission="generateSalesImport" type="primary" icon={<SyncOutlined />} disabled={!preview} onClick={generatePreview}>売上データを生成</PermissionButton>
            <PermissionButton permission="exportSalesExcel" icon={<FileExcelOutlined />} disabled={previewRows.length === 0 || !canGenerate} onClick={() => void exportExcel()}>Excel出力</PermissionButton>
            <PermissionButton permission="markSalesImported" icon={<DownloadOutlined />} disabled={previewRows.length === 0 || salesImport?.importStatus === '取込済み'} onClick={() => void markImported()}>アラジン取込済みにする</PermissionButton>
          </Space>
        </Space>
      </Card>

      <Table
        rowKey={(row) => `${row['案件NO']}-${row['商品コード']}`}
        size="small"
        title={() => <Typography.Text strong>売上データ明細プレビュー</Typography.Text>}
        columns={previewColumns}
        dataSource={previewRows}
        pagination={false}
        scroll={{ x: 4500 }}
      />
      <Table rowKey="exportHistoryId" size="small" title={() => '出力履歴'} columns={[
        { title: '出力日時', dataIndex: 'exportedAt' },
        { title: 'ファイル名', dataIndex: 'fileName' },
        { title: 'ステータス', dataIndex: 'exportStatus', render: (value: string) => <Tag color="green">{value}</Tag> }
      ]} dataSource={outputHistory} pagination={false} scroll={{ x: 720 }} />
    </MobilePage>
  );
}
