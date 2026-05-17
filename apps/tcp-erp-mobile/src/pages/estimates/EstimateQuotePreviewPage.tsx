import { FileExcelOutlined, FilePdfOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import type { BusinessFile, EstimateDetail, QuoteDocumentDraft, QuoteLine, QuoteRecipient, QuoteVersion } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Checkbox, Empty, Input, InputNumber, Modal, Space, Table, Tabs, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { currentUser } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { blank, display, numberFormatter, yenFormatter } from '../../components/format';
import { platformClient } from '../../services/platformClient';

type EditableQuoteLine = QuoteLine & { clientKey: string };
type EditableQuoteDocumentDraft = Omit<QuoteDocumentDraft, 'lines'> & { lines: EditableQuoteLine[] };
type LoadingAction = 'load' | 'save' | 'generate' | 'excel';

function normalizeDraft(draft: QuoteDocumentDraft, caseId: number): EditableQuoteDocumentDraft {
  return {
    ...draft,
    caseId,
    recipient: draft.recipient ?? {},
    lines: (draft.lines ?? []).map((line, index) => ({
      ...line,
      enabled: line.enabled ?? true,
      spec: line.spec ?? '',
      quantity: Number(line.quantity ?? 0),
      unitPrice: Number(line.unitPrice ?? 0),
      amount: Number(line.amount ?? 0),
      clientKey: String(line.id ?? line.sourceSheetId ?? `${line.quantity ?? 0}-${index}`)
    }))
  };
}

function stripDraft(draft: EditableQuoteDocumentDraft): QuoteDocumentDraft {
  return {
    ...draft,
    lines: draft.lines.map(({ clientKey: _clientKey, ...line }) => ({
      ...line,
      amount: Math.round(Number(line.quantity ?? 0) * Number(line.unitPrice ?? 0))
    }))
  };
}

function selectedLines(draft?: EditableQuoteDocumentDraft) {
  return (draft?.lines ?? []).filter((line) => line.enabled);
}

function splitLines(value?: string) {
  return (value ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
}

export function EstimateQuotePreviewPage() {
  const { id = '' } = useParams();
  const [summary, setSummary] = useState<CaseSummary>();
  const [draft, setDraft] = useState<EditableQuoteDocumentDraft>();
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [estimateDetail, setEstimateDetail] = useState<EstimateDetail>();
  const [originalLines, setOriginalLines] = useState<EditableQuoteLine[]>([]);
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [loadingAction, setLoadingAction] = useState<LoadingAction | undefined>('load');
  const [error, setError] = useState('');
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [recipientDraft, setRecipientDraft] = useState<QuoteRecipient>({});

  const selected = useMemo(() => selectedLines(draft), [draft]);

  async function refreshFiles(quoteDraftId?: number) {
    setFiles(quoteDraftId ? await platformClient.listBusinessFiles('quote_draft', String(quoteDraftId)) : []);
  }

  async function load() {
    setLoadingAction('load');
    setError('');
    try {
      const caseRecord = await platformClient.getCaseByNo(id);
      const [apiDraft, versions, detail] = await Promise.all([
        platformClient.getQuoteDocumentDraft(caseRecord.caseId),
        platformClient.listQuoteVersions(caseRecord.caseId),
        platformClient.getEstimateDetail(caseRecord.caseId)
      ]);
      const nextDraft = normalizeDraft(apiDraft, caseRecord.caseId);
      setSummary(caseRecord);
      setDraft(nextDraft);
      setQuoteVersions(versions);
      setEstimateDetail(detail);
      setOriginalLines(nextDraft.lines.map((line) => ({ ...line })));
      await refreshFiles(apiDraft.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '御見積書データを取得できません。');
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  const updateDraft = (patch: Partial<EditableQuoteDocumentDraft>) => setDraft((current) => (current ? { ...current, ...patch } : current));
  const updateRecipient = (patch: Partial<QuoteRecipient>) => setDraft((current) => (current ? { ...current, recipient: { ...current.recipient, ...patch } } : current));
  const updateLine = (clientKey: string, patch: Partial<EditableQuoteLine>) => {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        lines: current.lines.map((line) => {
          if (line.clientKey !== clientKey) return line;
          const next = { ...line, ...patch };
          return { ...next, amount: Math.round(Number(next.quantity ?? 0) * Number(next.unitPrice ?? 0)) };
        })
      };
    });
  };

  async function runAction(action: LoadingAction, task: () => Promise<void>, success: string, failure: string) {
    setLoadingAction(action);
    try {
      await task();
      message.success(success);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : failure);
    } finally {
      setLoadingAction(undefined);
    }
  }

  async function saveCurrentDraft() {
    if (!draft) throw new Error('保存する草稿がありません。');
    const saved = await platformClient.saveQuoteDocumentDraft(draft.caseId, stripDraft(draft));
    const nextDraft = normalizeDraft(saved, draft.caseId);
    setDraft(nextDraft);
    await refreshFiles(saved.id);
    return nextDraft;
  }

  const saveDraft = () => runAction('save', async () => void (await saveCurrentDraft()), '下書きを保存しました', '下書き保存に失敗しました');
  const generateQuote = () => runAction('generate', async () => {
    if (!draft) throw new Error('生成する草稿がありません。');
    const generated = await platformClient.generateQuoteDocumentFromDraft(draft.caseId, stripDraft(draft));
    const nextDraft = normalizeDraft(generated, draft.caseId);
    setDraft(nextDraft);
    await refreshFiles(generated.id);
    setEstimateDetail(await platformClient.getEstimateDetail(draft.caseId));
  }, '御見積書を生成しました', '御見積書の生成に失敗しました');

  const ensureSavedDraft = async () => draft?.id ? draft : saveCurrentDraft();
  const exportExcel = () => runAction('excel', async () => {
    const saved = await ensureSavedDraft();
    if (!saved.id) throw new Error('御見積書の下書きがまだ保存されていません。');
    await platformClient.exportQuoteExcel(saved.id);
    await refreshFiles(saved.id);
  }, 'Excel を生成しました', 'Excel のダウンロードに失敗しました');

  const lineColumns: ColumnsType<EditableQuoteLine> = [
    { title: '出力', dataIndex: 'enabled', width: 70, render: (_, record) => <Checkbox checked={record.enabled} onChange={(event) => updateLine(record.clientKey, { enabled: event.target.checked })} /> },
    { title: '仕様', dataIndex: 'spec', width: 180, render: (value) => display(value) },
    { title: '数量', dataIndex: 'quantity', align: 'right', width: 120, render: (value) => numberFormatter.format(Number(value ?? 0)) },
    { title: '単価', dataIndex: 'unitPrice', align: 'right', width: 130, render: (value, record) => <InputNumber min={0} precision={0} value={Number(value ?? 0)} onChange={(next) => updateLine(record.clientKey, { unitPrice: Number(next ?? 0) })} /> },
    { title: '金額', dataIndex: 'amount', align: 'right', width: 140, render: (value) => yenFormatter.format(Number(value ?? 0)) }
  ];

  return (
    <MobilePage
      title="概算御見積書作成"
      breadcrumb={['見積案件', id]}
      loading={loadingAction === 'load'}
      error={error}
      backTo={`/estimates/${encodeURIComponent(id)}/calculation`}
      actions={
        <>
          <Button icon={<SaveOutlined />} loading={loadingAction === 'save'} disabled={!draft || Boolean(loadingAction)} onClick={() => void saveDraft()}>保存</Button>
          <Button type="primary" icon={<FilePdfOutlined />} loading={loadingAction === 'generate'} disabled={!draft || Boolean(loadingAction)} onClick={() => void generateQuote()}>生成</Button>
        </>
      }
    >
      {summary && draft ? (
        <Card className="qf-card" title="案件概要">
          <DataRows rows={[
            { label: '案件番号', value: summary.caseNo },
            { label: '顧客', value: summary.customerName },
            { label: '商品', value: summary.productName },
            { label: 'ステータス', value: <StatusTag status={draft.status || summary.statusLabel || summary.status} /> },
            { label: '見積ラウンド', value: display(quoteVersions.find((item) => item.quoteVersionId === draft.quoteVersionId)?.versionNo ?? draft.quoteVersionId) },
                      { label: '御見積書', value: display(estimateDetail?.quoteDocuments.find((doc) => doc.quoteDocumentId === draft.quoteDocumentId)?.quoteDocumentId) }
          ]} />
        </Card>
      ) : null}

      {draft ? (
        <Tabs
          items={[
            {
              key: 'edit',
              label: '編集',
              children: (
                <div className="mobile-card-grid">
                  <Card className="qf-card" title="顧客・差出人情報">
                    <DataRows rows={[
                      { label: '顧客会社', value: display(summary?.customerName) },
                      { label: '顧客部署', value: display(draft.recipient.department) },
                      { label: '顧客担当者', value: display(draft.recipient.name) },
                      { label: '送付先メール', value: display(draft.recipient.email) },
                      { label: '我方担当', value: display(currentUser()?.displayName) }
                    ]} />
                    <Button onClick={() => { setRecipientDraft(draft.recipient ?? {}); setRecipientModalOpen(true); }}>宛名情報を補足</Button>
                  </Card>
                  <Card className="qf-card" title="見積条件">
                    <div className="mobile-form-grid">
                      <Input value={draft.deliveryDateText ?? ''} placeholder="納期" onChange={(event) => updateDraft({ deliveryDateText: event.target.value })} />
                      <Input value={draft.deliveryPlaceText ?? ''} placeholder="納品場所" onChange={(event) => updateDraft({ deliveryPlaceText: event.target.value })} />
                      <Input value={draft.paymentTermsText ?? ''} placeholder="支払条件" onChange={(event) => updateDraft({ paymentTermsText: event.target.value })} />
                      <Input value={draft.validUntilText ?? ''} placeholder="見積有効期限" onChange={(event) => updateDraft({ validUntilText: event.target.value })} />
                      <Input value={draft.taxNoteText ?? ''} placeholder="税金に関する注記" onChange={(event) => updateDraft({ taxNoteText: event.target.value })} />
                    </div>
                  </Card>
                  <Card className="qf-card" title="商品仕様説明">
                    <Space orientation="vertical" className="full-width">
                      <Input value={draft.displayProductName ?? ''} placeholder="商品名称" onChange={(event) => updateDraft({ displayProductName: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 4 }} value={draft.bodySpecText ?? ''} placeholder="本体仕様" onChange={(event) => updateDraft({ bodySpecText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 4 }} value={draft.backingSpecText ?? ''} placeholder="台紙仕様" onChange={(event) => updateDraft({ backingSpecText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 3 }} value={draft.assemblyMethodText ?? ''} placeholder="組立方法" onChange={(event) => updateDraft({ assemblyMethodText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 5 }} value={draft.remarks ?? ''} placeholder="備考" onChange={(event) => updateDraft({ remarks: event.target.value })} />
                    </Space>
                  </Card>
                </div>
              )
            },
            {
              key: 'lines',
              label: '明細',
              children: (
                <div className="mobile-card-grid">
                  <Card
                    className="qf-card"
                    title="見積明細"
                    extra={<Button icon={<ReloadOutlined />} disabled={!originalLines.length || Boolean(loadingAction)} onClick={() => setDraft({ ...draft, lines: originalLines.map((line) => ({ ...line })) })}>再生成</Button>}
                  >
                    {draft.lines.length ? <Table rowKey="clientKey" size="small" columns={lineColumns} dataSource={draft.lines} pagination={false} scroll={{ x: 650 }} /> : <Empty description="見積明細はまだありません" />}
                  </Card>
                  <Card className="qf-card" title="ダウンロード">
                    <Space orientation="vertical" className="full-width">
                      <Space wrap>
                        <Button icon={<FileExcelOutlined />} loading={loadingAction === 'excel'} disabled={!draft || Boolean(loadingAction)} onClick={() => void exportExcel()}>Excel をダウンロード</Button>
                      </Space>
                      <Table rowKey="id" size="small" columns={[
                        { title: 'ファイル名', dataIndex: 'fileName' },
                        { title: '種別', dataIndex: 'fileType' },
                        { title: '生成日時', dataIndex: 'uploadedAt', render: display }
                      ]} dataSource={files.filter((file) => file.fileType === 'quote_excel')} pagination={false} scroll={{ x: 520 }} />
                    </Space>
                  </Card>
                </div>
              )
            },
            {
              key: 'preview',
              label: 'プレビュー',
              children: (
                <Card className="qf-card" title="御見積書プレビュー">
                  <QuotePaperPreview summary={summary} draft={draft} lines={selected} />
                </Card>
              )
            }
          ]}
        />
      ) : null}

      <Modal title="宛名情報を補足" open={recipientModalOpen} onOk={() => { updateRecipient(recipientDraft); setRecipientModalOpen(false); message.success('宛名情報を現在の御見積書下書きへ反映しました'); }} onCancel={() => setRecipientModalOpen(false)} okText="現在の下書きへ保存" cancelText="キャンセル">
        <Space orientation="vertical" className="full-width">
          <Input placeholder="顧客部署" value={recipientDraft.department ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, department: event.target.value }))} />
          <Input placeholder="顧客担当者" value={recipientDraft.name ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, name: event.target.value }))} />
          <Input placeholder="送付先メール" value={recipientDraft.email ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, email: event.target.value }))} />
        </Space>
      </Modal>
    </MobilePage>
  );
}

