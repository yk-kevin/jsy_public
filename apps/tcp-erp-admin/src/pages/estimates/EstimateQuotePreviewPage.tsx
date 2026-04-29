import { DeleteOutlined, DownloadOutlined, EditOutlined, FilePdfOutlined, LockOutlined, MailOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, EstimateDetail, QuoteDocumentDraft, QuoteLine, QuoteRecipient, QuoteSendHistory, QuoteVersion } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Alert, Button, Card, Checkbox, Descriptions, Empty, Input, InputNumber, Modal, Select, Space, Spin, Tag, Timeline, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

type EditableQuoteLine = QuoteLine & {
  clientKey: string;
};

type EditableQuoteDocumentDraft = Omit<QuoteDocumentDraft, 'lines'> & {
  lines: EditableQuoteLine[];
};

type LoadingAction = 'load' | 'save' | 'generate' | 'regenerate' | 'pdf' | 'send';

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
      amount: Number(line.amount ?? Math.round(Number(line.quantity ?? 0) * Number(line.unitPrice ?? 0)))
    }))
  };
}

function selectedLines(draft?: EditableQuoteDocumentDraft) {
  return (draft?.lines ?? []).filter((line) => line.enabled);
}

function formatDeliveryText(summary: CaseSummary) {
  if (summary.expectedDeliveryStartDate && summary.expectedDeliveryEndDate) {
    return `${summary.expectedDeliveryStartDate} - ${summary.expectedDeliveryEndDate}`;
  }
  return summary.expectedDeliveryDate ?? summary.expectedDeliveryStartDate ?? summary.expectedDeliveryEndDate ?? '';
}

function applyDraftDefaults(draft: EditableQuoteDocumentDraft, summary: CaseSummary): EditableQuoteDocumentDraft {
  return {
    ...draft,
    displayProductName: draft.displayProductName || summary.productName || '',
    deliveryDateText: draft.deliveryDateText || formatDeliveryText(summary)
  };
}

function quoteDocumentRoute(caseNo: string, quoteVersionId?: number) {
  const query = quoteVersionId ? `?quoteVersionId=${quoteVersionId}` : '';
  return `/estimates/${caseNo}/quote-document${query}`;
}

function quoteEditorRoute(caseNo: string, quoteVersionId?: number) {
  const query = quoteVersionId ? `?quoteVersionId=${quoteVersionId}` : '';
  return `/estimates/${caseNo}/quote-preview${query}`;
}

async function fetchQuotePageData(caseNo: string, quoteVersionIdParam: string | null, options: { preferGeneratedFallback?: boolean } = {}) {
  const caseRecord = await platformClient.getCaseByNo(caseNo);
  const [versions, detail] = await Promise.all([
    platformClient.listQuoteVersions(caseRecord.caseId),
    platformClient.getEstimateDetail(caseRecord.caseId)
  ]);
  const requestedQuoteVersionId = quoteVersionIdParam ? Number(quoteVersionIdParam) : undefined;
  const versionIds = new Set(versions.map((version) => version.quoteVersionId));
  const generatedQuoteVersionId = detail.quoteDocuments.find((document) => document.quoteVersionId)?.quoteVersionId;
  const fallbackQuoteVersionId = options.preferGeneratedFallback
    ? generatedQuoteVersionId ?? detail.currentVersion.quoteVersionId
    : detail.currentVersion.quoteVersionId;
  const resolvedQuoteVersionId =
    requestedQuoteVersionId && Number.isFinite(requestedQuoteVersionId) && versionIds.has(requestedQuoteVersionId)
      ? requestedQuoteVersionId
      : fallbackQuoteVersionId;
  const apiDraft = await platformClient.getQuoteDocumentDraftByVersion(caseRecord.caseId, resolvedQuoteVersionId);
  return {
    summary: caseRecord,
    draft: applyDraftDefaults(normalizeDraft(apiDraft, caseRecord.caseId), caseRecord),
    versions,
    detail
  };
}

