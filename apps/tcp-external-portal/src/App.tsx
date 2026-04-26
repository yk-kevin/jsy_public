import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle, Download, MessageSquare, Upload } from 'lucide-react';
import { TcpApiClient } from '@tcp/api-client';
import type {
  CaseStatus,
  ProofConfirmation,
  ProofConfirmationDecision,
  QuoteConfirmation,
  QuoteConfirmationDecision
} from '@tcp/shared';
import { AppShell, Button } from '@tcp/ui';

const api = new TcpApiClient();

const steps = [
  ['报价确认', CheckCircle],
  ['入稿上传', Upload],
  ['校正确认', MessageSquare],
  ['文件下载', Download]
] as const;

const quoteDecisionTargets: Record<Exclude<QuoteConfirmationDecision, 'PENDING'>, CaseStatus> = {
  CONFIRMED: 'WAITING_ARTWORK',
  CHANGE_REQUESTED: 'SPEC_CHANGE_RECALCULATION',
  REJECTED: 'LOST_OR_CANCELLED'
};

const proofDecisionTargets: Record<Exclude<ProofConfirmationDecision, 'PENDING'>, CaseStatus> = {
  APPROVED: 'PROOF_APPROVED',
  CHANGE_REQUESTED: 'REPROOF_REQUIRED',
  SPEC_CHANGE_REQUESTED: 'SPEC_CHANGE_RECALCULATION'
};

function locationState() {
  const proofPathMatch = window.location.pathname.match(/\/proof-confirmation\/([^/]+)/);
  if (proofPathMatch?.[1]) {
    return { mode: 'proof' as const, token: decodeURIComponent(proofPathMatch[1]) };
  }
  const quotePathMatch = window.location.pathname.match(/\/quote-confirmation\/([^/]+)/);
  if (quotePathMatch?.[1]) {
    return { mode: 'quote' as const, token: decodeURIComponent(quotePathMatch[1]) };
  }
  return {
    mode: 'quote' as const,
    token: new URLSearchParams(window.location.search).get('token') ?? ''
  };
}

function formatCurrency(value?: number) {
  if (value === undefined || value === null) {
    return '-';
  }
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0
  }).format(value);
}

function quoteDecisionLabel(decision: QuoteConfirmationDecision) {
  const labels: Record<QuoteConfirmationDecision, string> = {
    PENDING: '未回答',
    CONFIRMED: '确认',
    CHANGE_REQUESTED: '要求修改',
    REJECTED: '拒绝'
  };
  return labels[decision];
}

function proofDecisionLabel(decision: ProofConfirmationDecision) {
  const labels: Record<ProofConfirmationDecision, string> = {
    PENDING: '未回答',
    APPROVED: '校了',
    CHANGE_REQUESTED: '再校正',
    SPEC_CHANGE_REQUESTED: '规格变更'
  };
  return labels[decision];
}

