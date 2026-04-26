import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  Gauge,
  Link2,
  MessageSquare,
  RefreshCw,
  Settings,
  Truck,
  Upload
} from 'lucide-react';
import { TcpApiClient } from '@tcp/api-client';
import {
  CASE_STATUSES,
  type ArtworkData,
  type CaseStatus,
  type CaseSummary,
  type CostCalculation,
  type ProofAsset,
  type ProofRequest,
  type QuoteDocument,
  type QuoteInstruction
} from '@tcp/shared';
import { AppShell, Button, StatusBadge } from '@tcp/ui';

const api = new TcpApiClient();
const LOW_MARGIN_THRESHOLD = 0.15;

const menu = [
  ['工作台', Gauge],
  ['案件中心', ClipboardList],
  ['見積・原価中心', FileSpreadsheet],
  ['仕様・校正・生产中心', FileCheck2],
  ['納品・仕入中心', Truck],
  ['系统管理', Settings]
] as const;

const transitionLabels: Partial<Record<CaseStatus, { target: CaseStatus; label: string }>> = {
  INQUIRY_DRAFT: { target: 'WAITING_SPEC_INPUT', label: '进入规格录入' },
  WAITING_SPEC_INPUT: { target: 'WAITING_ESTIMATE', label: '规格录入完成' },
  ESTIMATE_PENDING_APPROVAL: {
    target: 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION',
    label: '低毛利审批通过'
  },
  PROOF_REQUEST_CREATED: { target: 'PLATEMAKING_IN_PROGRESS', label: '开始制版' },
  PROOF_PDF_READY: { target: 'CUSTOMER_PROOF_CONFIRMING', label: '发送校正确认' },
  REPROOF_REQUIRED: { target: 'PROOF_REQUEST_CREATED', label: '重新提交校正依頼' },
  SPEC_CHANGE_RECALCULATION: { target: 'WAITING_ESTIMATE', label: '回到概算核价' }
};

type CaseForm = {
  customerName: string;
  salesUserId: string;
  productName: string;
  productCategory: string;
  expectedQuantity: string;
  expectedDeliveryDate: string;
};

type InstructionForm = {
  productName: string;
  expectedQuantity: string;
  remark: string;
};

type CostForm = {
  quantityTier: string;
  salesUnitPrice: string;
  costTotal: string;
};

type QuoteForm = {
  specSummary: string;
  remark: string;
};

type ArtworkForm = {
  productName: string;
  designCount: string;
  expectedQuantity: string;
  artworkDataUrl: string;
  proofColorNotes: string;
  proofQuantityNotes: string;
  deliveryScheduleNotes: string;
  customerComment: string;
};

type ProofRequestForm = {
  managementNo: string;
  requestDate: string;
  assigneeName: string;
  partSizesText: string;
  designCount: string;
  plannedDeliveryDate: string;
  plannedQuantity: string;
  directShipFlag: boolean;
  patternOutputFlag: boolean;
  machineMode: string;
  colorSettingNotes: string;
  proofArrivalDesiredAt: string;
  requiredQuantity: string;
  accessoriesNotes: string;
  proofSpecNotes: string;
  shippingAddressNotes: string;
  remark: string;
};

type ProofAssetForm = {
  versionNo: string;
  proofPdfUrl: string;
  proofDataUrl: string;
  remark: string;
};

const emptyCaseForm: CaseForm = {
  customerName: '',
  salesUserId: '1',
  productName: '',
  productCategory: '',
  expectedQuantity: '',
  expectedDeliveryDate: ''
};

const emptyArtworkForm: ArtworkForm = {
  productName: '',
  designCount: '',
  expectedQuantity: '',
  artworkDataUrl: '',
  proofColorNotes: '',
  proofQuantityNotes: '',
  deliveryScheduleNotes: '',
  customerComment: ''
};

const emptyProofRequestForm: ProofRequestForm = {
  managementNo: '',
  requestDate: '',
  assigneeName: '',
  partSizesText: '',
  designCount: '',
  plannedDeliveryDate: '',
  plannedQuantity: '',
  directShipFlag: false,
  patternOutputFlag: false,
  machineMode: '',
  colorSettingNotes: '',
  proofArrivalDesiredAt: '',
  requiredQuantity: '',
  accessoriesNotes: '',
  proofSpecNotes: '',
  shippingAddressNotes: '',
  remark: ''
};

