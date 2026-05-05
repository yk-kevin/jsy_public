import { ArrowLeftOutlined, ArrowRightOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, LockOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import type { EstimateDetail, QuoteDocumentDraft, QuoteLine, QuoteRecipient, QuoteVersion } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Alert, Button, Card, Checkbox, Descriptions, Empty, Input, InputNumber, Modal, Select, Space, Spin, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

type EditableQuoteLine = QuoteLine & {
  clientKey: string;
};

type EditableQuoteDocumentDraft = Omit<QuoteDocumentDraft, 'lines'> & {
  lines: EditableQuoteLine[];
};

type LoadingAction = 'load' | 'save' | 'generate' | 'regenerate' | 'document';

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
      unitPrice: Math.round(Number(line.unitPrice ?? 0)),
      amount: Math.round(Number(line.amount ?? 0)),
      clientKey: String(line.id ?? line.sourceSheetId ?? `${line.quantity ?? 0}-${index}`)
    }))
  };
}

function stripDraft(draft: EditableQuoteDocumentDraft): QuoteDocumentDraft {
  return {
    ...draft,
    lines: draft.lines.map(({ clientKey: _clientKey, ...line }) => ({
      ...line,
      unitPrice: Math.round(Number(line.unitPrice ?? 0)),
      amount: Math.round(Number(line.amount ?? Math.round(Number(line.quantity ?? 0) * Number(line.unitPrice ?? 0))))
    }))
  };
}

function selectedLines(draft?: EditableQuoteDocumentDraft) {
  return (draft?.lines ?? []).filter((line) => line.enabled);
}

function parseQuantityList(value: string) {
  return Array.from(
    new Set(
      value
        .split(/[,\s/、，]+/)
        .map((item) => Number(item.replaceAll(',', '')))
        .filter((quantity) => Number.isFinite(quantity) && quantity > 0)
      )
  );
}

function isProductionSyncedQuoteVersion(version?: QuoteVersion) {
  const summary = version?.changeSummary ?? '';
  return (
    summary.includes('下版・生産連絡') ||
    summary.includes('下版/生産連絡') ||
    summary.includes('納品数量')
  );
}

function formatDeliveryText(summary: CaseSummary) {
  if (summary.expectedDeliveryStartDate && summary.expectedDeliveryEndDate) {
    return `${summary.expectedDeliveryStartDate} - ${summary.expectedDeliveryEndDate}`;
  }
  return summary.expectedDeliveryDate ?? summary.expectedDeliveryStartDate ?? summary.expectedDeliveryEndDate ?? '';
}

function escapeHtml(value?: string | number | null) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function blockText(value?: string | null) {
  return escapeHtml(value || blank).replace(/\r?\n/g, '<br />');
}