export function App() {
  const initialLocation = locationState();
  const [mode, setMode] = useState<'quote' | 'proof'>(initialLocation.mode);
  const [token, setToken] = useState(initialLocation.token);
  const [quoteConfirmation, setQuoteConfirmation] = useState<QuoteConfirmation>();
  const [proofConfirmation, setProofConfirmation] = useState<ProofConfirmation>();
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const quoteTitle = useMemo(() => {
    if (!quoteConfirmation) {
      return '报价确认';
    }
    const quantity = quoteConfirmation.quantity ? `${quoteConfirmation.quantity} pcs` : '数量未設定';
    return `${quoteConfirmation.productName || '御見積書'} / ${quantity}`;
  }, [quoteConfirmation]);

  const proofTitle = useMemo(() => {
    if (!proofConfirmation) {
      return '校正确认';
    }
    return `${proofConfirmation.productName || '校正PDF'} / v${proofConfirmation.versionNo}`;
  }, [proofConfirmation]);

  async function loadConfirmation(nextToken = token) {
    if (!nextToken) {
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      if (mode === 'proof') {
        const loaded = await api.getProofConfirmation(nextToken);
        setProofConfirmation(loaded);
        setQuoteConfirmation(undefined);
        setComment(loaded.comment ?? '');
      } else {
        const loaded = await api.getQuoteConfirmation(nextToken);
        setQuoteConfirmation(loaded);
        setProofConfirmation(undefined);
        setComment(loaded.comment ?? '');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '确认信息加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadConfirmation();
  }, []);

  async function submitQuoteDecision(decision: Exclude<QuoteConfirmationDecision, 'PENDING'>) {
    if (!quoteConfirmation) {
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const updated = await api.respondQuoteConfirmation(quoteConfirmation.token, {
        decision,
        comment: comment.trim() || undefined
      });
      setQuoteConfirmation(updated);
      try {
        await api.transitionCase(updated.caseId, {
          targetStatus: quoteDecisionTargets[decision],
          reason: `customer quote response: ${decision}`,
          relatedDocumentType: 'QuoteDocument',
          relatedDocumentId: String(updated.quoteDocumentId),
          remark: comment.trim() || undefined
        });
        setMessage('回答已提交，案件状态已更新');
      } catch (caught) {
        setMessage('回答已提交；案件状态无需重复推进或当前状态不允许自动推进');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '提交失败');
    } finally {
      setBusy(false);
    }
  }

  async function submitProofDecision(decision: Exclude<ProofConfirmationDecision, 'PENDING'>) {
    if (!proofConfirmation) {
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const updated = await api.respondProofConfirmation(proofConfirmation.token, {
        decision,
        comment: comment.trim() || undefined
      });
      setProofConfirmation(updated);
      try {
        await api.transitionCase(updated.caseId, {
          targetStatus: proofDecisionTargets[decision],
          reason: `customer proof response: ${decision}`,
          relatedDocumentType: 'ProofAsset',
          relatedDocumentId: String(updated.proofAssetId),
          remark: comment.trim() || undefined
        });
        setMessage('回答已提交，案件状态已更新');
      } catch (caught) {
        setMessage('回答已提交；案件状态无需重复推进或当前状态不允许自动推进');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '提交失败');
    } finally {
      setBusy(false);
    }
  }

  function submitToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadConfirmation(token);
  }

  return (
    <AppShell eyebrow="客户轻门户" title={mode === 'proof' ? '校正确认' : '报价确认'}>
      <section className="portal-layout">
        <div className="quote-summary">
          {!quoteConfirmation && !proofConfirmation ? (
            <form className="token-form" onSubmit={submitToken}>
              <p className="eyebrow">{mode === 'proof' ? 'Proof token' : 'Quote token'}</p>
              <h2>{mode === 'proof' ? '校正确认' : '报价确认'}</h2>
              <label>
                类型
                <select value={mode} onChange={(event) => setMode(event.target.value as 'quote' | 'proof')}>
                  <option value="quote">报价确认</option>
                  <option value="proof">校正确认</option>
                </select>
              </label>
              <label>
                确认 token
                <input value={token} onChange={(event) => setToken(event.target.value)} placeholder="confirmation token" />
              </label>
              <div className="action-row">
                <Button type="submit" disabled={loading || !token}>確認する</Button>
              </div>
              {loading ? <p className="small-text">加载中...</p> : null}
            </form>
          ) : quoteConfirmation ? (
            <>
              <p className="eyebrow">Quote No. {quoteConfirmation.quoteDocumentId}</p>
              <h2>{quoteTitle}</h2>
              <dl>
                <div>
                  <dt>客户</dt>
                  <dd>{quoteConfirmation.customerName || '-'}</dd>
                </div>
                <div>
                  <dt>仕様摘要</dt>
                  <dd>{quoteConfirmation.specSummary || '-'}</dd>
                </div>
                <div>
                  <dt>单价</dt>
                  <dd>{formatCurrency(quoteConfirmation.unitPrice)}</dd>
                </div>
                <div>
                  <dt>报价金额</dt>
                  <dd>{formatCurrency(quoteConfirmation.totalAmount)}</dd>
                </div>
                <div>
                  <dt>回答状态</dt>
                  <dd>{quoteDecisionLabel(quoteConfirmation.decision)}</dd>
                </div>
              </dl>
              <label className="comment-box">
                备注
                <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
              </label>
              <div className="action-row">
                <Button type="button" onClick={() => void submitQuoteDecision('CONFIRMED')} disabled={busy}>
                  確認する
                </Button>
                <Button type="button" variant="secondary" onClick={() => void submitQuoteDecision('CHANGE_REQUESTED')} disabled={busy}>
                  変更を依頼
                </Button>
                <Button type="button" variant="secondary" onClick={() => void submitQuoteDecision('REJECTED')} disabled={busy}>
                  拒否する
                </Button>
              </div>
            </>
          ) : proofConfirmation ? (
            <>
              <p className="eyebrow">Proof No. {proofConfirmation.proofAssetId}</p>
              <h2>{proofTitle}</h2>
              <dl>
                <div>
                  <dt>商品</dt>
                  <dd>{proofConfirmation.productName || '-'}</dd>
                </div>
                <div>
                  <dt>校正PDF</dt>
                  <dd>
                    <a href={proofConfirmation.proofPdfUrl} target="_blank" rel="noreferrer">
                      {proofConfirmation.proofPdfUrl}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>校正データ</dt>
                  <dd>{proofConfirmation.proofDataUrl || '-'}</dd>
                </div>
                <div>
                  <dt>回答状态</dt>
                  <dd>{proofDecisionLabel(proofConfirmation.decision)}</dd>
                </div>
              </dl>
              <label className="comment-box">
                备注
                <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
              </label>
              <div className="action-row">
                <Button type="button" onClick={() => void submitProofDecision('APPROVED')} disabled={busy}>
                  校了
                </Button>
                <Button type="button" variant="secondary" onClick={() => void submitProofDecision('CHANGE_REQUESTED')} disabled={busy}>
                  再校正
                </Button>
                <Button type="button" variant="secondary" onClick={() => void submitProofDecision('SPEC_CHANGE_REQUESTED')} disabled={busy}>
                  规格变更
                </Button>
              </div>
            </>
          ) : null}
          {message ? <p className="notice">{message}</p> : null}
          {error ? <p className="error">{error}</p> : null}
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
