import { DownloadOutlined, FileExcelOutlined, FilePdfOutlined, MailOutlined, ReloadOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, EstimateDetail, QuoteDocumentDraft, QuoteLine, QuoteRecipient, QuoteSendHistory, QuoteVersion } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import type { CheckboxChangeEvent } from 'antd/es/checkbox';
import { Alert, Button, Card, Checkbox, Descriptions, Empty, Input, InputNumber, Modal, Select, Space, Spin, Table, Tag, Timeline, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

type EditableQuoteLine = QuoteLine & {
  clientKey: string;
};

type EditableQuoteDocumentDraft = Omit<QuoteDocumentDraft, 'lines'> & {
  lines: EditableQuoteLine[];
};

type LoadingAction = 'load' | 'save' | 'generate' | 'regenerate' | 'excel' | 'pdf' | 'send';

const blank = '—';

const fallbackText = (value?: string | number | null) => {
  if (value === undefined || value === null || value === '') {
    return blank;
  }
  return String(value);
};

const numberFormatter = new Intl.NumberFormat('ja-JP');
const yenFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0
});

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
  return (value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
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
  const [loadingAction, setLoadingAction] = useState<LoadingAction>();
  const [error, setError] = useState('');
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [recipientDraft, setRecipientDraft] = useState<QuoteRecipient>({});

  const selected = useMemo(() => selectedLines(draft), [draft]);
  const activeRecipient = draft?.recipient;
  const sendDisabled = !activeRecipient?.email || !draft?.id || Boolean(loadingAction);

  async function refreshFiles(quoteDraftId?: number) {
    if (!quoteDraftId) {
      setFiles([]);
      return;
    }
    setFiles(await platformClient.listBusinessFiles('quote_draft', String(quoteDraftId)));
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
      setSummary(undefined);
      setDraft(undefined);
      setQuoteVersions([]);
      setEstimateDetail(undefined);
      setOriginalLines([]);
      setFiles([]);
      setSendHistory([]);
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  const updateDraft = (patch: Partial<EditableQuoteDocumentDraft>) => {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  const updateRecipient = (patch: Partial<QuoteRecipient>) => {
    setDraft((current) => (current ? { ...current, recipient: { ...current.recipient, ...patch } } : current));
  };

  const updateLine = (clientKey: string, patch: Partial<EditableQuoteLine>) => {
    setDraft((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        lines: current.lines.map((line) => {
          if (line.clientKey !== clientKey) {
            return line;
          }
          const next = { ...line, ...patch };
          const quantity = Number(next.quantity ?? 0);
          const unitPrice = Number(next.unitPrice ?? 0);
          return { ...next, amount: Math.round(quantity * unitPrice) };
        })
      };
    });
  };

  const runAction = async (action: LoadingAction, task: () => Promise<void>, success: string, failure: string) => {
    setLoadingAction(action);
    try {
      await task();
      message.success(success);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : failure);
    } finally {
      setLoadingAction(undefined);
    }
  };

  const saveCurrentDraft = async () => {
    if (!draft) {
      throw new Error('保存する草稿がありません。');
    }
    const saved = await platformClient.saveQuoteDocumentDraft(draft.caseId, stripDraft(draft));
    const nextDraft = normalizeDraft(saved, draft.caseId);
    setDraft(nextDraft);
    setSendHistory(saved.sendHistory ?? []);
    await refreshFiles(saved.id);
    return nextDraft;
  };

  const saveDraft = async () => {
    await runAction('save', async () => void (await saveCurrentDraft()), '草稿已保存', '草稿保存失败');
  };

  const generateQuote = async () => {
    await runAction(
      'generate',
      async () => {
        if (!draft) {
          throw new Error('生成する草稿がありません。');
        }
        const generated = await platformClient.generateQuoteDocumentFromDraft(draft.caseId, stripDraft(draft));
        const nextDraft = normalizeDraft(generated, draft.caseId);
        setDraft(nextDraft);
        setSendHistory(generated.sendHistory ?? []);
        await refreshFiles(generated.id);
        setEstimateDetail(await platformClient.getEstimateDetail(draft.caseId));
      },
      '报价书已生成',
      '报价书生成失败'
    );
  };

  const regenerateLines = () => {
    if (!draft) {
      return;
    }
    Modal.confirm({
      title: '当前手动修改将被覆盖，是否继续？',
      okText: '继续',
      cancelText: '取消',
      onOk: () => {
        setDraft({ ...draft, lines: originalLines.map((line) => ({ ...line })) });
        message.success('已从成本计算结果重新填充报价明细');
      }
    });
  };

  const ensureSavedDraft = async () => {
    if (!draft?.id) {
      return saveCurrentDraft();
    }
    return draft;
  };

  const exportExcel = async () => {
    await runAction(
      'excel',
      async () => {
        const saved = await ensureSavedDraft();
        if (!saved.id) {
          throw new Error('报价书草稿尚未保存。');
        }
        await platformClient.exportQuoteExcel(saved.id);
        await refreshFiles(saved.id);
      },
      'Excel已生成',
      'Excel下载失败'
    );
  };

  const exportPdf = async () => {
    await runAction(
      'pdf',
      async () => {
        const saved = await ensureSavedDraft();
        if (!saved.id) {
          throw new Error('报价书草稿尚未保存。');
        }
        await platformClient.exportQuotePdf(saved.id);
        await refreshFiles(saved.id);
      },
      'PDF已生成',
      'PDF下载失败'
    );
  };

  const sendToCustomer = () => {
    if (!draft || !activeRecipient?.email || !draft.id) {
      message.error('需要补充收件邮箱并保存草稿。');
      return;
    }
    Modal.confirm({
      title: '发送给客户',
      content: `发送对象：${fallbackText(activeRecipient.name)} <${activeRecipient.email}>，附件类型：PDF`,
      okText: '发送',
      cancelText: '取消',
      onOk: async () => {
        await runAction(
          'send',
          async () => {
            const history = await platformClient.sendQuoteToCustomer(draft.id!, {
              attachmentType: 'PDF',
              recipientName: activeRecipient.name,
              recipientEmail: activeRecipient.email!
            });
            setSendHistory((current) => [history, ...current]);
          },
          '发送记录已登记',
          '发送记录登记失败'
        );
      }
    });
  };

  const openRecipientModal = () => {
    setRecipientDraft(draft?.recipient ?? {});
    setRecipientModalOpen(true);
  };

  const commitRecipient = () => {
    updateRecipient(recipientDraft);
    setRecipientModalOpen(false);
    message.success('抬头信息已补充到当前报价书草稿');
  };

  const lineColumns: ColumnsType<EditableQuoteLine> = [
    {
      title: '输出',
      dataIndex: 'enabled',
      width: 70,
      render: (_, record) => <Checkbox checked={record.enabled} onChange={(event: CheckboxChangeEvent) => updateLine(record.clientKey, { enabled: event.target.checked })} />
    },
    { title: '规格', dataIndex: 'spec', render: (value) => fallbackText(value) },
    { title: '数量', dataIndex: 'quantity', align: 'right', render: (value) => numberFormatter.format(Number(value ?? 0)) },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      align: 'right',
      render: (value, record) => (
        <InputNumber
          className="quote-price-input"
          min={0}
          precision={0}
          value={Number(value ?? 0)}
          onChange={(next) => updateLine(record.clientKey, { unitPrice: Number(next ?? 0) })}
        />
      )
    },
    { title: '金额', dataIndex: 'amount', align: 'right', render: (value) => yenFormatter.format(Number(value ?? 0)) }
  ];

  const fileColumns: ColumnsType<BusinessFile> = [
    { title: '文件名', dataIndex: 'fileName' },
    { title: '类型', dataIndex: 'fileType' },
    { title: '生成时间', dataIndex: 'uploadedAt', render: (value) => fallbackText(value) }
  ];

  if (loadingAction === 'load') {
    return (
      <div className="page quote-preview-page">
        <PageHeader title="概算报价书生成" breadcrumb={['見積案件', '概算見積書生成']} />
        <Card className="qf-card">
          <Spin />
        </Card>
      </div>
    );
  }

  return (
    <div className="page quote-preview-page">
      <PageHeader
        title="概算报价书生成"
        breadcrumb={['見積案件', '概算見積書生成']}
        actions={
          <Space>
            <Button icon={<SaveOutlined />} loading={loadingAction === 'save'} disabled={!draft || Boolean(loadingAction)} onClick={() => void saveDraft()}>
              保存草稿
            </Button>
            <Button type="primary" icon={<FilePdfOutlined />} loading={loadingAction === 'generate'} disabled={!draft || Boolean(loadingAction)} onClick={() => void generateQuote()}>
              生成报价书
            </Button>
          </Space>
        }
      />

      {error ? <Alert type="error" showIcon title="报价书数据无法取得" description={error} /> : null}

      {summary ? <CaseSummaryCard summary={summary} draft={draft} /> : <Empty description="暂无案件数据" />}

      {draft ? <QuoteRoundBindingCard draft={draft} versions={quoteVersions} detail={estimateDetail} /> : null}

      {draft ? (
        <div className="quote-preview-layout">
          <div className="quote-editor-column">
            <Card className="qf-card" title="客户与发送方信息">
              <Descriptions column={1} size="small">
                <Descriptions.Item label="客户公司">{fallbackText(summary?.customerName)}</Descriptions.Item>
                <Descriptions.Item label="客户部门">{fallbackText(draft.recipient.department)}</Descriptions.Item>
                <Descriptions.Item label="客户联系人">{fallbackText(draft.recipient.name)}</Descriptions.Item>
                <Descriptions.Item label="收件邮箱">{fallbackText(draft.recipient.email)}</Descriptions.Item>
                <Descriptions.Item label="我方公司">{blank}</Descriptions.Item>
                <Descriptions.Item label="我方担当">{fallbackText(currentUser()?.displayName)}</Descriptions.Item>
                <Descriptions.Item label="联系电话">{blank}</Descriptions.Item>
              </Descriptions>
              <Button onClick={openRecipientModal}>补充抬头信息</Button>
            </Card>

            <Card className="qf-card" title="报价条件">
              <div className="quote-form-grid">
                <label>
                  <span>交付日期</span>
                  <Input value={draft.deliveryDateText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ deliveryDateText: event.target.value })} />
                </label>
                <label>
                  <span>交付地点</span>
                  <Input value={draft.deliveryPlaceText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ deliveryPlaceText: event.target.value })} />
                </label>
                <label>
                  <span>付款条件</span>
                  <Input value={draft.paymentTermsText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ paymentTermsText: event.target.value })} />
                </label>
                <label>
                  <span>报价有效期</span>
                  <Input value={draft.validUntilText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ validUntilText: event.target.value })} />
                </label>
                <label className="quote-form-full">
                  <span>税金说明</span>
                  <Input value={draft.taxNoteText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ taxNoteText: event.target.value })} />
                </label>
              </div>
            </Card>

            <Card className="qf-card" title="商品规格说明">
              <div className="quote-form-grid">
                <label className="quote-form-full">
                  <span>商品名称</span>
                  <Input value={draft.displayProductName ?? ''} placeholder={blank} onChange={(event) => updateDraft({ displayProductName: event.target.value })} />
                </label>
                <label className="quote-form-full">
                  <span>本体规格</span>
                  <Input.TextArea autoSize={{ minRows: 4 }} value={draft.bodySpecText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ bodySpecText: event.target.value })} />
                </label>
                <label className="quote-form-full">
                  <span>台纸规格</span>
                  <Input.TextArea autoSize={{ minRows: 4 }} value={draft.backingSpecText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ backingSpecText: event.target.value })} />
                </label>
                <label className="quote-form-full">
                  <span>组装方式</span>
                  <Input.TextArea autoSize={{ minRows: 3 }} value={draft.assemblyMethodText ?? ''} placeholder={blank} onChange={(event) => updateDraft({ assemblyMethodText: event.target.value })} />
                </label>
              </div>
            </Card>

            <Card className="qf-card" title="备注">
              <Input.TextArea autoSize={{ minRows: 6 }} value={draft.remarks ?? ''} placeholder={blank} onChange={(event) => updateDraft({ remarks: event.target.value })} />
            </Card>
          </div>

          <div className="quote-output-column">
            <Card
              className="qf-card"
              title="报价明细"
              extra={
                <Button icon={<ReloadOutlined />} loading={loadingAction === 'regenerate'} disabled={originalLines.length === 0 || Boolean(loadingAction)} onClick={regenerateLines}>
                  从成本计算重新生成
                </Button>
              }
            >
              {draft.lines.length > 0 ? <Table rowKey="clientKey" size="small" columns={lineColumns} dataSource={draft.lines} pagination={false} scroll={{ x: 620 }} /> : <Empty description="暂无报价明细" />}
            </Card>

            <Card className="qf-card" title="报价书预览">
              <QuotePaperPreview summary={summary} draft={draft} lines={selected} />
            </Card>

            <Card className="qf-card" title="下载 / 发送操作">
              <Space orientation="vertical" style={{ width: '100%' }}>
                <Select
                  value={activeRecipient?.email || undefined}
                  placeholder="发送对象"
                  options={
                    activeRecipient?.email
                      ? [
                          {
                            value: activeRecipient.email,
                            label: `${fallbackText(activeRecipient.name)} <${activeRecipient.email}>`
                          }
                        ]
                      : []
                  }
                  notFoundContent="暂无收件邮箱"
                />
                <Space wrap>
                  <Button icon={<FileExcelOutlined />} loading={loadingAction === 'excel'} disabled={!draft || Boolean(loadingAction)} onClick={() => void exportExcel()}>
                    下载 Excel
                  </Button>
                  <Button icon={<DownloadOutlined />} loading={loadingAction === 'pdf'} disabled={!draft || Boolean(loadingAction)} onClick={() => void exportPdf()}>
                    下载 PDF
                  </Button>
                  <Button type="primary" icon={<SendOutlined />} loading={loadingAction === 'send'} disabled={sendDisabled} onClick={sendToCustomer}>
                    发送给客户
                  </Button>
                </Space>
                {!activeRecipient?.email ? <Alert showIcon type="warning" title="需要补充收件邮箱后才能发送。" /> : null}
                <Table rowKey="id" size="small" columns={fileColumns} dataSource={files.filter((file) => file.fileType === 'quote_pdf' || file.fileType === 'quote_excel')} pagination={false} />
              </Space>
            </Card>

            <Card className="qf-card" title="发送记录">
              {sendHistory.length > 0 ? (
                <Timeline
                  items={sendHistory.map((item) => ({
                    dot: <MailOutlined />,
                    children: `${fallbackText(item.sentAt)}　${fallbackText(item.recipientName)} <${fallbackText(item.recipientEmail)}>　${fallbackText(item.attachmentType)}　${fallbackText(item.sentBy)}`
                  }))}
                />
              ) : (
                <Empty description="暂无发送记录" />
              )}
            </Card>
          </div>
        </div>
      ) : null}

      <Modal title="补充抬头信息" open={recipientModalOpen} onOk={commitRecipient} onCancel={() => setRecipientModalOpen(false)} okText="保存到当前草稿" cancelText="取消">
        <Space orientation="vertical" style={{ width: '100%' }}>
          <Input placeholder="客户部门" value={recipientDraft.department ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, department: event.target.value }))} />
          <Input placeholder="客户联系人" value={recipientDraft.name ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, name: event.target.value }))} />
          <Input placeholder="收件邮箱" value={recipientDraft.email ?? ''} onChange={(event) => setRecipientDraft((current) => ({ ...current, email: event.target.value }))} />
        </Space>
      </Modal>
    </div>
  );
}

