import { CheckCircleOutlined, DownloadOutlined, FileExcelOutlined, SyncOutlined } from '@ant-design/icons';
import type { SalesExportHistory, SalesImport, SalesImportPreview } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Input, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { PermissionButton } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

type ImportStatus = '未取込' | '取込済み';
type SalesImportRow = Record<string, string | number>;

type OutputHistoryRow = {
  key: string;
  exportedAt?: string;
  fileName: string;
  rowCount?: number;
  user?: string;
  status: string;
};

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

function buildWorkbook(preview: SalesImportPreview) {
  const workbook = XLSX.utils.book_new();
  appendSheet(workbook, '取込テンプレート', [
    preview.headers,
    preview.headers.map((header) => preview.detail[header] ?? '')
  ]);
  appendSheet(workbook, '項目定義', [
    ['項目名', '内容', '必須', '備考'],
    ['売上日付', '売上計上日。YYYYMMDD形式。', '必須', '画面指定日から生成'],
    ['出荷日付', '出荷済み日。YYYYMMDD形式。', '必須', '生産状態履歴または出荷記録から取得'],
    ['得意先コード', '顧客マスタの得意先コード。', '必須', '未設定時は生成前チェックで停止'],
    ['商品コード', '案件の商品タイプ・商品情報から生成。', '必須', '未設定時は生成前チェックで停止'],
    ['出庫倉庫コード', 'システム設定のデフォルト出庫倉庫コード。', '必須', '未設定時は生成前チェックで停止'],
    ['取引区分コード', 'システム設定のデフォルト取引区分コード。', '必須', '未設定時は生成前チェックで停止'],
    ['売上金額', '売上数量 x 売上単価。', '必須', '最終見積金額と一致すること']
  ]);
  appendSheet(workbook, '生成前チェック', [
    ['チェック項目', '結果', '詳細'],
    ...preview.checks.map((check) => [check.label, check.ok ? 'OK' : 'NG', check.detail])
  ]);
  return workbook;
}

