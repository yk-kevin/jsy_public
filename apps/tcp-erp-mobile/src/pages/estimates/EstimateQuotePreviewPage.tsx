import { DownloadOutlined, FileExcelOutlined, FilePdfOutlined, MailOutlined, ReloadOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, EstimateDetail, QuoteDocumentDraft, QuoteLine, QuoteRecipient, QuoteSendHistory, QuoteVersion } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Alert, Button, Card, Checkbox, Empty, Input, InputNumber, Modal, Select, Space, Table, Tabs, Timeline, message } from 'antd';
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
type LoadingAction = 'load' | 'save' | 'generate' | 'excel' | 'pdf' | 'send';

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
  const [sendHistory, setSendHistory] = useState<QuoteSendHistory[]>([]);
  const [loadingAction, setLoadingAction] = useState<LoadingAction | undefined>('load');
  const [error, setError] = useState('');
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [recipientDraft, setRecipientDraft] = useState<QuoteRecipient>({});

  const selected = useMemo(() => selectedLines(draft), [draft]);
  const activeRecipient = draft?.recipient;
  const sendDisabled = !activeRecipient?.email || !draft?.id || Boolean(loadingAction);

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
      setSendHistory(apiDraft.sendHistory ?? []);
      await refreshFiles(apiDraft.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '报价书数据无法取得。');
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
    setSendHistory(saved.sendHistory ?? []);
    await refreshFiles(saved.id);
    return nextDraft;
  }

  const saveDraft = () => runAction('save', async () => void (await saveCurrentDraft()), '草稿已保存', '草稿保存失败');
  const generateQuote = () => runAction('generate', async () => {
    if (!draft) throw new Error('生成する草稿がありません。');
    const generated = await platformClient.generateQuoteDocumentFromDraft(draft.caseId, stripDraft(draft));
    const nextDraft = normalizeDraft(generated, draft.caseId);
    setDraft(nextDraft);
    setSendHistory(generated.sendHistory ?? []);
    await refreshFiles(generated.id);
    setEstimateDetail(await platformClient.getEstimateDetail(draft.caseId));
  }, '报价书已生成', '报价书生成失败');

  const ensureSavedDraft = async () => draft?.id ? draft : saveCurrentDraft();
  const exportExcel = () => runAction('excel', async () => {
    const saved = await ensureSavedDraft();
    if (!saved.id) throw new Error('报价书草稿尚未保存。');
    await platformClient.exportQuoteExcel(saved.id);
    await refreshFiles(saved.id);
  }, 'Excel已生成', 'Excel下载失败');
  const exportPdf = () => runAction('pdf', async () => {
    const saved = await ensureSavedDraft();
    if (!saved.id) throw new Error('报价书草稿尚未保存。');
    await platformClient.exportQuotePdf(saved.id);
    await refreshFiles(saved.id);
  }, 'PDF已生成', 'PDF下载失败');

  const sendToCustomer = () => {
    if (!draft || !activeRecipient?.email || !draft.id) {
      message.error('需要补充收件邮箱并保存草稿。');
      return;
    }
    Modal.confirm({
      title: '发送给客户',
      content: `发送对象：${display(activeRecipient.name)} <${activeRecipient.email}>，附件类型：PDF`,
      okText: '发送',
      cancelText: '取消',
      onOk: async () => {
        await runAction('send', async () => {
          const history = await platformClient.sendQuoteToCustomer(draft.id!, {
            attachmentType: 'PDF',
            recipientName: activeRecipient.name,
            recipientEmail: activeRecipient.email!
          });
          setSendHistory((current) => [history, ...current]);
        }, '发送记录已登记', '发送记录登记失败');
      }
    });
  };

  const lineColumns: ColumnsType<EditableQuoteLine> = [
    { title: '输出', dataIndex: 'enabled', width: 70, render: (_, record) => <Checkbox checked={record.enabled} onChange={(event) => updateLine(record.clientKey, { enabled: event.target.checked })} /> },
    { title: '规格', dataIndex: 'spec', width: 180, render: (value) => display(value) },
    { title: '数量', dataIndex: 'quantity', align: 'right', width: 120, render: (value) => numberFormatter.format(Number(value ?? 0)) },
    { title: '单价', dataIndex: 'unitPrice', align: 'right', width: 130, render: (value, record) => <InputNumber min={0} precision={0} value={Number(value ?? 0)} onChange={(next) => updateLine(record.clientKey, { unitPrice: Number(next ?? 0) })} /> },
    { title: '金额', dataIndex: 'amount', align: 'right', width: 140, render: (value) => yenFormatter.format(Number(value ?? 0)) }
  ];

  return (
    <MobilePage
      title="概算报价书生成"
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
            { label: 'quote document', value: display(estimateDetail?.quoteDocuments.find((doc) => doc.quoteDocumentId === draft.quoteDocumentId)?.quoteDocumentId) }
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
                  <Card className="qf-card" title="客户与发送方信息">
                    <DataRows rows={[
                      { label: '客户公司', value: display(summary?.customerName) },
                      { label: '客户部门', value: display(draft.recipient.department) },
                      { label: '客户联系人', value: display(draft.recipient.name) },
                      { label: '收件邮箱', value: display(draft.recipient.email) },
                      { label: '我方担当', value: display(currentUser()?.displayName) }
                    ]} />
                    <Button onClick={() => { setRecipientDraft(draft.recipient ?? {}); setRecipientModalOpen(true); }}>补充抬头信息</Button>
                  </Card>
                  <Card className="qf-card" title="报价条件">
                    <div className="mobile-form-grid">
                      <Input value={draft.deliveryDateText ?? ''} placeholder="交付日期" onChange={(event) => updateDraft({ deliveryDateText: event.target.value })} />
                      <Input value={draft.deliveryPlaceText ?? ''} placeholder="交付地点" onChange={(event) => updateDraft({ deliveryPlaceText: event.target.value })} />
                      <Input value={draft.paymentTermsText ?? ''} placeholder="付款条件" onChange={(event) => updateDraft({ paymentTermsText: event.target.value })} />
                      <Input value={draft.validUntilText ?? ''} placeholder="报价有效期" onChange={(event) => updateDraft({ validUntilText: event.target.value })} />
                      <Input value={draft.taxNoteText ?? ''} placeholder="税金说明" onChange={(event) => updateDraft({ taxNoteText: event.target.value })} />
                    </div>
                  </Card>
                  <Card className="qf-card" title="商品规格说明">
                    <Space orientation="vertical" className="full-width">
                      <Input value={draft.displayProductName ?? ''} placeholder="商品名称" onChange={(event) => updateDraft({ displayProductName: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 4 }} value={draft.bodySpecText ?? ''} placeholder="本体规格" onChange={(event) => updateDraft({ bodySpecText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 4 }} value={draft.backingSpecText ?? ''} placeholder="台纸规格" onChange={(event) => updateDraft({ backingSpecText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 3 }} value={draft.assemblyMethodText ?? ''} placeholder="组装方式" onChange={(event) => updateDraft({ assemblyMethodText: event.target.value })} />
                      <Input.TextArea autoSize={{ minRows: 5 }} value={draft.remarks ?? ''} placeholder="备注" onChange={(event) => updateDraft({ remarks: event.target.value })} />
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
                    title="报价明细"
                    extra={<Button icon={<ReloadOutlined />} disabled={!originalLines.length || Boolean(loadingAction)} onClick={() => setDraft({ ...draft, lines: originalLines.map((line) => ({ ...line })) })}>再生成</Button>}
                  >
                    {draft.lines.length ? <Table rowKey="clientKey" size="small" columns={lineColumns} dataSource={draft.lines} pagination={false} scroll={{ x: 650 }} /> : <Empty description="暂无报价明细" />}
                  </Card>
                  <Card className="qf-card" title="下载 / 发送操作">
                    <Space orientation="vertical" className="full-width">
                      <Select value={activeRecipient?.email || undefined} placeholder="发送对象" options={activeRecipient?.email ? [{ value: activeRecipient.email, label: `${display(activeRecipient.name)} <${activeRecipient.email}>` }] : []} notFoundContent="暂无收件邮箱" />
                      <Space wrap>
                        <Button icon={<FileExcelOutlined />} loading={loadingAction === 'excel'} disabled={!draft || Boolean(loadingAction)} onClick={() => void exportExcel()}>下载 Excel</Button>
                        <Button icon={<DownloadOutlined />} loading={loadingAction === 'pdf'} disabled={!draft || Boolean(loadingAction)} onClick={() => void exportPdf()}>下载 PDF</Button>
                        <Button type="primary" icon={<SendOutlined />} loading={loadingAction === 'send'} disabled={sendDisabled} onClick={sendToCustomer}>发送给客户</Button>
                      </Space>
                      {!activeRecipient?.email ? <Alert showIcon type="warning" title="需要补充收件邮箱后才能发送。" /> : null}
                      <Table rowKey="id" size="small" columns={[
                        { title: '文件名', dataIndex: 'fileName' },
                        { title: '类型', dataIndex: 'fileType' },
                        { title: '生成时间', dataIndex: 'uploadedAt', render: display }
                      ]} dataSource={files.filter((file) => file.fileType === 'quote_pdf' || file.fileType === 'quote_excel')} pagination={false} scroll={{ x: 520 }} />
                    </Space>
                  </Card>
                  <Card className="qf-card" title="发送记录">
                    {sendHistory.length ? <Timeline items={sendHistory.map((item) => ({ dot: <MailOutlined />, children: `${display(item.sentAt)} ${display(item.recipientName)} <${display(item.recipientEmail)}> ${display(item.attachmentType)} ${display(item.sentBy)}` }))} /> : <Empty description="暂无发送记录" />}
                  </Card>
                </div>
              )
            },
            {
              key: 'preview',
              label: '预览',
              children: (
                <Card className="qf-card" title="报价书预览">
                  <QuotePaperPreview summary={summary} draft={draft} lines={selected} />
                </Card>
              )
            }
          ]}
        />
      ) : null}

      <Modal title="补充抬头信息" open={recipientModalOpen} onOk={() => { updateRecipient(recipientDraft); setRecipientModalOpen(false); message.success('抬头信息已补充到当前报价书草稿'); }} onCancel={() => setRecipientModalOpen(false)} okText="保存到当前草稿" cancelText="取消">
        <Space orientation="vertical" className="full-width">
          <Input placeholder="客户部门" value={recipientDraft.department ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, department: event.target.value }))} />
          <Input placeholder="客户联系人" value={recipientDraft.name ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, name: event.target.value }))} />
          <Input placeholder="收件邮箱" value={recipientDraft.email ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, email: event.target.value }))} />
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
        <h1>报价书</h1>
        <p><strong>{display(summary?.customerName)} {display(draft.recipient.name)} 様</strong></p>
        <p>报价日期：{display(draft.quoteDate)} / 有效期：{display(draft.validUntilText)}</p>
        <p>担当：{display(currentUser()?.displayName)}</p>
        <table>
          <tbody>
            <tr><th>交付日期</th><td>{display(draft.deliveryDateText)}</td><th>交付地点</th><td>{display(draft.deliveryPlaceText)}</td></tr>
            <tr><th>付款条件</th><td>{display(draft.paymentTermsText)}</td><th>税金说明</th><td>{display(draft.taxNoteText)}</td></tr>
            <tr><th>商品名</th><td colSpan={3}>{display(draft.displayProductName || summary?.productName)}</td></tr>
          </tbody>
        </table>
        <table style={{ marginTop: 16 }}>
          <thead><tr><th>规格</th><th>数量</th><th>单价（未税）</th><th>金额（未税）</th></tr></thead>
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
        <h3>商品规格说明</h3>
        {bodySpecs.length ? bodySpecs.map((line) => <p key={line}>{line}</p>) : <p>{blank}</p>}
        <h3>备注</h3>
        {remarks.length ? remarks.map((line) => <p key={line}>・{line}</p>) : <p>{blank}</p>}
      </div>
    </div>
  );
}