const emptyProofAssetForm: ProofAssetForm = {
  versionNo: '1',
  proofPdfUrl: '',
  proofDataUrl: '',
  remark: ''
};

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && value !== '' ? parsed : undefined;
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

function formatPercent(value?: number) {
  if (value === undefined || value === null) {
    return '-';
  }
  return `${(value * 100).toFixed(1)}%`;
}

function quotePortalLink(token: string) {
  if (window.location.origin.includes('5173')) {
    return `${window.location.origin.replace('5173', '5174')}/quote-confirmation/${token}`;
  }
  return `http://localhost:5174/quote-confirmation/${token}`;
}

function proofPortalLink(token: string) {
  if (window.location.origin.includes('5173')) {
    return `${window.location.origin.replace('5173', '5174')}/proof-confirmation/${token}`;
  }
  return `http://localhost:5174/proof-confirmation/${token}`;
}

export function App() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<number>();
  const [selectedCase, setSelectedCase] = useState<CaseSummary>();
  const [instructions, setInstructions] = useState<QuoteInstruction[]>([]);
  const [calculations, setCalculations] = useState<CostCalculation[]>([]);
  const [documents, setDocuments] = useState<QuoteDocument[]>([]);
  const [artworkData, setArtworkData] = useState<ArtworkData[]>([]);
  const [proofRequests, setProofRequests] = useState<ProofRequest[]>([]);
  const [proofAssets, setProofAssets] = useState<ProofAsset[]>([]);
  const [caseForm, setCaseForm] = useState<CaseForm>(emptyCaseForm);
  const [instructionForm, setInstructionForm] = useState<InstructionForm>({
    productName: '',
    expectedQuantity: '',
    remark: ''
  });
  const [costForm, setCostForm] = useState<CostForm>({
    quantityTier: '',
    salesUnitPrice: '',
    costTotal: ''
  });
  const [quoteForm, setQuoteForm] = useState<QuoteForm>({
    specSummary: '',
    remark: ''
  });
  const [artworkForm, setArtworkForm] = useState<ArtworkForm>(emptyArtworkForm);
  const [proofRequestForm, setProofRequestForm] = useState<ProofRequestForm>(emptyProofRequestForm);
  const [proofAssetForm, setProofAssetForm] = useState<ProofAssetForm>(emptyProofAssetForm);
  const [isCreatingCase, setIsCreatingCase] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const latestInstruction = instructions[0];
  const latestCalculation = calculations[0];
  const latestDocument = documents[0];
  const latestArtwork = artworkData[0];
  const latestProofRequest = proofRequests[0];
  const latestProofAsset = proofAssets[0];

  const metrics = useMemo(
    () => ({
      estimate: cases.filter((item) => item.status === 'WAITING_ESTIMATE').length,
      quoteCustomer: cases.filter((item) => item.status === 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION').length,
      artwork: cases.filter((item) => item.status === 'WAITING_ARTWORK').length,
      proofCustomer: cases.filter((item) => item.status === 'CUSTOMER_PROOF_CONFIRMING').length
    }),
    [cases]
  );

  async function loadCases(nextSelectedCaseId = selectedCaseId) {
    setLoading(true);
    setError('');
    try {
      const loaded = await api.listCases();
      setCases(loaded);
      const nextId = nextSelectedCaseId ?? loaded[0]?.caseId;
      setSelectedCaseId(nextId);
      if (!nextId) {
        setSelectedCase(undefined);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '案件列表加载失败');
    } finally {
      setLoading(false);
    }
  }

  async function loadSelectedCase(caseId?: number) {
    if (!caseId) {
      setSelectedCase(undefined);
      setInstructions([]);
      setCalculations([]);
      setDocuments([]);
      setArtworkData([]);
      setProofRequests([]);
      setProofAssets([]);
      return;
    }
    setError('');
    try {
      const [
        caseRecord,
        loadedInstructions,
        loadedCalculations,
        loadedDocuments,
        loadedArtworkData,
        loadedProofRequests,
        loadedProofAssets
      ] = await Promise.all([
        api.getCase(caseId),
        api.listQuoteInstructions(caseId),
        api.listCostCalculations(caseId),
        api.listQuoteDocuments(caseId),
        api.listArtworkData(caseId),
        api.listProofRequests(caseId),
        api.listProofAssets(caseId)
      ]);
      setSelectedCase(caseRecord);
      setInstructions(loadedInstructions);
      setCalculations(loadedCalculations);
      setDocuments(loadedDocuments);
      setArtworkData(loadedArtworkData);
      setProofRequests(loadedProofRequests);
      setProofAssets(loadedProofAssets);
      setInstructionForm({
        productName: caseRecord.productName,
        expectedQuantity: String(caseRecord.expectedQuantity ?? ''),
        remark: ''
      });
      setCostForm((current) => ({
        quantityTier: current.quantityTier || String(caseRecord.expectedQuantity ?? ''),
        salesUnitPrice: current.salesUnitPrice,
        costTotal: current.costTotal
      }));
      setArtworkForm((current) => ({
        ...current,
        productName: current.productName || caseRecord.productName,
        expectedQuantity: current.expectedQuantity || String(caseRecord.expectedQuantity ?? '')
      }));
      setProofRequestForm((current) => ({
        ...current,
        managementNo: current.managementNo || caseRecord.caseNo,
        designCount: current.designCount || String(loadedArtworkData[0]?.designCount ?? ''),
        plannedQuantity: current.plannedQuantity || String(caseRecord.expectedQuantity ?? '')
      }));
      setProofAssetForm((current) => ({
        ...current,
        versionNo: current.versionNo || String(loadedProofAssets.length + 1)
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '案件详情加载失败');
    }
  }

  useEffect(() => {
    void loadCases();
  }, []);

  useEffect(() => {
    void loadSelectedCase(selectedCaseId);
  }, [selectedCaseId]);

  async function withBusy(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }

  async function createCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await withBusy(async () => {
      const created = await api.createCase({
        customerName: caseForm.customerName.trim(),
        salesUserId: toNumber(caseForm.salesUserId),
        productName: caseForm.productName.trim(),
        productCategory: caseForm.productCategory.trim() || undefined,
        expectedQuantity: toNumber(caseForm.expectedQuantity),
        expectedDeliveryDate: caseForm.expectedDeliveryDate || undefined
      });
      setCaseForm(emptyCaseForm);
      setIsCreatingCase(false);
      setMessage(`已创建案件 ${created.caseNo}`);
      await loadCases(created.caseId);
    });
  }

  async function transitionCase(targetStatus: CaseStatus, reason: string, relatedDocumentType?: string, relatedDocumentId?: string) {
    if (!selectedCase) {
      return;
    }
    await withBusy(async () => {
      const updated = await api.transitionCase(selectedCase.caseId, {
        actorUserId: 1,
        targetStatus,
        reason,
        relatedDocumentType,
        relatedDocumentId
      });
      setMessage(`案件已推进到 ${CASE_STATUSES[updated.status]}`);
      await loadCases(updated.caseId);
      await loadSelectedCase(updated.caseId);
    });
  }

  async function createInstruction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase) {
      return;
    }
    await withBusy(async () => {
      await api.createQuoteInstruction({
        caseId: selectedCase.caseId,
        requestedBy: 1,
        productName: instructionForm.productName.trim(),
        expectedQuantity: Number(instructionForm.expectedQuantity),
        remark: instructionForm.remark.trim() || undefined
      });
      setMessage('見積指示已保存');
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  async function createCalculation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase || !latestInstruction) {
      return;
    }
    await withBusy(async () => {
      const created = await api.createCostCalculation({
        caseId: selectedCase.caseId,
        quoteInstructionId: latestInstruction.quoteInstructionId,
        quantityTier: Number(costForm.quantityTier),
        salesUnitPrice: Number(costForm.salesUnitPrice),
        costTotal: Number(costForm.costTotal)
      });
      if (selectedCase.status === 'WAITING_ESTIMATE' && created.grossMarginRate < LOW_MARGIN_THRESHOLD) {
        await api.transitionCase(selectedCase.caseId, {
          actorUserId: 1,
          targetStatus: 'ESTIMATE_PENDING_APPROVAL',
          reason: 'low margin quote calculation',
          relatedDocumentType: 'CostCalculation',
          relatedDocumentId: String(created.costCalculationId)
        });
      }
      setMessage(
        created.grossMarginRate < LOW_MARGIN_THRESHOLD
          ? '原価計算已保存，毛利率低于 15%，已进入审批'
          : '原価計算已保存'
      );
      await loadCases(selectedCase.caseId);
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  async function createQuoteDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase || !latestCalculation) {
      return;
    }
    await withBusy(async () => {
      const lowMargin = latestCalculation.grossMarginRate < LOW_MARGIN_THRESHOLD;
      const document = await api.createQuoteDocument({
        caseId: selectedCase.caseId,
        costCalculationId: latestCalculation.costCalculationId,
        customerName: selectedCase.customerName,
        productName: selectedCase.productName,
        specSummary: quoteForm.specSummary.trim() || selectedCase.productCategory || undefined,
        quantity: latestCalculation.quantityTier,
        unitPrice: latestCalculation.salesUnitPrice,
        totalAmount: latestCalculation.salesAmount,
        remark: quoteForm.remark.trim() || undefined,
        approvedLowMargin: selectedCase.status === 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION' && lowMargin
      });
      if (selectedCase.status === 'WAITING_ESTIMATE') {
        await api.transitionCase(selectedCase.caseId, {
          actorUserId: 1,
          targetStatus: 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION',
          reason: 'quote document generated',
          relatedDocumentType: 'QuoteDocument',
          relatedDocumentId: String(document.quoteDocumentId)
        });
      }
      setMessage('御見積書已生成，可发送客户确认链接');
      await loadCases(selectedCase.caseId);
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  async function createArtwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase) {
      return;
    }
    await withBusy(async () => {
      const created = await api.createArtworkData({
        caseId: selectedCase.caseId,
        productName: artworkForm.productName.trim(),
        designCount: toNumber(artworkForm.designCount),
        expectedQuantity: toNumber(artworkForm.expectedQuantity),
        artworkDataUrl: artworkForm.artworkDataUrl.trim(),
        proofColorNotes: artworkForm.proofColorNotes.trim() || undefined,
        proofQuantityNotes: artworkForm.proofQuantityNotes.trim() || undefined,
        deliveryScheduleNotes: artworkForm.deliveryScheduleNotes.trim() || undefined,
        customerComment: artworkForm.customerComment.trim() || undefined,
        registeredBy: 1
      });
      if (selectedCase.status === 'WAITING_ARTWORK') {
        await api.transitionCase(selectedCase.caseId, {
          actorUserId: 1,
          targetStatus: 'ARTWORK_REGISTERED',
          reason: 'artwork data registered',
          relatedDocumentType: 'ArtworkData',
          relatedDocumentId: String(created.artworkDataId)
        });
      }
      setMessage('入稿数据已登记');
      setArtworkForm(emptyArtworkForm);
      await loadCases(selectedCase.caseId);
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  async function createProofRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase || !latestArtwork) {
      return;
    }
    await withBusy(async () => {
      const created = await api.createProofRequest({
        caseId: selectedCase.caseId,
        artworkDataId: latestArtwork.artworkDataId,
        managementNo: proofRequestForm.managementNo.trim() || selectedCase.caseNo,
        requestDate: proofRequestForm.requestDate || undefined,
        requestedBy: 1,
        assigneeName: proofRequestForm.assigneeName.trim() || undefined,
        productName: selectedCase.productName,
        partSizesText: proofRequestForm.partSizesText.trim() || undefined,
        designCount: toNumber(proofRequestForm.designCount),
        plannedDeliveryDate: proofRequestForm.plannedDeliveryDate || undefined,
        plannedQuantity: proofRequestForm.plannedQuantity.trim() || undefined,
        directShipFlag: proofRequestForm.directShipFlag,
        patternOutputFlag: proofRequestForm.patternOutputFlag,
        machineMode: proofRequestForm.machineMode.trim() || undefined,
        colorSettingNotes: proofRequestForm.colorSettingNotes.trim() || undefined,
        proofArrivalDesiredAt: proofRequestForm.proofArrivalDesiredAt.trim() || undefined,
        requiredQuantity: proofRequestForm.requiredQuantity.trim() || undefined,
        accessoriesNotes: proofRequestForm.accessoriesNotes.trim() || undefined,
        proofSpecNotes: proofRequestForm.proofSpecNotes.trim() || undefined,
        shippingAddressNotes: proofRequestForm.shippingAddressNotes.trim() || undefined,
        remark: proofRequestForm.remark.trim() || undefined
      });
      if (['ARTWORK_REGISTERED', 'REPROOF_REQUIRED'].includes(selectedCase.status)) {
        await api.transitionCase(selectedCase.caseId, {
          actorUserId: 1,
          targetStatus: 'PROOF_REQUEST_CREATED',
          reason: 'proof request created',
          relatedDocumentType: 'ProofRequest',
          relatedDocumentId: String(created.proofRequestId)
        });
      }
      setMessage('校正依頼已保存');
      await loadCases(selectedCase.caseId);
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  async function createProofAsset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase || !latestProofRequest) {
      return;
    }
    await withBusy(async () => {
      const created = await api.createProofAsset({
        caseId: selectedCase.caseId,
        proofRequestId: latestProofRequest.proofRequestId,
        versionNo: Number(proofAssetForm.versionNo),
        proofPdfUrl: proofAssetForm.proofPdfUrl.trim(),
        proofDataUrl: proofAssetForm.proofDataUrl.trim() || undefined,
        remark: proofAssetForm.remark.trim() || undefined,
        uploadedBy: 1
      });
      if (selectedCase.status === 'PLATEMAKING_IN_PROGRESS') {
        await api.transitionCase(selectedCase.caseId, {
          actorUserId: 1,
          targetStatus: 'PROOF_PDF_READY',
          reason: 'proof PDF ready',
          relatedDocumentType: 'ProofAsset',
          relatedDocumentId: String(created.proofAssetId)
        });
      }
      setMessage('校正 PDF 链接已保存，可发送客户确认');
      setProofAssetForm(emptyProofAssetForm);
      await loadCases(selectedCase.caseId);
      await loadSelectedCase(selectedCase.caseId);
    });
  }

  const nextTransition = selectedCase ? transitionLabels[selectedCase.status] : undefined;
  const canCreateInstruction = selectedCase?.status === 'WAITING_ESTIMATE' || selectedCase?.status === 'SPEC_CHANGE_RECALCULATION';
  const canCreateCalculation = Boolean(selectedCase && latestInstruction && ['WAITING_ESTIMATE', 'SPEC_CHANGE_RECALCULATION'].includes(selectedCase.status));
  const canCreateDocument = Boolean(
    selectedCase &&
      latestCalculation &&
      (selectedCase.status === 'WAITING_ESTIMATE' ||
        selectedCase.status === 'ESTIMATE_PENDING_CUSTOMER_CONFIRMATION')
  );
  const canCreateArtwork = selectedCase?.status === 'WAITING_ARTWORK';
  const canCreateProofRequest = Boolean(selectedCase && latestArtwork && ['ARTWORK_REGISTERED', 'REPROOF_REQUIRED'].includes(selectedCase.status));
  const canCreateProofAsset = Boolean(selectedCase && latestProofRequest && selectedCase.status === 'PLATEMAKING_IN_PROGRESS');

  return (
    <AppShell
      eyebrow="内部 ERP 管理端"
      title="TCP ERP"
      actions={
        <div className="header-actions">
          <Button variant="secondary" type="button" onClick={() => void loadCases()} disabled={busy}>
            <RefreshCw size={16} />
            刷新
          </Button>
          <Button type="button" onClick={() => setIsCreatingCase((current) => !current)}>
            新建案件
          </Button>
        </div>
      }
    >
      <div className="workspace">
        <nav className="side-nav" aria-label="Main menu">
          {menu.map(([label, Icon]) => (
            <button key={label} className="nav-item" type="button">
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <section className="content-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Phase 1</p>
              <h2>案件到校正</h2>
            </div>
            {nextTransition ? (
              <Button
                type="button"
                onClick={() => void transitionCase(nextTransition.target, nextTransition.label)}
                disabled={busy}
              >
                {nextTransition.label}
              </Button>
            ) : null}
          </div>

          {message ? <p className="notice">{message}</p> : null}
          {error ? <p className="error">{error}</p> : null}

          {isCreatingCase ? (
            <form className="form-grid" onSubmit={(event) => void createCase(event)}>
              <label>
                客户名
                <input required value={caseForm.customerName} onChange={(event) => setCaseForm({ ...caseForm, customerName: event.target.value })} />
              </label>
              <label>
                商品名
                <input required value={caseForm.productName} onChange={(event) => setCaseForm({ ...caseForm, productName: event.target.value })} />
              </label>
              <label>
                品类
                <input value={caseForm.productCategory} onChange={(event) => setCaseForm({ ...caseForm, productCategory: event.target.value })} />
              </label>
              <label>
                预计数量
                <input type="number" min="1" value={caseForm.expectedQuantity} onChange={(event) => setCaseForm({ ...caseForm, expectedQuantity: event.target.value })} />
              </label>
              <label>
                预计交期
                <input type="date" value={caseForm.expectedDeliveryDate} onChange={(event) => setCaseForm({ ...caseForm, expectedDeliveryDate: event.target.value })} />
              </label>
              <label>
                销售担当 ID
                <input type="number" min="1" value={caseForm.salesUserId} onChange={(event) => setCaseForm({ ...caseForm, salesUserId: event.target.value })} />
              </label>
              <div className="form-actions">
                <Button type="submit" disabled={busy}>保存案件</Button>
              </div>
            </form>
          ) : null}

          <div className="metric-grid">
            <div>
              <span>待概算核价</span>
              <strong>{metrics.estimate}</strong>
            </div>
            <div>
              <span>报价确认中</span>
              <strong>{metrics.quoteCustomer}</strong>
            </div>
            <div>
              <span>待入稿</span>
              <strong>{metrics.artwork}</strong>
            </div>
            <div>
              <span>校正确认中</span>
              <strong>{metrics.proofCustomer}</strong>
            </div>
          </div>

          <div className="split-layout">
            <div className="table-panel">
              <table>
                <thead>
                  <tr>
                    <th>案件</th>
                    <th>客户</th>
                    <th>商品</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={4}>加载中...</td></tr>
                  ) : cases.length === 0 ? (
                    <tr><td colSpan={4}>暂无案件</td></tr>
                  ) : (
                    cases.map((item) => (
                      <tr
                        key={item.caseId}
                        className={selectedCaseId === item.caseId ? 'selected-row' : undefined}
                        onClick={() => setSelectedCaseId(item.caseId)}
                      >
                        <td>{item.caseNo}</td>
                        <td>{item.customerName}</td>
                        <td>{item.productName}</td>
                        <td><StatusBadge status={item.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <aside className="detail-panel">
              {selectedCase ? (
                <>
                  <div className="detail-header">
                    <div>
                      <p className="eyebrow">{selectedCase.caseNo}</p>
                      <h3>{selectedCase.productName}</h3>
                    </div>
                    <StatusBadge status={selectedCase.status} />
                  </div>
                  <dl className="detail-list">
                    <div><dt>客户</dt><dd>{selectedCase.customerName}</dd></div>
                    <div><dt>品类</dt><dd>{selectedCase.productCategory || '-'}</dd></div>
                    <div><dt>预计数量</dt><dd>{selectedCase.expectedQuantity ?? '-'}</dd></div>
                    <div><dt>预计交期</dt><dd>{selectedCase.expectedDeliveryDate || '-'}</dd></div>
                    <div><dt>入稿链接</dt><dd>{latestArtwork?.artworkDataUrl || '-'}</dd></div>
                    <div><dt>校正PDF</dt><dd>{latestProofAsset?.proofPdfUrl || '-'}</dd></div>
                  </dl>
                </>
              ) : (
                <p>选择一个案件查看流程。</p>
              )}
            </aside>
          </div>

          {selectedCase ? (
            <>
              <div className="flow-grid">
                <section className="flow-panel">
                  <div className="flow-heading">
                    <span>1</span>
                    <h3>見積指示</h3>
                  </div>
                  <form className="stack-form" onSubmit={(event) => void createInstruction(event)}>
                    <label>
                      商品名
                      <input required value={instructionForm.productName} onChange={(event) => setInstructionForm({ ...instructionForm, productName: event.target.value })} />
                    </label>
                    <label>
                      数量
                      <input required type="number" min="1" value={instructionForm.expectedQuantity} onChange={(event) => setInstructionForm({ ...instructionForm, expectedQuantity: event.target.value })} />
                    </label>
                    <label>
                      备注 / 规格要点
                      <textarea value={instructionForm.remark} onChange={(event) => setInstructionForm({ ...instructionForm, remark: event.target.value })} />
                    </label>
                    <Button type="submit" disabled={busy || !canCreateInstruction}>保存見積指示</Button>
                  </form>
                  {latestInstruction ? <p className="small-text">最新指示：{latestInstruction.productName} / {latestInstruction.expectedQuantity} pcs</p> : null}
                </section>

                <section className="flow-panel">
                  <div className="flow-heading">
                    <span>2</span>
                    <h3>原価計算</h3>
                  </div>
                  <form className="stack-form" onSubmit={(event) => void createCalculation(event)}>
                    <label>
                      数量 tier
                      <input required type="number" min="1" value={costForm.quantityTier} onChange={(event) => setCostForm({ ...costForm, quantityTier: event.target.value })} />
                    </label>
                    <label>
                      销售单价
                      <input required type="number" min="0" step="0.01" value={costForm.salesUnitPrice} onChange={(event) => setCostForm({ ...costForm, salesUnitPrice: event.target.value })} />
                    </label>
                    <label>
                      成本总额
                      <input required type="number" min="0" step="0.01" value={costForm.costTotal} onChange={(event) => setCostForm({ ...costForm, costTotal: event.target.value })} />
                    </label>
                    <Button type="submit" disabled={busy || !canCreateCalculation}>保存原価計算</Button>
                  </form>
                  {latestCalculation ? (
                    <p className={latestCalculation.grossMarginRate < LOW_MARGIN_THRESHOLD ? 'warning-text' : 'small-text'}>
                      毛利率 {formatPercent(latestCalculation.grossMarginRate)} / 销售额 {formatCurrency(latestCalculation.salesAmount)}
                    </p>
                  ) : null}
                </section>

                <section className="flow-panel">
                  <div className="flow-heading">
                    <span>3</span>
                    <h3>御見積書</h3>
                  </div>
                  <form className="stack-form" onSubmit={(event) => void createQuoteDocument(event)}>
                    <label>
                      仕様摘要
                      <textarea value={quoteForm.specSummary} onChange={(event) => setQuoteForm({ ...quoteForm, specSummary: event.target.value })} />
                    </label>
                    <label>
                      报价备注
                      <textarea value={quoteForm.remark} onChange={(event) => setQuoteForm({ ...quoteForm, remark: event.target.value })} />
                    </label>
                    <Button type="submit" disabled={busy || !canCreateDocument}>生成御見積書</Button>
                  </form>
                  {latestDocument ? (
                    <div className="quote-link">
                      <Link2 size={16} />
                      <a href={quotePortalLink(latestDocument.confirmationToken)} target="_blank" rel="noreferrer">
                        打开客户报价确认
                      </a>
                    </div>
                  ) : null}
                </section>
              </div>

              <div className="flow-grid production-flow">
                <section className="flow-panel">
                  <div className="flow-heading">
                    <span><Upload size={16} /></span>
                    <h3>入稿数据</h3>
                  </div>
                  <form className="stack-form" onSubmit={(event) => void createArtwork(event)}>
                    <label>
                      商品名
                      <input required value={artworkForm.productName} onChange={(event) => setArtworkForm({ ...artworkForm, productName: event.target.value })} />
                    </label>
                    <label>
                      柄数
                      <input type="number" min="1" value={artworkForm.designCount} onChange={(event) => setArtworkForm({ ...artworkForm, designCount: event.target.value })} />
                    </label>
                    <label>
                      予定数量
                      <input type="number" min="1" value={artworkForm.expectedQuantity} onChange={(event) => setArtworkForm({ ...artworkForm, expectedQuantity: event.target.value })} />
                    </label>
                    <label>
                      入稿データリンク / 路径
                      <input required value={artworkForm.artworkDataUrl} onChange={(event) => setArtworkForm({ ...artworkForm, artworkDataUrl: event.target.value })} />
                    </label>
                    <label>
                      校正色 / 数量 / 纳期备注
                      <textarea value={artworkForm.customerComment} onChange={(event) => setArtworkForm({ ...artworkForm, customerComment: event.target.value })} />
                    </label>
                    <Button type="submit" disabled={busy || !canCreateArtwork}>登记入稿</Button>
                  </form>
                  {latestArtwork ? <p className="small-text">最新入稿：{latestArtwork.artworkDataUrl}</p> : null}
                </section>

                <section className="flow-panel wide-flow-panel">
                  <div className="flow-heading">
                    <span><FileSpreadsheet size={16} /></span>
                    <h3>校正依頼書</h3>
                  </div>
                  <form className="stack-form compact-form" onSubmit={(event) => void createProofRequest(event)}>
                    <label>
                      管理番号
                      <input value={proofRequestForm.managementNo} onChange={(event) => setProofRequestForm({ ...proofRequestForm, managementNo: event.target.value })} />
                    </label>
                    <label>
                      依頼日
                      <input type="date" value={proofRequestForm.requestDate} onChange={(event) => setProofRequestForm({ ...proofRequestForm, requestDate: event.target.value })} />
                    </label>
                    <label>
                      担当
                      <input value={proofRequestForm.assigneeName} onChange={(event) => setProofRequestForm({ ...proofRequestForm, assigneeName: event.target.value })} />
                    </label>
                    <label>
                      パーツ寸法
                      <input value={proofRequestForm.partSizesText} onChange={(event) => setProofRequestForm({ ...proofRequestForm, partSizesText: event.target.value })} placeholder="例：パーツ① 90mm x 200mm" />
                    </label>
                    <label>
                      予定納期
                      <input type="date" value={proofRequestForm.plannedDeliveryDate} onChange={(event) => setProofRequestForm({ ...proofRequestForm, plannedDeliveryDate: event.target.value })} />
                    </label>
                    <label>
                      必要個数
                      <input value={proofRequestForm.requiredQuantity} onChange={(event) => setProofRequestForm({ ...proofRequestForm, requiredQuantity: event.target.value })} />
                    </label>
                    <label>
                      機種 / 印刷モード
                      <input value={proofRequestForm.machineMode} onChange={(event) => setProofRequestForm({ ...proofRequestForm, machineMode: event.target.value })} />
                    </label>
                    <label>
                      色調整
                      <textarea value={proofRequestForm.colorSettingNotes} onChange={(event) => setProofRequestForm({ ...proofRequestForm, colorSettingNotes: event.target.value })} />
                    </label>
                    <label>
                      校正仕様指示
                      <textarea value={proofRequestForm.proofSpecNotes} onChange={(event) => setProofRequestForm({ ...proofRequestForm, proofSpecNotes: event.target.value })} />
                    </label>
                    <label>
                      発送先 / 備考
                      <textarea value={proofRequestForm.shippingAddressNotes} onChange={(event) => setProofRequestForm({ ...proofRequestForm, shippingAddressNotes: event.target.value })} />
                    </label>
                    <label className="check-label">
                      <input type="checkbox" checked={proofRequestForm.directShipFlag} onChange={(event) => setProofRequestForm({ ...proofRequestForm, directShipFlag: event.target.checked })} />
                      直送あり
                    </label>
                    <label className="check-label">
                      <input type="checkbox" checked={proofRequestForm.patternOutputFlag} onChange={(event) => setProofRequestForm({ ...proofRequestForm, patternOutputFlag: event.target.checked })} />
                      パターン出しあり
                    </label>
                    <Button type="submit" disabled={busy || !canCreateProofRequest}>保存校正依頼</Button>
                  </form>
                  {latestProofRequest ? <p className="small-text">最新校正依頼：{latestProofRequest.managementNo || latestProofRequest.proofRequestId}</p> : null}
                </section>

                <section className="flow-panel">
                  <div className="flow-heading">
                    <span><MessageSquare size={16} /></span>
                    <h3>校正PDF确认</h3>
                  </div>
                  <form className="stack-form" onSubmit={(event) => void createProofAsset(event)}>
                    <label>
                      版次
                      <input required type="number" min="1" value={proofAssetForm.versionNo} onChange={(event) => setProofAssetForm({ ...proofAssetForm, versionNo: event.target.value })} />
                    </label>
                    <label>
                      校正 PDF 链接 / 路径
                      <input required value={proofAssetForm.proofPdfUrl} onChange={(event) => setProofAssetForm({ ...proofAssetForm, proofPdfUrl: event.target.value })} />
                    </label>
                    <label>
                      校正データ链接 / 路径
                      <input value={proofAssetForm.proofDataUrl} onChange={(event) => setProofAssetForm({ ...proofAssetForm, proofDataUrl: event.target.value })} />
                    </label>
                    <label>
                      备注
                      <textarea value={proofAssetForm.remark} onChange={(event) => setProofAssetForm({ ...proofAssetForm, remark: event.target.value })} />
                    </label>
                    <Button type="submit" disabled={busy || !canCreateProofAsset}>保存校正PDF</Button>
                  </form>
                  {latestProofAsset ? (
                    <div className="quote-link">
                      <Link2 size={16} />
                      <a href={proofPortalLink(latestProofAsset.confirmationToken)} target="_blank" rel="noreferrer">
                        打开客户校正确认
                      </a>
                    </div>
                  ) : null}
                </section>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