function exportWorkbook(preview: SalesImportPreview, fileName: string) {
  const workbook = buildWorkbook(preview);
  XLSX.writeFile(workbook, fileName);
  const workbookData = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new File([workbookData], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function toHistoryRow(item: SalesExportHistory): OutputHistoryRow {
  return {
    key: String(item.exportHistoryId),
    exportedAt: item.exportedAt,
    fileName: item.fileName,
    rowCount: 1,
    user: item.exportedBy ? `ID:${item.exportedBy}` : '-',
    status: item.exportStatus
  };
}

function asNumber(value: string | number | undefined) {
  if (typeof value === 'number') {
    return value;
  }
  if (!value) {
    return undefined;
  }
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
  const [outputHistory, setOutputHistory] = useState<OutputHistoryRow[]>([]);

  async function load() {
    if (!id) {
      throw new Error('案件番号が指定されていません。');
    }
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
    setOutputHistory(histories.map(toHistoryRow));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '売上取込データの取得に失敗しました'));
  }, [id, accountingDate]);

  const status = (salesImport?.importStatus ?? '未取込') as ImportStatus;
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
    setOutputHistory((current) => [toHistoryRow(saved), ...current]);
    message.success('Excel出力が完了しました');
  }

  async function markImported() {
    if (!caseId) {
      return;
    }
    const updated = await platformClient.importSales(caseId);
    setSalesImport(updated);
    message.success('アラジン取込済みにしました');
  }

  const previewColumns = (preview?.headers ?? []).map((header) => ({
    title: header,
    dataIndex: header,
    width: 150,
    render: (value: string | number) => value || '-'
  }));

  const outputColumns = [
    { title: '出力日時', dataIndex: 'exportedAt' },
    { title: 'ファイル名', dataIndex: 'fileName' },
    { title: '行数', dataIndex: 'rowCount' },
    { title: '出力者', dataIndex: 'user' },
    { title: 'ステータス', dataIndex: 'status', render: (value: string) => <Tag color="green">{value}</Tag> }
  ];

  return (
    <div className="page sales-import-page">
      <PageHeader title="売上データ取込" breadcrumb={['QuoteFlow', '受注・売上', '売上データ取込']} />
      <Card className="qf-card">
        <Descriptions column={4}>
          <Descriptions.Item label="案件番号">{salesImport?.caseNo ?? id}</Descriptions.Item>
          <Descriptions.Item label="顧客名">{salesImport?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="顧客発注書番号">{salesImport?.customerOrderNo || '-'}</Descriptions.Item>
          <Descriptions.Item label="最終見積金額（税込）">¥{(salesImport?.finalTotalAmount ?? 0).toLocaleString()}</Descriptions.Item>
          <Descriptions.Item label="出荷日付">{preview?.detail['出荷日付'] || '-'}</Descriptions.Item>
          <Descriptions.Item label="売上数量">{preview?.detail['売上数量']?.toLocaleString() ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="売上単価">¥{preview?.detail['売上単価']?.toLocaleString() ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="売上金額">¥{preview?.detail['売上金額']?.toLocaleString() ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <div className="two-column sales-import-top">
        <Card className="qf-card" title="生成前チェック">
          <Space orientation="vertical" size={16} className="sales-import-full">
            <Alert
              type={canGenerate ? 'success' : 'warning'}
              showIcon
              title={canGenerate ? '売上データを生成できます' : '売上データ生成前に確認が必要です'}
              description={!canGenerate && missingText ? `未解決: ${missingText}` : undefined}
            />
            <Descriptions column={2} size="small">
              <Descriptions.Item label="売上計上日">
                <Input
                  type="date"
                  value={accountingDate}
                  onChange={(event) => setAccountingDate(event.target.value)}
                  aria-label="売上計上日"
                />
              </Descriptions.Item>
              <Descriptions.Item label="テンプレート日付">{preview?.detail['売上日付'] ?? '-'}</Descriptions.Item>
            </Descriptions>
            <div className="check-list">
              {(preview?.checks ?? []).map((item) => (
                <div className="check-row" key={item.key}>
                  <CheckCircleOutlined className={item.ok ? 'check-ok' : 'check-ng'} />
                  <div>
                    <strong>{item.label}</strong>
                    <span>{item.detail}</span>
                  </div>
                  <Tag color={item.ok ? 'green' : 'red'}>{item.ok ? 'OK' : 'NG'}</Tag>
                </div>
              ))}
            </div>
            <Space wrap>
              <PermissionButton permission="generateSalesImport" type="primary" icon={<SyncOutlined />} disabled={!preview} onClick={generatePreview}>
                売上データを生成
              </PermissionButton>
              <PermissionButton permission="exportSalesExcel" icon={<FileExcelOutlined />} disabled={previewRows.length === 0 || !canGenerate} onClick={() => void exportExcel()}>
                Excel出力
              </PermissionButton>
              <PermissionButton permission="markSalesImported" icon={<DownloadOutlined />} disabled={previewRows.length === 0 || status === '取込済み'} onClick={() => void markImported()}>
                アラジン取込済みにする
              </PermissionButton>
            </Space>
          </Space>
        </Card>

        <Card className="qf-card" title="売上取込状態">
          <StatusTag status={status} />
          <Alert style={{ marginTop: 16 }} type={status === '取込済み' ? 'success' : 'info'} showIcon title={`現在の状態: ${status}`} />
          <Descriptions column={1} size="small" style={{ marginTop: 16 }}>
            <Descriptions.Item label="売上伝票番号">{salesImport?.salesVoucherNo ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="取込日時">{salesImport?.importedAt ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="取込者">—</Descriptions.Item>
            <Descriptions.Item label="アラジン計上ステータス">{salesImport?.aladdinPostingStatus ?? '-'}</Descriptions.Item>
          </Descriptions>
        </Card>
      </div>

      <Table
        rowKey={(row) => `${row['案件NO']}-${row['商品コード']}`}
        className="qf-card"
        title={() => (
          <Space orientation="vertical" size={2}>
            <Typography.Text strong>売上データ明細プレビュー</Typography.Text>
            <Typography.Text type="secondary">後端 preview が返した列順で表示しています</Typography.Text>
          </Space>
        )}
        columns={previewColumns}
        dataSource={previewRows}
        pagination={false}
        scroll={{ x: 4500 }}
      />

      <Table
        rowKey="key"
        className="qf-card"
        title={() => '出力履歴'}
        columns={outputColumns}
        dataSource={outputHistory}
        pagination={false}
      />
    </div>
  );
}