export function EstimateQuotePreviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quoteVersionIdParam = searchParams.get('quoteVersionId');
  const [summary, setSummary] = useState<CaseSummary>();
  const [draft, setDraft] = useState<EditableQuoteDocumentDraft>();
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [estimateDetail, setEstimateDetail] = useState<EstimateDetail>();
  const [originalLines, setOriginalLines] = useState<EditableQuoteLine[]>([]);
  const [loadingAction, setLoadingAction] = useState<LoadingAction>();
  const [error, setError] = useState('');

  async function load() {
    setLoadingAction('load');
    setError('');
    try {
      const { summary: caseRecord, draft: nextDraft, versions, detail } = await fetchQuotePageData(id, quoteVersionIdParam);
      setSummary(caseRecord);
      setDraft(nextDraft);
      setQuoteVersions(versions);
      setEstimateDetail(detail);
      setOriginalLines(nextDraft.lines.map((line) => ({ ...line })));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '报价书数据无法取得。');
      setSummary(undefined);
      setDraft(undefined);
      setQuoteVersions([]);
      setEstimateDetail(undefined);
      setOriginalLines([]);
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id, quoteVersionIdParam]);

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
        setEstimateDetail(await platformClient.getEstimateDetail(draft.caseId));
        navigate(quoteDocumentRoute(id, nextDraft.quoteVersionId));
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

  const addLine = () => {
    setDraft((current) =>
      current
        ? {
            ...current,
            lines: [
              ...current.lines,
              {
                clientKey: `manual-${Date.now()}-${current.lines.length}`,
                enabled: true,
                spec: '',
                quantity: 0,
                unitPrice: 0,
                amount: 0
              }
            ]
          }
        : current
    );
  };

  const removeLine = (clientKey: string) => {
    setDraft((current) => (current ? { ...current, lines: current.lines.filter((line) => line.clientKey !== clientKey) } : current));
  };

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

      {draft ? (
        <QuoteDraftSpreadsheet
          summary={summary}
          draft={draft}
          versions={quoteVersions}
          detail={estimateDetail}
          originalLines={originalLines}
          loadingAction={loadingAction}
          onDraftChange={updateDraft}
          onRecipientChange={updateRecipient}
          onLineChange={updateLine}
          onAddLine={addLine}
          onRemoveLine={removeLine}
          onRegenerateLines={regenerateLines}
        />
      ) : null}
    </div>
  );
}

type QuoteFeedbackDecision = 'sample' | 'change' | 'lost';

const quoteFeedbackOptions: Array<{ value: QuoteFeedbackDecision; label: string }> = [
  { value: 'sample', label: '客户接受：进入样本/校正品生产' },
  { value: 'change', label: '客户要求修改：创建下一轮报价' },
  { value: 'lost', label: '客户拒绝/保留：失注/取消' }
];

export function EstimateQuoteDocumentPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quoteVersionIdParam = searchParams.get('quoteVersionId');
  const [summary, setSummary] = useState<CaseSummary>();
  const [draft, setDraft] = useState<EditableQuoteDocumentDraft>();
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [estimateDetail, setEstimateDetail] = useState<EstimateDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [sendHistory, setSendHistory] = useState<QuoteSendHistory[]>([]);
  const [feedbackDecision, setFeedbackDecision] = useState<QuoteFeedbackDecision>('sample');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [loadingAction, setLoadingAction] = useState<LoadingAction | 'feedback' | 'lock'>();
  const [error, setError] = useState('');

  const generated = Boolean(draft?.quoteDocumentId);
  const sendDisabled = !draft?.id || !draft.recipient?.email || Boolean(loadingAction);

  async function refreshFiles(quoteDraftId?: number) {
    if (!quoteDraftId) {
      setFiles([]);
      return;
    }
    try {
      setFiles(await platformClient.listBusinessFiles('quote_draft', String(quoteDraftId)));
    } catch {
      setFiles([]);
    }
  }

  async function load() {
    setLoadingAction('load');
    setError('');
    try {
      const { summary: nextSummary, draft: nextDraft, versions, detail } = await fetchQuotePageData(id, quoteVersionIdParam, {
        preferGeneratedFallback: true
      });
      setSummary(nextSummary);
      setDraft(nextDraft);
      setQuoteVersions(versions);
      setEstimateDetail(detail);
      setSendHistory(nextDraft.sendHistory ?? []);
      await refreshFiles(nextDraft.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '报价书数据无法取得。');
      setSummary(undefined);
      setDraft(undefined);
      setQuoteVersions([]);
      setEstimateDetail(undefined);
      setFiles([]);
      setSendHistory([]);
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id, quoteVersionIdParam]);

  const runAction = async (action: LoadingAction | 'feedback' | 'lock', task: () => Promise<void>, success: string, failure: string) => {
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

  const exportPdf = async () => {
    await runAction(
      'pdf',
      async () => {
        if (!draft?.id) {
          throw new Error('报价书草稿尚未生成。');
        }
        await platformClient.exportQuotePdf(draft.id);
        await refreshFiles(draft.id);
      },
      'PDF已生成',
      'PDF生成失败'
    );
  };

  const sendToCustomer = async () => {
    await runAction(
      'send',
      async () => {
        if (!draft?.id || !draft.recipient?.email) {
          throw new Error('需要补充收件邮箱并保存草稿。');
        }
        const history = await platformClient.sendQuoteToCustomer(draft.id, {
          attachmentType: 'PDF',
          recipientName: draft.recipient.name,
          recipientEmail: draft.recipient.email
        });
        setSendHistory((current) => [history, ...current]);
      },
      '发送记录已登记',
      '发送记录登记失败'
    );
  };

  const lockCurrentVersion = async () => {
    await runAction(
      'lock',
      async () => {
        if (!draft?.quoteVersionId) {
          throw new Error('見積ラウンドが取得できません。');
        }
        await platformClient.lockQuoteVersion(draft.caseId, draft.quoteVersionId);
        await load();
      },
      '当前原価計算版已锁定',
      '锁定失败'
    );
  };

  const registerFeedback = async () => {
    await runAction(
      'feedback',
      async () => {
        if (!draft?.quoteDocumentId) {
          throw new Error('需要先生成报价书后才能登记客户反馈。');
        }
        const next = await platformClient.registerQuoteFeedback({
          caseId: draft.caseId,
          quoteDocumentId: draft.quoteDocumentId,
          decision: feedbackDecision,
          comment: feedbackComment
        });
        setEstimateDetail(next);
        if (feedbackDecision === 'change') {
          const latestVersion = next.versions.find((version) => version.status === '現行') ?? next.currentVersion;
          navigate(`/estimates/${id}/calculation${latestVersion?.quoteVersionId ? `?quoteVersionId=${latestVersion.quoteVersionId}` : ''}`);
        } else if (feedbackDecision === 'sample') {
          navigate('/proofs');
        }
      },
      feedbackDecision === 'change' ? '已创建下一轮原価計算/报价' : feedbackDecision === 'sample' ? '客户反馈已登记，进入校正依頼' : '客户反馈已登记',
      '客户反馈登记失败'
    );
  };

  if (loadingAction === 'load') {
    return (
      <div className="page quote-document-page">
        <PageHeader title="给客户的报价书" breadcrumb={['見積案件', '概算見積書']} />
        <Card className="qf-card">
          <Spin />
        </Card>
      </div>
    );
  }

  return (
    <div className="page quote-document-page">
      <PageHeader
        title="给客户的报价书"
        breadcrumb={['見積案件', '概算見積書']}
        actions={
          <Space>
            <Button icon={<EditOutlined />} disabled={!draft} onClick={() => draft && navigate(quoteEditorRoute(id, draft.quoteVersionId))}>
              見積書を修正
            </Button>
            <Button icon={<LockOutlined />} loading={loadingAction === 'lock'} disabled={!generated || !draft?.quoteVersionId || Boolean(loadingAction)} onClick={() => void lockCurrentVersion()}>
              锁定当前原価計算版
            </Button>
            <Button type="primary" icon={<DownloadOutlined />} loading={loadingAction === 'pdf'} disabled={!generated || !draft?.id || Boolean(loadingAction)} onClick={() => void exportPdf()}>
              PDF出力
            </Button>
          </Space>
        }
      />

      {error ? <Alert type="error" showIcon title="报价书数据无法取得" description={error} /> : null}

      {draft ? (
        <>
          {!generated ? (
            <Alert
              showIcon
              type="warning"
              title="报价书尚未生成"
              description="请先进入生成设置页，从已保存的数量别结果生成 quote document 后再对客户展示。"
            />
          ) : null}
          <div className="quote-document-layout">
            <div className="quote-document-paper-shell">
              {generated ? (
                <QuoteDraftSpreadsheet summary={summary} draft={draft} versions={quoteVersions} detail={estimateDetail} readOnly title="御見積書" />
              ) : (
                <Empty description="暂无已生成报价书" />
              )}
            </div>
            <div className="quote-document-side">
              <Card className="qf-card" title="下载 / 发送">
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="收件人">{draft.recipient?.email ? `${fallbackText(draft.recipient.name)} <${draft.recipient.email}>` : blank}</Descriptions.Item>
                    <Descriptions.Item label="附件">{files.filter((file) => file.fileType === 'quote_pdf' || file.fileType === 'quote_excel').length} 件</Descriptions.Item>
                  </Descriptions>
                  <Button type="primary" icon={<SendOutlined />} loading={loadingAction === 'send'} disabled={sendDisabled} onClick={() => void sendToCustomer()}>
                    发送记录登记
                  </Button>
                  {!draft.recipient?.email ? <Alert showIcon type="warning" title="需要先在生成设置页补充收件邮箱。" /> : null}
                </Space>
              </Card>

              <Card className="qf-card" title="客户反馈登记">
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Select value={feedbackDecision} options={quoteFeedbackOptions} onChange={setFeedbackDecision} />
                  <Input.TextArea rows={4} value={feedbackComment} placeholder="线下邮件/FAX/电话反馈记录" onChange={(event) => setFeedbackComment(event.target.value)} />
                  <Button type="primary" loading={loadingAction === 'feedback'} disabled={!generated || Boolean(loadingAction)} onClick={() => void registerFeedback()}>
                    登记反馈并推进
                  </Button>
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
        </>
      ) : null}
    </div>
  );
}