function CaseSummaryCard({ summary, draft }: { summary: CaseSummary; draft?: EditableQuoteDocumentDraft }) {
  const quantities = draft?.lines?.map((line) => line.quantity).filter((quantity) => Number.isFinite(quantity) && quantity > 0) ?? [];
  return (
    <Card className="qf-card quote-case-summary-card">
      <div className="quote-case-summary-main">
        <div>
          <span className="muted">案件编号</span>
          <strong>{fallbackText(summary.caseNo)}</strong>
        </div>
        <Tag color="gold">{fallbackText(draft?.status || summary.statusLabel || summary.status)}</Tag>
      </div>
      <div className="quote-summary-chip-row">
        <span>客户：{fallbackText(summary.customerName)}</span>
        <span>客户联系人：{fallbackText(draft?.recipient?.name)}</span>
        <span>我方担当：{fallbackText(currentUser()?.displayName)}</span>
        <span>报价日期：{fallbackText(draft?.quoteDate)}</span>
        <span>商品：{fallbackText(summary.productName)}</span>
        <span>数量候选：{quantities.length ? quantities.map((quantity) => numberFormatter.format(quantity)).join(' / ') : blank}</span>
      </div>
      <Alert showIcon type="info" title="客户信息如需变更，请返回案件信息修改" />
    </Card>
  );
}