function QuotePaperPreview({ summary, draft, lines }: { summary?: CaseSummary; draft: EditableQuoteDocumentDraft; lines: EditableQuoteLine[] }) {
  const remarks = splitLines(draft.remarks);
  const bodySpecs = splitLines(draft.bodySpecText);
  return (
    <div className="quote-paper-scroll">
      <div className="quote-paper-mobile">
        <h1>御見積書</h1>
        <p><strong>{display(summary?.customerName)} {display(draft.recipient.name)} 様</strong></p>
        <p>見積日：{display(draft.quoteDate)} / 有効期限：{display(draft.validUntilText)}</p>
        <p>担当：{display(currentUser()?.displayName)}</p>
        <table>
          <tbody>
            <tr><th>納期</th><td>{display(draft.deliveryDateText)}</td><th>納品場所</th><td>{display(draft.deliveryPlaceText)}</td></tr>
            <tr><th>支払条件</th><td>{display(draft.paymentTermsText)}</td><th>税金に関する注記</th><td>{display(draft.taxNoteText)}</td></tr>
            <tr><th>商品名</th><td colSpan={3}>{display(draft.displayProductName || summary?.productName)}</td></tr>
          </tbody>
        </table>
        <table style={{ marginTop: 16 }}>
          <thead><tr><th>仕様</th><th>数量</th><th>単価（税抜）</th><th>金額（税抜）</th></tr></thead>
          <tbody>
            {lines.length ? lines.map((line) => (
              <tr key={line.clientKey}>
                <td>{display(line.spec)}</td>
                <td>{numberFormatter.format(line.quantity)}</td>
                <td>{yenFormatter.format(Number(line.unitPrice ?? 0))}</td>
                <td>{yenFormatter.format(Number(line.amount ?? 0))}</td>
              </tr>
            )) : <tr><td colSpan={4}>{blank}</td></tr>}
          </tbody>
        </table>
        <h3>商品仕様説明</h3>
        {bodySpecs.length ? bodySpecs.map((line) => <p key={line}>{line}</p>) : <p>{blank}</p>}
        <h3>備考</h3>
        {remarks.length ? remarks.map((line) => <p key={line}>・{line}</p>) : <p>{blank}</p>}
      </div>
    </div>
  );
}