function QuoteDraftSpreadsheet({
  summary,
  draft,
  versions,
  detail,
  originalLines = [],
  loadingAction,
  onDraftChange,
  onRecipientChange,
  onLineChange,
  onAddLine,
  onRemoveLine,
  onRegenerateLines,
  readOnly = false,
  title
}: {
  summary?: CaseSummary;
  draft: EditableQuoteDocumentDraft;
  versions: QuoteVersion[];
  detail?: EstimateDetail;
  originalLines?: EditableQuoteLine[];
  loadingAction?: LoadingAction;
  onDraftChange?: (patch: Partial<EditableQuoteDocumentDraft>) => void;
  onRecipientChange?: (patch: Partial<QuoteRecipient>) => void;
  onLineChange?: (clientKey: string, patch: Partial<EditableQuoteLine>) => void;
  onAddLine?: () => void;
  onRemoveLine?: (clientKey: string) => void;
  onRegenerateLines?: () => void;
  readOnly?: boolean;
  title?: string;
}) {
  const user = currentUser();
  const version = versions.find((item) => item.quoteVersionId === draft.quoteVersionId);
  const linkedDocument =
    detail?.quoteDocuments.find((document) => document.quoteDocumentId === draft.quoteDocumentId) ??
    detail?.quoteDocuments.find((document) => document.quoteVersionId === draft.quoteVersionId);
  const sourceSheetName = draft.sourceGridSheetName ?? linkedDocument?.sourceGridSheetName;
  const sourceTemplateVersionId = draft.sourceGridTemplateVersionId ?? linkedDocument?.sourceGridTemplateVersionId;
  const selected = selectedLines(draft);
  const displayLines = readOnly ? selected : draft.lines;
  const subtotal = selected.reduce((sum, line) => sum + Number(line.amount ?? 0), 0);
  const lineStartRow = 15;
  const detailStartRow = lineStartRow + Math.max(displayLines.length, 1) + 1;
  const columns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const sheetTitle = title ?? (readOnly ? '御見積書' : '御見積書草稿');
  const changeDraft = onDraftChange ?? (() => undefined);
  const changeRecipient = onRecipientChange ?? (() => undefined);
  const changeLine = onLineChange ?? (() => undefined);

  const textInput = (ariaLabel: string, value: string | number | undefined, onChange: (value: string) => void, forceReadOnly = false) => (
    readOnly ? (
      <div aria-label={ariaLabel} className="quote-sheet-value">
        {fallbackText(value)}
      </div>
    ) : (
      <Input
        aria-label={ariaLabel}
        className="quote-sheet-input"
        readOnly={forceReadOnly}
        value={value ?? ''}
        placeholder={blank}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  );

  const textArea = (ariaLabel: string, value: string | undefined, onChange: (value: string) => void, minRows = 2) => (
    readOnly ? (
      <div aria-label={ariaLabel} className="quote-sheet-value quote-sheet-multiline">
        {fallbackText(value)}
      </div>
    ) : (
      <Input.TextArea
        aria-label={ariaLabel}
        autoSize={{ minRows, maxRows: 8 }}
        className="quote-sheet-input quote-sheet-textarea"
        value={value ?? ''}
        placeholder={blank}
        onChange={(event) => onChange(event.target.value)}
      />
    )
  );

  return (
    <Card
      className="qf-card quote-spreadsheet-card"
      title={sheetTitle}
      extra={
        <Space wrap>
          {readOnly ? (
            <Tag color="green">生成済み</Tag>
          ) : (
            <>
              <Tag color="blue">原価計算版 {fallbackText(version?.versionNo ?? draft.quoteVersionId)}</Tag>
              {sourceSheetName ? <Tag>{sourceSheetName}</Tag> : null}
              {sourceTemplateVersionId ? <Tag>テンプレート #{sourceTemplateVersionId}</Tag> : null}
              <Button icon={<ReloadOutlined />} disabled={originalLines.length === 0 || Boolean(loadingAction)} onClick={onRegenerateLines ?? (() => undefined)}>
                原価計算から再取得
              </Button>
              <Button icon={<PlusOutlined />} disabled={Boolean(loadingAction)} onClick={onAddLine ?? (() => undefined)}>
                明細行を追加
              </Button>
            </>
          )}
        </Space>
      }
    >
      <div className="quote-sheet-scroll">
        <table className="quote-sheet-table">
          <colgroup>
            <col className="quote-sheet-row-col" />
            {columns.map((column) => (
              <col key={column} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th />
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>1</th>
              <td colSpan={4}>{textInput('得意先名', summary?.customerName, () => undefined, true)}</td>
              <td colSpan={4} className="quote-sheet-company">
                株式会社ティー・シー・ピー
              </td>
            </tr>
            <tr>
              <th>2</th>
              <td className="quote-sheet-label">部署</td>
              <td colSpan={3}>{textInput('顧客部署', draft.recipient.department, (value) => changeRecipient({ department: value }))}</td>
              <td className="quote-sheet-label">担当</td>
              <td colSpan={3}>{textInput('担当', user?.displayName, () => undefined, true)}</td>
            </tr>
            <tr>
              <th>3</th>
              <td className="quote-sheet-label">宛先</td>
              <td colSpan={3}>{textInput('顧客担当者', draft.recipient.name, (value) => changeRecipient({ name: value }))}</td>
              <td className="quote-sheet-label">E-mail</td>
              <td colSpan={3}>{textInput('顧客メール', draft.recipient.email, (value) => changeRecipient({ email: value }))}</td>
            </tr>
            <tr>
              <th>4</th>
              <td colSpan={4} className="quote-sheet-message">
                下記の通り御見積り申し上げます
              </td>
              <td className="quote-sheet-label">見積No.</td>
              <td colSpan={3}>{textInput('見積No.', draft.quoteNo, (value) => changeDraft({ quoteNo: value }))}</td>
            </tr>
            <tr>
              <th>5</th>
              <td className="quote-sheet-label">受渡期日</td>
              <td colSpan={3}>{textInput('受渡期日', draft.deliveryDateText, (value) => changeDraft({ deliveryDateText: value }))}</td>
              <td className="quote-sheet-label">見積日</td>
              <td colSpan={3}>{textInput('見積日', draft.quoteDate, (value) => changeDraft({ quoteDate: value }))}</td>
            </tr>
            <tr>
              <th>6</th>
              <td className="quote-sheet-label">受渡場所</td>
              <td colSpan={3}>{textInput('受渡場所', draft.deliveryPlaceText, (value) => changeDraft({ deliveryPlaceText: value }))}</td>
              <td className="quote-sheet-label">支払条件</td>
              <td colSpan={3}>{textInput('支払条件', draft.paymentTermsText, (value) => changeDraft({ paymentTermsText: value }))}</td>
            </tr>
            <tr>
              <th>7</th>
              <td className="quote-sheet-label">有効期限</td>
              <td colSpan={3}>{textInput('有効期限', draft.validUntilText, (value) => changeDraft({ validUntilText: value }))}</td>
              <td className="quote-sheet-label">税金</td>
              <td colSpan={3}>{textInput('税金', draft.taxNoteText, (value) => changeDraft({ taxNoteText: value }))}</td>
            </tr>
            <tr>
              <th>8</th>
              <td className="quote-sheet-label">品名</td>
              <td colSpan={7}>{textInput('品名', draft.displayProductName ?? summary?.productName, (value) => changeDraft({ displayProductName: value }))}</td>
            </tr>
            <tr className="quote-sheet-section-row">
              <th>10</th>
              <td colSpan={8}>御見積明細</td>
            </tr>
            <tr className="quote-sheet-header-row">
              <th>11</th>
              <td colSpan={3}>仕様</td>
              <td>数量</td>
              <td>単価</td>
              <td>金額</td>
              {readOnly ? (
                <td colSpan={2}>備考</td>
              ) : (
                <>
                  <td>出力</td>
                  <td>操作</td>
                </>
              )}
            </tr>
            {displayLines.length > 0 ? (
              displayLines.map((line, index) => (
                <tr key={line.clientKey}>
                  <th>{lineStartRow + index}</th>
                  <td colSpan={3}>{textArea(`仕様 ${index + 1}`, line.spec, (value) => changeLine(line.clientKey, { spec: value }), 1)}</td>
                  <td>
                    {readOnly ? (
                      <div className="quote-sheet-value quote-sheet-number">{numberFormatter.format(Number(line.quantity ?? 0))}</div>
                    ) : (
                      <InputNumber
                        aria-label={`数量 ${index + 1}`}
                        className="quote-sheet-number-input"
                        controls={false}
                        min={0}
                        value={Number(line.quantity ?? 0)}
                        onChange={(value) => changeLine(line.clientKey, { quantity: Number(value ?? 0) })}
                      />
                    )}
                  </td>
                  <td>
                    {readOnly ? (
                      <div className="quote-sheet-value quote-sheet-number">{yenFormatter.format(Number(line.unitPrice ?? 0))}</div>
                    ) : (
                      <InputNumber
                        aria-label={`単価 ${index + 1}`}
                        className="quote-sheet-number-input"
                        controls={false}
                        min={0}
                        precision={0}
                        value={Number(line.unitPrice ?? 0)}
                        onChange={(value) => changeLine(line.clientKey, { unitPrice: Number(value ?? 0) })}
                      />
                    )}
                  </td>
                  <td className="quote-sheet-money">{yenFormatter.format(Number(line.amount ?? 0))}</td>
                  {readOnly ? (
                    <td colSpan={2}>{fallbackText(line.sourceGridSheetName ? `数量 ${line.sourceGridSheetName}` : undefined)}</td>
                  ) : (
                    <>
                      <td className="quote-sheet-center">
                        <Checkbox checked={line.enabled} onChange={(event) => changeLine(line.clientKey, { enabled: event.target.checked })} />
                      </td>
                      <td className="quote-sheet-center">
                        <Button
                          aria-label={`明細行 ${index + 1} を削除`}
                          danger
                          disabled={Boolean(line.sourceGridWorkbookId)}
                          icon={<DeleteOutlined />}
                          size="small"
                          onClick={() => onRemoveLine?.(line.clientKey)}
                        />
                      </td>
                    </>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <th>{lineStartRow}</th>
                <td colSpan={8}>
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="明細行がありません" />
                </td>
              </tr>
            )}
            <tr className="quote-sheet-total-row">
              <th>{detailStartRow}</th>
              <td colSpan={6}>小計（税抜）</td>
              <td colSpan={2}>{subtotal ? yenFormatter.format(subtotal) : blank}</td>
            </tr>
            <tr className="quote-sheet-section-row">
              <th>{detailStartRow + 2}</th>
              <td colSpan={8}>仕様</td>
            </tr>
            <tr>
              <th>{detailStartRow + 3}</th>
              <td className="quote-sheet-label">本体</td>
              <td colSpan={7}>{textArea('本体仕様', draft.bodySpecText, (value) => changeDraft({ bodySpecText: value }), 3)}</td>
            </tr>
            <tr>
              <th>{detailStartRow + 4}</th>
              <td className="quote-sheet-label">台紙</td>
              <td colSpan={7}>{textArea('台紙仕様', draft.backingSpecText, (value) => changeDraft({ backingSpecText: value }), 3)}</td>
            </tr>
            <tr>
              <th>{detailStartRow + 5}</th>
              <td className="quote-sheet-label">組立</td>
              <td colSpan={7}>{textArea('組立仕様', draft.assemblyMethodText, (value) => changeDraft({ assemblyMethodText: value }), 2)}</td>
            </tr>
            <tr>
              <th>{detailStartRow + 7}</th>
              <td className="quote-sheet-label">備考</td>
              <td colSpan={7}>{textArea('備考', draft.remarks, (value) => changeDraft({ remarks: value }), 4)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}