function QuoteRoundBindingCard({
  draft,
  versions,
  detail
}: {
  draft: EditableQuoteDocumentDraft;
  versions: QuoteVersion[];
  detail?: EstimateDetail;
}) {
  const version = versions.find((item) => item.quoteVersionId === draft.quoteVersionId);
  const linkedDocument =
    detail?.quoteDocuments.find((document) => document.quoteDocumentId === draft.quoteDocumentId) ??
    detail?.quoteDocuments.find((document) => document.quoteVersionId === draft.quoteVersionId);
  return (
    <Card className="qf-card quote-round-binding-card">
      <Descriptions column={4} size="small" bordered>
        <Descriptions.Item label="見積ラウンド">
          <Space size={6}>
            <span>{fallbackText(version?.versionNo ?? draft.quoteVersionId)}</span>
            {version?.status ? <Tag color={version.status === '鐝捐' ? 'blue' : 'default'}>{version.status}</Tag> : null}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="quoteVersionId">{fallbackText(draft.quoteVersionId)}</Descriptions.Item>
        <Descriptions.Item label="source sheet">{linkedDocument?.quantity ? String(linkedDocument.quantity) : blank}</Descriptions.Item>
        <Descriptions.Item label="quote document">{linkedDocument ? `#${linkedDocument.quoteDocumentId}` : '未生成'}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

function QuotePaperPreview({ summary, draft, lines }: { summary?: CaseSummary; draft: EditableQuoteDocumentDraft; lines: EditableQuoteLine[] }) {
  const remarks = splitLines(draft.remarks);
  const bodySpecs = splitLines(draft.bodySpecText);
  const backingSpecs = splitLines(draft.backingSpecText);
  const assemblySpecs = splitLines(draft.assemblyMethodText);

  return (
    <div className="quote-paper">
      <h1>报价书</h1>
      <div className="quote-paper-top">
        <div className="quote-paper-recipient">
          <p>
            {fallbackText(summary?.customerName)}　{fallbackText(draft.recipient.name)} 様
          </p>
          <p>
            {fallbackText(draft.recipient.department)}　{fallbackText(draft.recipient.name)} 様
          </p>
        </div>
        <div className="quote-paper-sender">
          <span>报价日期：{fallbackText(draft.quoteDate)}</span>
          <span>有效期：{fallbackText(draft.validUntilText)}</span>
          <span>TCP 株式会社</span>
          <span>担当：{fallbackText(currentUser()?.displayName)}</span>
        </div>
      </div>

      <p>下记内容谨此报价。</p>

      <div className="quote-paper-condition-grid">
        <span>交付日期</span>
        <strong>{fallbackText(draft.deliveryDateText)}</strong>
        <span>交付地点</span>
        <strong>{fallbackText(draft.deliveryPlaceText)}</strong>
        <span>付款条件</span>
        <strong>{fallbackText(draft.paymentTermsText)}</strong>
        <span>税金说明</span>
        <strong>{fallbackText(draft.taxNoteText)}</strong>
      </div>

      <div className="quote-paper-product-name">
        <span>商品名</span>
        <strong>{fallbackText(draft.displayProductName || summary?.productName)}</strong>
      </div>

      <table className="quote-paper-lines">
        <thead>
          <tr>
            <th>规格</th>
            <th>数量</th>
            <th>单价（未税）</th>
            <th>金额（未税）</th>
          </tr>
        </thead>
        <tbody>
          {lines.length > 0 ? (
            lines.map((line) => (
              <tr key={line.clientKey}>
                <td>{fallbackText(line.spec)}</td>
                <td>{numberFormatter.format(line.quantity)}</td>
                <td>{yenFormatter.format(Number(line.unitPrice ?? 0))}</td>
                <td>{yenFormatter.format(Number(line.amount ?? 0))}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4}>{blank}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="quote-paper-detail-grid">
        <div>
          <h3>商品规格说明</h3>
          <PreviewTextBlock title="本体规格" lines={bodySpecs} />
          <PreviewTextBlock title="台纸规格" lines={backingSpecs} />
          <PreviewTextBlock title="组装方式" lines={assemblySpecs} />
          <h3>备注</h3>
          {remarks.length > 0 ? (
            <ul>
              {remarks.map((line) => (
                <li key={line}>・{line}</li>
              ))}
            </ul>
          ) : (
            <p>{blank}</p>
          )}
        </div>
        <table className="quote-paper-total">
          <tbody>
            <tr>
              <th>小计（未税）</th>
              <td>{blank}</td>
            </tr>
            <tr>
              <th>税额（—%）</th>
              <td>{blank}</td>
            </tr>
            <tr>
              <th>合计（含税）</th>
              <td>{blank}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PreviewTextBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="quote-paper-spec">
      <strong>{title}</strong>
      {lines.length > 0 ? lines.map((line) => <span key={line}>{line}</span>) : <span>{blank}</span>}
    </div>
  );
}