function quoteDocumentHtml(summary: CaseSummary | undefined, draft: EditableQuoteDocumentDraft) {
  const lines = selectedLines(draft);
  const subtotal = lines.reduce((sum, line) => sum + Math.round(Number(line.amount ?? 0)), 0);
  const remarks = (draft.remarks || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const taxNote = draft.taxNoteText || '上記金額に消費税は含まれておりません。';
  const remarkItems = (remarks.length > 0 ? remarks : [taxNote])
    .concat(remarks.length > 0 && !remarks.includes(taxNote) ? [taxNote] : [])
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(draft.quoteNo || 'quote')}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #f5f7fb; color: #111827; font-family: "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif; }
    .page { width: 960px; min-height: 1320px; margin: 32px auto; padding: 56px 64px; background: #fff; box-shadow: 0 18px 50px rgba(15, 23, 42, .12); }
    .head, .address { display: grid; grid-template-columns: 1fr 320px; gap: 40px; align-items: start; }
    .title { font-size: 30px; letter-spacing: 0; margin: 0 0 12px; }
    .product { font-size: 24px; margin: 8px 0 0; }
    .company { text-align: right; line-height: 1.8; font-size: 16px; }
    .customer { font-size: 26px; line-height: 1.45; margin-top: 28px; }
    .meta { border: 2px solid #111; }
    .meta div, .terms div { display: grid; grid-template-columns: 110px 1fr; border-bottom: 1px dotted #111; min-height: 38px; align-items: center; }
    .meta div:last-child, .terms div:last-child { border-bottom: 0; }
    .meta dt, .terms span { padding: 8px 12px; border-right: 1px solid #111; font-weight: 700; }
    .meta dd, .terms strong { margin: 0; padding: 8px 12px; font-weight: 400; }
    .terms { margin: 28px 0 16px; width: 520px; border: 2px solid #111; }
    .line-table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 17px; }
    .line-table th { border: 2px solid #111; padding: 10px; font-size: 20px; font-weight: 500; }
    .line-table td { border-left: 2px solid #111; border-right: 2px solid #111; border-bottom: 1px dotted #111; padding: 10px; min-height: 44px; vertical-align: top; }
    .line-table tbody tr:last-child td { border-bottom: 2px solid #111; }
    .num { text-align: right; white-space: nowrap; }
    .total { display: flex; justify-content: flex-end; margin: 18px 0 26px; font-size: 22px; font-weight: 700; }
    .specs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 22px 0; }
    .spec { border: 1px solid #111; padding: 12px; min-height: 150px; line-height: 1.7; }
    .spec h2, .notes h2 { margin: 0 0 8px; font-size: 18px; }
    .notes { border: 2px solid #111; padding: 12px 18px; line-height: 1.75; }
    @media print { body { background: #fff; } .page { margin: 0; box-shadow: none; width: auto; min-height: auto; } }
  </style>
</head>
<body>
  <main class="page">
    <section class="head">
      <div>
        <h1 class="title">御見積書</h1>
        <p class="product">${escapeHtml(draft.displayProductName || summary?.productName || '')}</p>
      </div>
      <div class="company">
        <strong>株式会社ティー・シー・ピー</strong><br />
        東京都千代田区外神田6-1-8<br />
        TEL 03-5807-7833
      </div>
    </section>
    <section class="address">
      <div class="customer">
        ${escapeHtml(summary?.customerName || '')}<br />
        ${escapeHtml(draft.recipient.department || '')}${draft.recipient.name ? `　${escapeHtml(draft.recipient.name)} 様` : ''}
      </div>
      <dl class="meta">
        <div><dt>見積No.</dt><dd>${escapeHtml(draft.quoteNo || '')}</dd></div>
        <div><dt>見積日</dt><dd>${escapeHtml(draft.quoteDate || '')}</dd></div>
        <div><dt>担当</dt><dd>${escapeHtml(currentUser()?.displayName || '')}</dd></div>
      </dl>
    </section>
    <section class="terms">
      <div><span>受渡期日</span><strong>${escapeHtml(draft.deliveryDateText || '')}</strong></div>
      <div><span>受渡場所</span><strong>${escapeHtml(draft.deliveryPlaceText || '')}</strong></div>
      <div><span>支払条件</span><strong>${escapeHtml(draft.paymentTermsText || '')}</strong></div>
      <div><span>有効期限</span><strong>${escapeHtml(draft.validUntilText || '')}</strong></div>
    </section>
    <table class="line-table">
      <thead><tr><th>仕様</th><th>数量</th><th>単価</th><th>金額</th></tr></thead>
      <tbody>
        ${lines.map((line) => `<tr><td>${escapeHtml(line.spec || '')}</td><td class="num">${numberFormatter.format(Number(line.quantity || 0))}</td><td class="num">${yenFormatter.format(Number(line.unitPrice || 0))}</td><td class="num">${yenFormatter.format(Number(line.amount || 0))}</td></tr>`).join('')}
      </tbody>
    </table>
    <div class="total">合計　${yenFormatter.format(subtotal)}</div>
    <section class="specs">
      <div class="spec"><h2>本体</h2>${blockText(draft.bodySpecText)}</div>
      <div class="spec"><h2>台紙</h2>${blockText(draft.backingSpecText)}</div>
      <div class="spec"><h2>組立</h2>${blockText(draft.assemblyMethodText)}</div>
    </section>
    <section class="notes"><h2>備考</h2><ul>${remarkItems}</ul></section>
  </main>
</body>
</html>`;
}

function downloadTextFile(fileName: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName.endsWith('.html') ? fileName : `${fileName}.html`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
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

function calculationRoute(caseNo: string, quoteVersionId?: number) {
  const query = quoteVersionId ? `?quoteVersionId=${quoteVersionId}` : '';
  return `/estimates/${caseNo}/calculation${query}`;
}

async function fetchQuotePageData(caseNo: string, quoteVersionIdParam: string | null, options: { preferGeneratedFallback?: boolean } = {}) {
  const caseRecord = await platformClient.getCaseByNo(caseNo);
  const [versions, detail] = await Promise.all([
    platformClient.listQuoteVersions(caseRecord.caseId),
    platformClient.getEstimateDetail(caseRecord.caseId)
  ]);
  const requestedQuoteVersionId = quoteVersionIdParam ? Number(quoteVersionIdParam) : undefined;
  const versionIds = new Set(versions.map((version) => version.quoteVersionId));
  const currentIsProductionFinal = isProductionSyncedQuoteVersion(detail.currentVersion);
  const generatedCurrentQuoteVersionId = detail.quoteDocuments.find((document) => document.quoteVersionId === detail.currentVersion.quoteVersionId)?.quoteVersionId;
  const generatedQuoteVersionId = generatedCurrentQuoteVersionId ?? detail.quoteDocuments.find((document) => document.quoteVersionId)?.quoteVersionId;
  const fallbackQuoteVersionId = options.preferGeneratedFallback
    ? currentIsProductionFinal
      ? detail.currentVersion.quoteVersionId
      : generatedQuoteVersionId ?? detail.currentVersion.quoteVersionId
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
      setError(caught instanceof Error ? caught.message : '御見積書データを取得できません。');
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
          const unitPrice = Math.round(Number(next.unitPrice ?? 0));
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
    await runAction('save', async () => void (await saveCurrentDraft()), '下書きを保存しました', '下書き保存に失敗しました');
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
      '御見積書生成済み',
      '御見積書生成失敗しました'
    );
  };

  const regenerateLines = () => {
    if (!draft) {
      return;
    }
    Modal.confirm({
      title: '現在の手修正が上書きされます。続行しますか？',
      okText: '続行',
      cancelText: 'キャンセル',
      onOk: () => {
        setDraft({ ...draft, lines: originalLines.map((line) => ({ ...line })) });
        message.success('原価計算結果から御見積明細を再作成しました');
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
        <PageHeader title="概算見積書生成" breadcrumb={['見積案件管理', '概算見積書生成']} />
        <Card className="qf-card">
          <Spin />
        </Card>
      </div>
    );
  }

  return (
    <div className="page quote-preview-page">
      <PageHeader
        title="概算見積書生成"
        breadcrumb={['見積案件管理', '概算見積書生成']}
        actions={
          <Space>
            <Button icon={<ArrowLeftOutlined />} disabled={!draft || Boolean(loadingAction)} onClick={() => navigate(calculationRoute(id, draft?.quoteVersionId))}>
              原価計算へ戻す
            </Button>
            <Button icon={<SaveOutlined />} loading={loadingAction === 'save'} disabled={!draft || Boolean(loadingAction)} onClick={() => void saveDraft()}>
              下書き保存
            </Button>
            <Button type="primary" icon={<SaveOutlined />} loading={loadingAction === 'generate'} disabled={!draft || Boolean(loadingAction)} onClick={() => void generateQuote()}>
              御見積書を生成
            </Button>
          </Space>
        }
      />

      {error ? <Alert type="error" showIcon title="御見積書データを取得できません" description={error} /> : null}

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

export function EstimateQuoteDocumentPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quoteVersionIdParam = searchParams.get('quoteVersionId');
  const [summary, setSummary] = useState<CaseSummary>();
  const [draft, setDraft] = useState<EditableQuoteDocumentDraft>();
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [estimateDetail, setEstimateDetail] = useState<EstimateDetail>();
  const { options: quoteFeedbackOptions } = useDropdownOptions('quote.feedback_decision');
  const [feedbackDecision, setFeedbackDecision] = useState<string>('sample');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSourceQuantities, setFeedbackSourceQuantities] = useState<number[]>([]);
  const [feedbackAdditionalQuantities, setFeedbackAdditionalQuantities] = useState('');
  const [loadingAction, setLoadingAction] = useState<LoadingAction | 'feedback' | 'finalOrder' | 'lock'>();
  const [error, setError] = useState('');

  const generated = Boolean(draft?.quoteDocumentId);
  const selectedVersion = quoteVersions.find((version) => version.quoteVersionId === draft?.quoteVersionId);
  const productionFinalQuote = isProductionSyncedQuoteVersion(selectedVersion);

  async function load() {
    setLoadingAction('load');
    setError('');
    try {
      const { summary: nextSummary, draft: nextDraft, versions, detail } = await fetchQuotePageData(id, quoteVersionIdParam, {
        preferGeneratedFallback: true
      });
      setSummary(nextSummary);
      setDraft(nextDraft);
      setFeedbackSourceQuantities(selectedLines(nextDraft).map((line) => Number(line.quantity)).filter((quantity) => Number.isFinite(quantity) && quantity > 0));
      setQuoteVersions(versions);
      setEstimateDetail(detail);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '御見積書データを取得できません。');
      setSummary(undefined);
      setDraft(undefined);
      setFeedbackSourceQuantities([]);
      setQuoteVersions([]);
      setEstimateDetail(undefined);
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id, quoteVersionIdParam]);

  const runAction = async (action: LoadingAction | 'feedback' | 'finalOrder' | 'lock', task: () => Promise<void>, success: string, failure: string) => {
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

  const exportQuoteFile = async () => {
    await runAction(
      'document',
      async () => {
        if (!draft?.id) {
          throw new Error('御見積書の下書きがまだ生成されていません。');
        }
        const file = await platformClient.exportQuoteDocument(draft.id);
        downloadTextFile(file.fileName || `quote-draft-${draft.id}.html`, quoteDocumentHtml(summary, draft));
      },
      '御見積書ファイルをダウンロードしました',
      '御見積書ファイルの生成に失敗しました'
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
      '現行原価計算版をロックしました',
      'ロックに失敗しました'
    );
  };

  const registerFeedback = async () => {
    await runAction(
      'feedback',
      async () => {
        if (!draft?.quoteDocumentId) {
          throw new Error('顧客フィードバックを登録するには、先に御見積書を生成してください。');
        }
        const next = await platformClient.registerQuoteFeedback({
          caseId: draft.caseId,
          quoteDocumentId: draft.quoteDocumentId,
          decision: feedbackDecision,
          comment: feedbackComment,
          sourceQuantities: feedbackDecision === 'change' ? feedbackSourceQuantities : undefined,
          additionalQuantities: feedbackDecision === 'change' ? parseQuantityList(feedbackAdditionalQuantities) : undefined
        });
        setEstimateDetail(next);
        if (feedbackDecision === 'change') {
          const latestVersion = next.versions.find((version) => version.status === '現行') ?? next.currentVersion;
          navigate(`/estimates/${id}/calculation${latestVersion?.quoteVersionId ? `?quoteVersionId=${latestVersion.quoteVersionId}` : ''}`);
        } else if (feedbackDecision === 'sample') {
          navigate('/proofs');
        }
      },
      feedbackDecision === 'change' ? '次ラウンドの原価計算・見積を作成しました' : feedbackDecision === 'sample' ? '顧客フィードバックを登録し、校正依頼へ進みました' : '顧客フィードバックを登録しました',
      '顧客フィードバックの登録に失敗しました'
    );
  };

  const issueFinalQuoteOrder = async () => {
    await runAction(
      'finalOrder',
      async () => {
        if (!draft?.quoteVersionId) {
          throw new Error('見積ラウンドが取得できません。');
        }
        if (!draft.quoteDocumentId) {
          throw new Error('売上計上へ進むには、先に最終見積書を生成してください。');
        }
        await platformClient.issueFinalQuoteOrder(draft.caseId, {
          quoteVersionId: draft.quoteVersionId,
          remark: '最終見積確認；売上計上・入金確認へ進む'
        });
        navigate(`/finance/${encodeURIComponent(id)}/sales-posting`);
      },
      '最終見積を確認し、売上計上・入金確認へ進める状態にしました',
      '売上計上の準備に失敗しました'
    );
  };

  if (loadingAction === 'load') {
    return (
      <div className="page quote-document-page">
        <PageHeader title="顧客向け概算見積書" breadcrumb={['見積案件管理', '概算見積書']} />
        <Card className="qf-card">
          <Spin />
        </Card>
      </div>
    );
  }

  return (
    <div className="page quote-document-page">
      <PageHeader
        title="顧客向け概算見積書"
        breadcrumb={['見積案件管理', '概算見積書']}
        actions={
          <Space>
            <Button icon={<EditOutlined />} disabled={!draft} onClick={() => draft && navigate(quoteEditorRoute(id, draft.quoteVersionId))}>
              見積書を修正
            </Button>
            <Button icon={<LockOutlined />} loading={loadingAction === 'lock'} disabled={!generated || !draft?.quoteVersionId || Boolean(loadingAction)} onClick={() => void lockCurrentVersion()}>
              現行原価計算版をロック
            </Button>
          </Space>
        }
      />

      {error ? <Alert type="error" showIcon title="御見積書データを取得できません" description={error} /> : null}

      {draft ? (
        <>
          {!generated ? (
            <Alert
              showIcon
              type="warning"
              title="御見積書がまだ生成されていません"
              description="先に生成設定ページで、保存済みの数量別結果から見積書を生成してください。"
            />
          ) : null}
          <div className="quote-document-layout">
            <div className="quote-document-paper-shell">
              {generated ? (
                <QuoteDocumentPreview summary={summary} draft={draft} />
              ) : (
                <Empty description="生成済みの御見積書がありません" />
              )}
            </div>
            <div className="quote-document-side">
              <Card className="qf-card" title="ダウンロード">
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="御見積番号">{fallbackText(draft.quoteNo)}</Descriptions.Item>
                    <Descriptions.Item label="御見積日">{fallbackText(draft.quoteDate)}</Descriptions.Item>
                  </Descriptions>
                  <Button type="primary" icon={<DownloadOutlined />} loading={loadingAction === 'document'} disabled={!generated || !draft.id || Boolean(loadingAction)} onClick={() => void exportQuoteFile()}>
                    御見積書ダウンロード
                  </Button>
                </Space>
              </Card>

              {productionFinalQuote ? (
                <Card className="qf-card" title="最終見積確認 / 売上計上">
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="参照元">{fallbackText(selectedVersion?.changeSummary)}</Descriptions.Item>
                      <Descriptions.Item label="現行ラウンド">{fallbackText(selectedVersion?.versionNo)}</Descriptions.Item>
                    </Descriptions>
                    <Button
                      type="primary"
                      icon={<ArrowRightOutlined />}
                      loading={loadingAction === 'finalOrder'}
                      disabled={!generated || Boolean(loadingAction)}
                      onClick={() => void issueFinalQuoteOrder()}
                    >
                      売上計上・入金確認へ
                    </Button>
                  </Space>
                </Card>
              ) : (
                <Card className="qf-card" title="顧客フィードバック登録">
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Select value={feedbackDecision} options={quoteFeedbackOptions} onChange={setFeedbackDecision} />
                    {feedbackDecision === 'change' ? (
                      <div className="quote-feedback-round-options">
                        <div>
                          <strong>次ラウンドへ引き継ぐ数量候補</strong>
                          <p>顧客が引き続き比較したい数量だけを選択します。未選択の数量は次ラウンドの原価計算へ引き継ぎません。</p>
                        </div>
                        <Checkbox.Group
                          value={feedbackSourceQuantities}
                          options={selectedLines(draft).map((line) => ({
                            label: `${numberFormatter.format(Number(line.quantity))} 個 / ${yenFormatter.format(Number(line.amount ?? 0))}`,
                            value: Number(line.quantity)
                          }))}
                          onChange={(values) => setFeedbackSourceQuantities(values.map((value) => Number(value)).filter((value) => Number.isFinite(value) && value > 0))}
                        />
                        <Input
                          value={feedbackAdditionalQuantities}
                          placeholder="追加の候補数量を入力できます。例: 2000 / 5000"
                          onChange={(event) => setFeedbackAdditionalQuantities(event.target.value)}
                        />
                      </div>
                    ) : null}
                    <Input.TextArea rows={4} value={feedbackComment} placeholder="メール/FAX/電話などで取得したフィードバックを記録" onChange={(event) => setFeedbackComment(event.target.value)} />
                    <Button type="primary" loading={loadingAction === 'feedback'} disabled={!generated || Boolean(loadingAction)} onClick={() => void registerFeedback()}>
                      フィードバックを登録して進める
                    </Button>
                  </Space>
                </Card>
              )}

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

  if (!readOnly) {
    const editableField = ({
      label,
      value,
      onChange,
      readonly = false,
      multiline = false,
      minRows = 2
    }: {
      label: string;
      value?: string | number;
      onChange: (value: string) => void;
      readonly?: boolean;
      multiline?: boolean;
      minRows?: number;
    }) => (
      <label className="quote-draft-field">
        <span>{label}</span>
        {multiline ? (
          <Input.TextArea
            aria-label={label}
            autoSize={{ minRows, maxRows: 8 }}
            readOnly={readonly}
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <Input
            aria-label={label}
            readOnly={readonly}
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
      </label>
    );

    return (
      <div className="quote-draft-workspace">
        <div className="quote-draft-toolbar">
          <div>
            <strong>{sheetTitle}</strong>
            <span>原価計算版 {fallbackText(version?.versionNo ?? draft.quoteVersionId)}</span>
          </div>
          <Space wrap>
            {sourceSheetName ? <Tag>{sourceSheetName}</Tag> : null}
            {sourceTemplateVersionId ? <Tag>テンプレート #{sourceTemplateVersionId}</Tag> : null}
            <Button icon={<ReloadOutlined />} disabled={originalLines.length === 0 || Boolean(loadingAction)} onClick={onRegenerateLines ?? (() => undefined)}>
              原価計算から再取得
            </Button>
            <Button icon={<PlusOutlined />} disabled={Boolean(loadingAction)} onClick={onAddLine ?? (() => undefined)}>
              明細行を追加
            </Button>
          </Space>
        </div>

        <section className="quote-draft-section" aria-label="宛先・基本情報">
          <div className="quote-draft-section-heading">
            <div>
              <h3>宛先・基本情報</h3>
              <span>案件作成時の情報を元に、見積書に出す文面だけをここで調整します。</span>
            </div>
          </div>
          <div className="quote-draft-grid">
            {editableField({ label: '得意先', value: summary?.customerName, onChange: () => undefined, readonly: true })}
            {editableField({ label: '顧客部署', value: draft.recipient.department, onChange: (value) => changeRecipient({ department: value }) })}
            {editableField({ label: '宛先', value: draft.recipient.name, onChange: (value) => changeRecipient({ name: value }) })}
            {editableField({ label: 'E-mail', value: draft.recipient.email, onChange: (value) => changeRecipient({ email: value }) })}
            {editableField({ label: '担当', value: user?.displayName, onChange: () => undefined, readonly: true })}
            {editableField({ label: '管理番号', value: draft.quoteNo, onChange: (value) => changeDraft({ quoteNo: value }) })}
            {editableField({ label: '見積日', value: draft.quoteDate, onChange: (value) => changeDraft({ quoteDate: value }) })}
            {editableField({ label: '有効期限', value: draft.validUntilText, onChange: (value) => changeDraft({ validUntilText: value }) })}
            {editableField({ label: '品名', value: draft.displayProductName ?? summary?.productName, onChange: (value) => changeDraft({ displayProductName: value }) })}
            {editableField({ label: '受渡期日', value: draft.deliveryDateText, onChange: (value) => changeDraft({ deliveryDateText: value }) })}
            {editableField({ label: '受渡場所', value: draft.deliveryPlaceText, onChange: (value) => changeDraft({ deliveryPlaceText: value }) })}
            {editableField({ label: '支払条件', value: draft.paymentTermsText, onChange: (value) => changeDraft({ paymentTermsText: value }) })}
            {editableField({ label: '税区分', value: draft.taxNoteText, onChange: (value) => changeDraft({ taxNoteText: value }) })}
          </div>
        </section>

        <section className="quote-draft-section" aria-label="御見積明細">
          <div className="quote-draft-section-heading">
            <div>
              <h3>御見積明細</h3>
              <span>候補数量ごとの数量・単価・金額を編集します。チェックを外した行は生成対象から外れます。</span>
            </div>
            <strong>{subtotal ? yenFormatter.format(subtotal) : blank}</strong>
          </div>
          {displayLines.length > 0 ? (
            <div className="quote-draft-lines">
              <div className="quote-draft-line quote-draft-line-head">
                <span>仕様</span>
                <span>数量</span>
                <span>単価</span>
                <span>金額</span>
                <span>使用</span>
                <span />
              </div>
              {displayLines.map((line, index) => (
                <div className="quote-draft-line" key={line.clientKey}>
                  <Input.TextArea
                    aria-label={`明細仕様 ${index + 1}`}
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    value={line.spec ?? ''}
                    onChange={(event) => changeLine(line.clientKey, { spec: event.target.value })}
                  />
                  <InputNumber
                    aria-label={`数量 ${index + 1}`}
                    controls={false}
                    min={0}
                    value={Number(line.quantity ?? 0)}
                    onChange={(value) => changeLine(line.clientKey, { quantity: Number(value ?? 0) })}
                  />
                  <InputNumber
                    aria-label={`単価 ${index + 1}`}
                    controls={false}
                    min={0}
                    precision={0}
                    value={Number(line.unitPrice ?? 0)}
                    onChange={(value) => changeLine(line.clientKey, { unitPrice: Math.round(Number(value ?? 0)) })}
                  />
                  <strong>{yenFormatter.format(Number(line.amount ?? 0))}</strong>
                  <Checkbox checked={line.enabled} onChange={(event) => changeLine(line.clientKey, { enabled: event.target.checked })} />
                  <Button
                    aria-label={`明細行 ${index + 1} を削除`}
                    danger
                    icon={<DeleteOutlined />}
                    type="text"
                    onClick={() => onRemoveLine?.(line.clientKey)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="明細行がありません" />
          )}
        </section>

        <section className="quote-draft-section" aria-label="仕様">
          <div className="quote-draft-section-heading">
            <div>
              <h3>仕様</h3>
              <span>原価計算の部材情報から作った文面です。御見積書向けに整えられます。</span>
            </div>
          </div>
          <div className="quote-draft-spec-grid">
            {editableField({ label: '本体仕様', value: draft.bodySpecText, onChange: (value) => changeDraft({ bodySpecText: value }), multiline: true, minRows: 6 })}
            {editableField({ label: '台紙・取説', value: draft.backingSpecText, onChange: (value) => changeDraft({ backingSpecText: value }), multiline: true, minRows: 6 })}
            {editableField({ label: 'セット方法', value: draft.assemblyMethodText, onChange: (value) => changeDraft({ assemblyMethodText: value }), multiline: true, minRows: 6 })}
          </div>
        </section>

        <section className="quote-draft-section" aria-label="備考">
          <div className="quote-draft-section-heading">
            <div>
              <h3>備考</h3>
              <span>顧客へ出す注記を編集します。</span>
            </div>
          </div>
          {editableField({ label: '備考', value: draft.remarks, onChange: (value) => changeDraft({ remarks: value }), multiline: true, minRows: 8 })}
        </section>
      </div>
    );
  }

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
                  <td>アクション</td>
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

function QuoteDocumentPreview({ summary, draft }: { summary?: CaseSummary; draft: EditableQuoteDocumentDraft }) {
  const selected = selectedLines(draft);
  const subtotal = selected.reduce((sum, line) => sum + Number(line.amount ?? 0), 0);
  const taxNote = draft.taxNoteText || '上記金額に消費税は含まれておりません。';
  const remarks = (draft.remarks || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  return (
    <article className="quote-preview-document">
      <header className="quote-preview-document-head">
        <div>
          <span>御見積書</span>
          <h1>{fallbackText(draft.displayProductName ?? summary?.productName)}</h1>
        </div>
        <div className="quote-preview-company">
          <strong>株式会社ティー・シー・ピー</strong>
          <span>東京都千代田区外神田6-1-8</span>
          <span>TEL 03-5807-7833</span>
        </div>
      </header>

      <section className="quote-preview-address">
        <div>
          <span>宛先</span>
          <strong>{fallbackText(summary?.customerName)}</strong>
          <p>
            {fallbackText(draft.recipient.department)}
            {draft.recipient.name ? `　${draft.recipient.name} 様` : ''}
          </p>
        </div>
        <dl>
          <div><dt>見積No.</dt><dd>{fallbackText(draft.quoteNo)}</dd></div>
          <div><dt>見積日</dt><dd>{fallbackText(draft.quoteDate)}</dd></div>
          <div><dt>担当</dt><dd>{fallbackText(currentUser()?.displayName)}</dd></div>
        </dl>
      </section>

      <section className="quote-preview-terms">
        <div><span>受渡期日</span><strong>{fallbackText(draft.deliveryDateText)}</strong></div>
        <div><span>受渡場所</span><strong>{fallbackText(draft.deliveryPlaceText)}</strong></div>
        <div><span>支払条件</span><strong>{fallbackText(draft.paymentTermsText)}</strong></div>
        <div><span>有効期限</span><strong>{fallbackText(draft.validUntilText)}</strong></div>
      </section>

      <section className="quote-preview-lines">
        <div className="quote-preview-section-title">
          <h2>御見積明細</h2>
          <strong>{yenFormatter.format(subtotal)}</strong>
        </div>
        <div className="quote-preview-line-table">
          <div className="quote-preview-line-head">
            <span>仕様</span>
            <span>数量</span>
            <span>単価</span>
            <span>金額</span>
          </div>
          {selected.map((line) => (
            <div className="quote-preview-line-row" key={line.clientKey}>
              <span>{fallbackText(line.spec)}</span>
              <span>{numberFormatter.format(Number(line.quantity ?? 0))}</span>
              <span>{yenFormatter.format(Number(line.unitPrice ?? 0))}</span>
              <strong>{yenFormatter.format(Number(line.amount ?? 0))}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="quote-preview-specs">
        <h2>仕様</h2>
        <div>
          <SpecBlock title="本体" value={draft.bodySpecText} />
          <SpecBlock title="台紙" value={draft.backingSpecText} />
          <SpecBlock title="組立" value={draft.assemblyMethodText} />
        </div>
      </section>

      <section className="quote-preview-notes">
        <h2>備考</h2>
        <ul>
          {remarks.length > 0 ? remarks.map((line, index) => <li key={`${line}-${index}`}>{line}</li>) : <li>{taxNote}</li>}
          {remarks.length > 0 && !remarks.includes(taxNote) ? <li>{taxNote}</li> : null}
        </ul>
      </section>
    </article>
  );
}

function SpecBlock({ title, value }: { title: string; value?: string }) {
  return (
    <div className="quote-preview-spec-block">
      <h3>{title}</h3>
      <p>{fallbackText(value)}</p>
    </div>
  );
}
