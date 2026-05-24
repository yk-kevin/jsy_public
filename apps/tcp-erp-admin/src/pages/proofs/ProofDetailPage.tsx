import { DeleteOutlined, FileOutlined, PlusOutlined, RollbackOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofRequestTemplateSummary, ProofSampleColorCandidate, ProofSampleItem } from '@tcp/api-client';
import type { FormInstance } from 'antd';
import { Alert, Button, Card, Empty, Form, Image, Input, InputNumber, Modal, Popconfirm, Select, Space, Tooltip, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery as SharedFilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton, currentUser, hasRole } from '../../auth/permissions';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';

function formValues(requestForm?: ProofRequestForm) {
  const values: Record<string, string | number | undefined> = {};
  for (const field of requestForm?.fields ?? []) {
    values[field.fieldKey] = field.valueText;
    values[`${field.fieldKey}__fileId`] = field.fileId;
  }
  return values;
}

function fileExtension(file: { fileName?: string; fileUrl?: string }) {
  const source = file.fileName || file.fileUrl || '';
  return source.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
}

function isPreviewImage(file: { fileName?: string; fileUrl?: string }) {
  return ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(fileExtension(file));
}

function isPreviewPdf(file: { fileName?: string; fileUrl?: string }) {
  return fileExtension(file) === 'pdf';
}

function salesOriginalFiles(files: BusinessFile[]) {
  return files.filter((file) => file.fileType === 'sales_original_material');
}

function isClosedProofStatus(status?: string) {
  return ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(status ?? '');
}

function isSalesEditableStatus(status?: string) {
  return !status || status === 'PROOF_REQUEST_CREATED';
}

function isPrepressEditableStatus(status?: string) {
  return status === 'PLATEMAKING_IN_PROGRESS' || status === '制版処理中';
}

type PreviewFile = {
  id: number;
  fileType?: string;
  fileName: string;
  fileUrl?: string;
  remark?: string;
  uploadedAt?: string;
};

type ProofRound = NonNullable<ProofDetail['rounds']>[number];

function proofRoundLabel(roundNo: number) {
  const labels = ['', '第一版', '第二版', '第三版', '第四版', '第五版'];
  return labels[roundNo] ?? `第${roundNo}版`;
}

function proofRoundStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    PROOF_REQUEST_CREATED: '校正依頼準備中',
    REQUESTED: '校正依頼済み',
    PLATEMAKING_IN_PROGRESS: '制版処理中',
    PROOF_SAMPLE_IN_PROGRESS: 'サンプル製作中',
    PROOF_SAMPLE_RECEIVING: '顧客フィードバック待ち',
    REPROOF_REQUIRED: '再校正',
    PROOF_APPROVED: '校了',
    WAITING_PLATE_RELEASE: '下版待ち',
    COMPLETED: '完了'
  };
  return status ? labels[status] ?? status : '';
}

function samplePatternName(index: number) {
  let cursor = index + 1;
  let label = '';
  while (cursor > 0) {
    cursor -= 1;
    label = String.fromCharCode(65 + (cursor % 26)) + label;
    cursor = Math.floor(cursor / 26);
  }
  return `柄${label}`;
}

const sampleRequirementOptions = [
  { value: 'PLANNED', label: 'サンプル提出あり' },
  { value: 'SAMPLE_NOT_REQUIRED', label: 'サンプル提出不要' }
];

function sampleRequirementStatus(status?: string) {
  return sampleRequirementOptions.some((option) => option.value === status) ? status : 'PLANNED';
}

function sampleItemsToFormRows(items?: ProofSampleItem[]) {
  return (items ?? []).map((item) => ({
    sampleItemId: item.sampleItemId,
    sourceSampleItemId: item.sourceSampleItemId,
    itemName: item.itemName,
    customerRequirement: item.customerRequirement,
    customerFileId: item.customerFileId,
    plannedQuantity: item.plannedQuantity,
    colorCandidates: colorCandidatesToFormRows(item.colorCandidates, item.plannedQuantity),
    status: sampleRequirementStatus(item.status),
    sortOrder: item.sortOrder
  }));
}

function sampleItemPayloads(items: Partial<ProofSampleItem>[]) {
  return items.map((item, index) => ({
    sampleItemId: item.sampleItemId,
    itemName: item.itemName || samplePatternName(index),
    customerRequirement: item.customerRequirement,
    customerFileId: item.customerFileId,
    plannedQuantity: sampleItemColorTotal(item.colorCandidates) || item.plannedQuantity,
    status: sampleRequirementStatus(item.status),
    sortOrder: item.sortOrder ?? (index + 1) * 10,
    colorCandidates: (item.colorCandidates ?? []).map((color, colorIndex) => ({
      colorCandidateId: color.colorCandidateId,
      colorName: color.colorName,
      plannedQuantity: color.plannedQuantity ?? 0,
      finalSelected: color.finalSelected ?? false,
      sortOrder: color.sortOrder ?? (colorIndex + 1) * 10
    }))
  }));
}

function colorCandidatesToFormRows(items?: ProofSampleColorCandidate[], fallbackQuantity?: number) {
  if (items?.length) {
    return items.map((item, index) => ({
      colorCandidateId: item.colorCandidateId,
      colorName: item.colorName,
      plannedQuantity: item.plannedQuantity ?? 0,
      finalSelected: item.finalSelected ?? false,
      sortOrder: item.sortOrder ?? (index + 1) * 10
    }));
  }
  return [{ colorName: '', plannedQuantity: fallbackQuantity ?? 0, finalSelected: false, sortOrder: 10 }];
}

function sampleItemColorTotal(items?: Partial<ProofSampleColorCandidate>[]) {
  return (items ?? []).reduce((sum, item) => sum + Number(item.plannedQuantity ?? 0), 0);
}

export function ProofDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [templates, setTemplates] = useState<ProofRequestTemplateSummary[]>([]);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [savingForm, setSavingForm] = useState(false);
  const [bulkSampleQuantity, setBulkSampleQuantity] = useState<number | null>(null);
  const [form] = Form.useForm();
  const [sampleForm] = Form.useForm();
  const watchedSampleItems = Form.useWatch('items', sampleForm) as Partial<ProofSampleItem>[] | undefined;

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    const [proofFiles, templateRows, loadedFormResult] = await Promise.all([
      platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
      platformClient.listProofRequestTemplates(loaded.main.productCategory),
      platformClient.getProofRequestForm(id).catch(() => undefined)
    ]);
    setProof(loaded);
    setFiles(Array.isArray(proofFiles) ? proofFiles : []);
    setTemplates(Array.isArray(templateRows) ? templateRows : []);
    setRequestForm(loadedFormResult);
    form.setFieldsValue(formValues(loadedFormResult));
    sampleForm.setFieldsValue({
      items: sampleItemsToFormRows(loaded.sampleItems)
    });
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || isClosedProofStatus(main.status);
  const user = currentUser();
  const isAdmin = hasRole(user, ['ADMIN']);
  const canEditDraftProof = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && isSalesEditableStatus(main?.status);
  const canEditSentProof = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER', 'PREPRESS']) && !readonly && isPrepressEditableStatus(main?.status);
  const canEditProofContent = canEditDraftProof || canEditSentProof;
  const canEditRequestForm = canEditProofContent;
  const currentRoundPatterns = proof?.sampleItems ?? [];
  const hasCurrentRoundPattern = currentRoundPatterns.length > 0;
  const canSendPrepress =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) &&
    !readonly &&
    isSalesEditableStatus(main?.status) &&
    ((main?.roundNo ?? 1) <= 1 || hasCurrentRoundPattern);
  const canReturnToSales =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && main?.status === 'PLATEMAKING_IN_PROGRESS';
  const rounds = [...(proof?.rounds ?? [])].sort((left, right) => left.roundNo - right.roundNo);
  const totalPlannedSampleQuantity = (watchedSampleItems ?? []).reduce(
    (sum, item) => sum + (sampleItemColorTotal(item.colorCandidates) || Number(item.plannedQuantity ?? 0)),
    0
  );

  async function switchTemplate(templateId: number) {
    if (!id) return;
    const next = await platformClient.getProofRequestForm(id, templateId);
    setRequestForm(next);
    form.setFieldsValue(formValues(next));
  }

  async function uploadFormFile(file: File, field: ProofRequestFormField) {
    if (!main || !canEditRequestForm) {
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof',
      bizId: String(main.proofRequestId),
      caseId: main.caseId,
      fileType: `proof_field_${field.fieldKey}`,
      remark: `校正依頼書項目:${proofRequestFieldLabel(field)}`
    });
    setFiles((current) => [uploaded, ...current]);
    form.setFieldsValue({ [field.fieldKey]: uploaded.fileName, [`${field.fieldKey}__fileId`]: uploaded.id });
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function uploadSalesOriginalFile(file: File) {
    if (!main || !canEditProofContent) {
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof',
      bizId: String(main.proofRequestId),
      caseId: main.caseId,
      fileType: 'sales_original_material',
      remark: '営業原始需求材料'
    });
    setFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function deleteProofFile(file: BusinessFile) {
    if (!canEditProofContent) {
      return;
    }
    try {
      await platformClient.deleteBusinessFile(file.id);
      setFiles((current) => current.filter((item) => item.id !== file.id));
      if (file.fileType.startsWith('proof_field_')) {
        const fieldKey = file.fileType.replace(/^proof_field_/, '');
        form.setFieldsValue({ [fieldKey]: undefined, [`${fieldKey}__fileId`]: undefined });
      }
      message.success('資料を削除しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '資料の削除に失敗しました');
    }
  }

  function proofRequestFormPayload(values: Record<string, unknown>) {
    return {
      templateId: requestForm?.templateId,
      fields: (requestForm?.fields ?? []).map((field) => ({
        fieldKey: field.fieldKey,
        valueText: values[field.fieldKey] === undefined || values[field.fieldKey] === null ? undefined : String(values[field.fieldKey]),
        fileId: values[`${field.fieldKey}__fileId`] as number | undefined
      }))
    };
  }

  async function persistRequestForm(values: Record<string, unknown>, showSuccess = false) {
    if (!id || !requestForm) {
      return undefined;
    }
    const saved = await platformClient.saveProofRequestForm(id, proofRequestFormPayload(values));
    const reloaded = await platformClient.getProof(id);
    setProof(reloaded);
    setRequestForm(saved);
    form.setFieldsValue(formValues(saved));
    if (showSuccess) {
      message.success('校正依頼書を保存しました');
    }
    return saved;
  }

  function focusFirstValidationError(caught: unknown) {
    const firstField = (caught as { errorFields?: Array<{ name?: Array<string | number> }> }).errorFields?.[0]?.name;
    if (firstField) {
      form.scrollToField(firstField, { block: 'center' });
    }
  }

  async function saveRequestForm() {
    setSavingForm(true);
    try {
      const values = form.getFieldsValue(true);
      await persistRequestForm(values, true);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '校正依頼書の保存に失敗しました');
    } finally {
      setSavingForm(false);
    }
  }

  async function sendToPrepress() {
    if (!main || !canSendPrepress) return;
    if (!requestForm) {
      message.error('校正依頼書を読み込んでから制版へ送信してください');
      return;
    }
    try {
      const values = await form.validateFields();
      await persistRequestForm(values);
      const updated = await platformClient.sendProofToPrepress(main.proofRequestId);
      setProof(updated);
      message.success('制版へ送信しました');
      const proofNo = encodeURIComponent(updated.main?.proofNo ?? main.proofNo ?? id ?? '');
      navigate(`/proofs/${proofNo}/prepress`);
    } catch (caught) {
      if ((caught as { errorFields?: unknown[] }).errorFields) {
        focusFirstValidationError(caught);
        message.error('未入力の校正依頼書項目を入力してから制版へ送信してください');
        return;
      }
      message.error(caught instanceof Error ? caught.message : '制版への送信に失敗しました');
    }
  }

  function returnToSalesPreparation() {
    if (!main || !canReturnToSales) return;
    Modal.confirm({
      title: '校正依頼を営業準備中へ戻す',
      content: '差し戻し後は営業が依頼書を再編集して、再度制版へ送信できます。制版担当にはこの依頼が表示されなくなります。',
      okText: '差し戻す',
      cancelText: 'キャンセル',
      onOk: async () => {
        const updated = await platformClient.returnProofToSales(main.proofRequestId);
        setProof(updated);
        message.success('校正依頼を営業準備中へ戻しました');
      }
    });
  }

  async function saveSampleItems() {
    if (!id || !canEditProofContent) return;
    const values = await sampleForm.validateFields();
    const updated = await platformClient.saveProofSampleItems(id, {
      items: sampleItemPayloads(values.items ?? [])
    });
    setProof(updated);
    sampleForm.setFieldsValue({ items: sampleItemsToFormRows(updated.sampleItems) });
    message.success('校正柄予定を保存しました');
  }

  function applyBulkSampleQuantity() {
    if (bulkSampleQuantity === null) {
      message.warning('一括数量を入力してください');
      return;
    }
    const quantity = Number(bulkSampleQuantity);
    if (!Number.isFinite(quantity)) {
      message.warning('一括数量を正しく入力してください');
      return;
    }
    const items = (sampleForm.getFieldValue('items') ?? []) as Partial<ProofSampleItem>[];
    let colorCount = 0;
    const nextItems = items.map((item) => {
      const nextColors = (item.colorCandidates ?? []).map((color) => {
        colorCount += 1;
        return { ...color, plannedQuantity: quantity };
      });
      return {
        ...item,
        plannedQuantity: nextColors.length ? sampleItemColorTotal(nextColors) : quantity,
        colorCandidates: nextColors
      };
    });
    if (!items.length || colorCount === 0) {
      message.warning('反映する色候補がありません');
      return;
    }
    sampleForm.setFieldsValue({ items: nextItems });
    message.success('一括数量を反映しました');
  }

  return (
    <div className="page">
      <PageHeader
        title="校正依頼書"
        breadcrumb={['校正管理', id ?? '—', '校正依頼書']}
        actions={
          <Space wrap>
            {isAdmin ? <AdminProofViewSwitcher proofNo={main?.proofNo ?? id} current="detail" status={main?.status} factoryShareStatus={proof?.handoff?.factoryShareStatus} /> : null}
            <PermissionButton permission="sendProofPrepress" disabled={!canSendPrepress} onClick={() => void sendToPrepress()}>
              制版へ送信
            </PermissionButton>
            <PermissionButton
              permission="returnProofSales"
              icon={<RollbackOutlined />}
              disabled={!canReturnToSales}
              onClick={() => returnToSalesPreparation()}
            >
              校正依頼準備中へ戻す
            </PermissionButton>
          </Space>
        }
      />
      <Card
        className="qf-card"
        title="校正依頼書"
        extra={
          <Space>
            <Select
              value={requestForm?.templateId}
              style={{ minWidth: 260 }}
              options={templates.map((template) => ({ value: template.templateId, label: template.templateName }))}
              onChange={(value) => void switchTemplate(value)}
              disabled={!canEditRequestForm}
            />
            <Button type="primary" icon={<SaveOutlined />} loading={savingForm} disabled={!canEditRequestForm || !requestForm} onClick={() => void saveRequestForm()}>
              依頼書を保存
            </Button>
          </Space>
        }
      >
        <ProofRoundSwitcher
          rounds={rounds}
          currentProofNo={main?.proofNo ?? id}
          currentRound={main}
          onSelect={(proofNo) => navigate(`/proofs/${proofNo}`)}
        />
        {main ? (
          <ProofRequestTemplateView
            main={main}
            requestForm={requestForm}
            form={form}
            readonly={!canEditRequestForm}
            files={files}
            onUploadFieldFile={uploadFormFile}
            onDeleteFieldFile={deleteProofFile}
          />
        ) : (
          <Empty description="校正依頼書データがありません" />
        )}
        <ProofRequestRevisionHistory revisions={proof?.requestFormRevisions ?? []} />
      </Card>
      <Card
        className="qf-card"
        title="営業側ファイル"
        extra={
          <Upload showUploadList={false} beforeUpload={(file) => uploadSalesOriginalFile(file)} disabled={!canEditProofContent}>
            <Button size="small" icon={<UploadOutlined />} disabled={!canEditProofContent}>アップロード</Button>
          </Upload>
        }
      >
        <SharedFilePreviewGallery
          files={salesOriginalFiles(files)}
          emptyText="営業原始需求材料はまだ登録されていません"
          onDeleteFile={(file) => deleteProofFile(file as BusinessFile)}
          deleteDisabled={!canEditProofContent}
        />
      </Card>
      <Card
        className="qf-card"
        title="今回の校正柄・色候補"
        extra={
          <div className="proof-sample-toolbar">
            <div className="proof-sample-bulk-fill">
              <span>一括数量</span>
              <InputNumber
                min={0}
                precision={0}
                placeholder="例: 5"
                value={bulkSampleQuantity ?? undefined}
                disabled={!canEditProofContent}
                onChange={(value) => setBulkSampleQuantity(value)}
              />
              <Button disabled={!canEditProofContent || bulkSampleQuantity === null} onClick={() => applyBulkSampleQuantity()}>
                全色候補に反映
              </Button>
            </div>
            <Button type="primary" icon={<SaveOutlined />} disabled={!canEditProofContent} onClick={() => void saveSampleItems()}>
              今回の柄を保存
            </Button>
          </div>
        }
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={`総打样生産数量: ${totalPlannedSampleQuantity.toLocaleString()} 件`}
          description="各柄の色候補ごとの数量を合計します。画像から数量や色は推定しません。"
        />
        {main && main.roundNo > 1 && !hasCurrentRoundPattern ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="今回の校正柄がありません。"
            description="再校正対象の柄を追加してから制版へ送信してください。"
          />
        ) : null}
        <Form form={sampleForm} layout="vertical" disabled={!canEditProofContent}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <div className="proof-sample-demand-list">
                {fields.length ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="今回の校正柄はまだありません" />}
                {fields.map((field, index) => {
                  const row = sampleForm.getFieldValue(['items', field.name]) as Partial<ProofSampleItem> | undefined;
                  return (
                    <div className="proof-sample-demand-card proof-sample-demand-card-editable" key={field.key}>
                      <div className="proof-sample-demand-card-head">
                        <div className="proof-sample-demand-title">
                          <span className="proof-sample-demand-index">柄 {index + 1}</span>
                          <span>{row?.itemName || samplePatternName(index)}</span>
                        </div>
                        <Button
                          danger
                          className="proof-sample-delete-button"
                          icon={<DeleteOutlined />}
                          size="small"
                          type="text"
                          disabled={!canEditProofContent}
                          onClick={() => remove(field.name)}
                        >
                          削除
                        </Button>
                      </div>
                      <div className="proof-sample-demand-fields">
                        <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sourceSampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'customerFileId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sortOrder']} hidden initialValue={(index + 1) * 10}><InputNumber /></Form.Item>
                        <Form.Item className="proof-sample-field-name" label="柄名" name={[field.name, 'itemName']} rules={[{ required: true, message: '柄名を入力してください' }]}>
                          <Input placeholder="例: 柄A / B図案" />
                        </Form.Item>
                        <Form.Item className="proof-sample-field-status" label="サンプル提出" name={[field.name, 'status']} initialValue="PLANNED">
                          <Select options={sampleRequirementOptions} />
                        </Form.Item>
                        <Form.Item label="予定数量" name={[field.name, 'plannedQuantity']} hidden>
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                        <div className="proof-sample-colors-block">
                          <div className="proof-sample-section-title">色候補・サンプル数量</div>
                          <Form.List name={[field.name, 'colorCandidates']}>
                            {(colorFields, { add: addColor, remove: removeColor }) => (
                              <div className="proof-color-candidate-list">
                                {colorFields.map((colorField) => (
                                  <div className="proof-color-candidate-row" key={colorField.key}>
                                    <Form.Item name={[colorField.name, 'colorCandidateId']} hidden><Input /></Form.Item>
                                    <Form.Item name={[colorField.name, 'sortOrder']} hidden><InputNumber /></Form.Item>
                                    <Form.Item label="色候補" name={[colorField.name, 'colorName']} rules={[{ required: true, message: '色候補を入力してください' }]}>
                                      <Input placeholder="例: 赤 / 青 / クリア" />
                                    </Form.Item>
                                    <Form.Item label="サンプル数量" name={[colorField.name, 'plannedQuantity']} rules={[{ required: true, message: '数量を入力してください' }]}>
                                      <InputNumber min={0} style={{ width: '100%' }} />
                                    </Form.Item>
                                    <Tooltip title="色候補を削除">
                                      <Button
                                        danger
                                        icon={<DeleteOutlined />}
                                        size="small"
                                        type="text"
                                        disabled={!canEditProofContent || colorFields.length <= 1}
                                        onClick={() => removeColor(colorField.name)}
                                      />
                                    </Tooltip>
                                  </div>
                                ))}
                                <Button
                                  className="proof-color-add-button"
                                  icon={<PlusOutlined />}
                                  disabled={!canEditProofContent}
                                  onClick={() => addColor({ colorName: '', plannedQuantity: 0, finalSelected: false, sortOrder: (colorFields.length + 1) * 10 })}
                                >
                                  色候補を追加
                                </Button>
                              </div>
                            )}
                          </Form.List>
                        </div>
                        <Form.Item
                          label="顧客要望 / サンプル不要時の変更点"
                          name={[field.name, 'customerRequirement']}
                          className="proof-sample-item-wide proof-sample-note-field"
                        >
                          <Input.TextArea
                            rows={4}
                            placeholder="顧客支給資料の説明、柄差異、希望確認点、サンプル提出不要時の変更箇所"
                          />
                        </Form.Item>
                      </div>
                    </div>
                  );
                })}
                <Space wrap>
                  <Button disabled={!canEditProofContent} onClick={() => add({ itemName: samplePatternName(fields.length), status: 'PLANNED', sortOrder: (fields.length + 1) * 10, colorCandidates: [{ colorName: '', plannedQuantity: 0, finalSelected: false, sortOrder: 10 }] })}>
                    柄を追加
                  </Button>
                </Space>
              </div>
            )}
          </Form.List>
        </Form>
      </Card>
    </div>
  );
}

function ProofRoundSwitcher({
  rounds,
  currentProofNo,
  currentRound,
  onSelect
}: {
  rounds: ProofRound[];
  currentProofNo?: string;
  currentRound?: ProofDetail['main'];
  onSelect: (proofNo: string) => void;
}) {
  if (!rounds.length) {
    return null;
  }
  const sourceRound = currentRound?.parentProofNo ? rounds.find((round) => round.proofNo === currentRound.parentProofNo) : undefined;
  return (
    <div className="proof-round-switcher">
      <div className="proof-round-tabs">
        {rounds.map((round) => {
          const active = round.proofNo === currentProofNo;
          return (
            <Button
              key={round.proofNo}
              type={active ? 'primary' : 'default'}
              onClick={() => !active && onSelect(round.proofNo)}
            >
              <span>{proofRoundLabel(round.roundNo)}</span>
              <span className="proof-round-status">{proofRoundStatusLabel(round.status)}</span>
            </Button>
          );
        })}
      </div>
      {currentRound?.parentProofNo ? (
        <div className="proof-round-note">
          {proofRoundLabel(currentRound.roundNo)}
          {' · 参照元 '}
          {sourceRound ? proofRoundLabel(sourceRound.roundNo) : currentRound.parentProofNo}
          {currentRound.reproofReasonTypes ? ` · 理由: ${currentRound.reproofReasonTypes}` : ''}
        </div>
      ) : null}
    </div>
  );
}

export function ProofRequestTemplateView({
  main,
  requestForm,
  form,
  readonly,
  files,
  onUploadFieldFile,
  onDeleteFieldFile
}: {
  main: ProofDetail['main'];
  requestForm?: ProofRequestForm;
  form: FormInstance;
  readonly: boolean;
  files: BusinessFile[];
  onUploadFieldFile: (file: File, field: ProofRequestFormField) => Promise<boolean>;
  onDeleteFieldFile: (file: BusinessFile) => Promise<void>;
}) {
  const requestFields = requestForm?.fields ?? [];
  return (
    <div className="proof-request-sheet">
      <div className="proof-request-sheet-head">
        <div>
          <span>校正依頼書</span>
          <h2>{requestForm?.templateName ?? '校正依頼書'}</h2>
          <p>{main.proofNo} / 第{main.roundNo}回校正</p>
        </div>
        <StatusTag status={main.status} />
      </div>

      <div className="proof-request-meta-grid">
        <ProofField label="案件番号" value={main.caseNo} />
        <ProofField label="顧客" value={main.customerName} />
        <ProofField label="商品名" value={main.productName} />
        <ProofField label="商品タイプ" value={main.productCategory ?? '—'} />
        <ProofField label="依頼書分類" value={requestForm?.productCategory ?? '汎用'} />
        <ProofField label="希望納期" value={main.plannedDeliveryDate} />
        <ProofField label="予定数量" value={main.plannedQuantity} />
        <ProofField label="制版担当" value={main.assigneeName} />
      </div>

      <div className="proof-request-section">
        <h3>校正条件</h3>
        {requestFields.length > 0 ? (
          <Form form={form} layout="vertical" disabled={readonly}>
            <div className="proof-request-form-grid">
              {requestFields.map((field) => (
                <DynamicProofField
                  key={field.fieldKey}
                  field={field}
                  files={files}
                  readonly={readonly}
                  onUploadFieldFile={onUploadFieldFile}
                  onDeleteFieldFile={onDeleteFieldFile}
                />
              ))}
            </div>
          </Form>
        ) : (
          <Empty description="この校正依頼書テンプレートには項目がありません" />
        )}
      </div>
    </div>
  );
}

function ProofRequestRevisionHistory({ revisions = [] }: { revisions?: ProofDetail['requestFormRevisions'] }) {
  return (
    <div className="proof-request-revisions">
      <h3>修正履歴</h3>
      {revisions.length ? (
        <div className="proof-request-revision-list">
          {revisions.map((revision) => (
            <div className="proof-request-revision-row" key={revision.revisionId}>
              {revision.editedAt ?? '-'} / {revision.editorName ?? revision.editorRole ?? 'システム'} / {revision.remark ?? '依頼書保存'}
            </div>
          ))}
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="まだ修正履歴がありません" />
      )}
    </div>
  );
}

function DynamicProofField({
  field,
  files,
  readonly,
  onUploadFieldFile,
  onDeleteFieldFile
}: {
  field: ProofRequestFormField;
  files: BusinessFile[];
  readonly: boolean;
  onUploadFieldFile: (file: File, field: ProofRequestFormField) => Promise<boolean>;
  onDeleteFieldFile: (file: BusinessFile) => Promise<void>;
}) {
  const { options } = useDropdownOptions(field.dropdownCategoryKey || 'common.status');
  const fieldFiles = files.filter((file) => file.fileType === `proof_field_${field.fieldKey}`);
  const label = proofRequestFieldLabel(field);
  const rules = field.required ? [{ required: true, message: `${label} を入力してください` }] : undefined;
  if (field.valueType === 'textarea') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules} className="proof-request-form-wide">
        <Input.TextArea rows={4} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'select') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <Select allowClear showSearch optionFilterProp="label" options={options} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'date') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <Input type="date" placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'number') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <InputNumber style={{ width: '100%' }} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'file') {
    return (
      <Form.Item label={label} required={field.required} className="proof-request-form-wide">
        <div className="proof-card-stack">
          <Form.Item name={field.fieldKey} noStyle rules={rules}>
            <Input readOnly placeholder={field.placeholderText || 'ファイル未選択'} />
          </Form.Item>
          <Form.Item name={`${field.fieldKey}__fileId`} hidden>
            <Input />
          </Form.Item>
          <Space wrap>
            <Upload showUploadList={false} beforeUpload={(file) => onUploadFieldFile(file, field)} disabled={readonly}>
              <Button icon={<UploadOutlined />} disabled={readonly}>アップロードファイル</Button>
            </Upload>
            {fieldFiles.map((file) => (
              <Space key={file.id} size={4}>
                <a href={file.fileUrl} target="_blank" rel="noreferrer">
                  <FileOutlined /> {file.fileName}
                </a>
                <Popconfirm
                  title="添付資料を削除しますか？"
                  okText="削除"
                  cancelText="キャンセル"
                  disabled={readonly}
                  onConfirm={() => void onDeleteFieldFile(file)}
                >
                  <Button danger icon={<DeleteOutlined />} size="small" type="text" disabled={readonly} aria-label={`${file.fileName}を削除`} />
                </Popconfirm>
              </Space>
            ))}
          </Space>
        </div>
      </Form.Item>
    );
  }
  return (
    <Form.Item label={label} name={field.fieldKey} rules={rules}>
      <Input placeholder={field.placeholderText} />
    </Form.Item>
  );
}

function proofRequestFieldLabel(field: ProofRequestFormField) {
  if (field.fieldKey === 'sampleDesign') {
    return '顧客原稿添付';
  }
  return field.fieldLabel;
}

function ProofField({ label, value, multiline = false }: { label: string; value?: string | number; multiline?: boolean }) {
  return (
    <div className={multiline ? 'proof-request-field proof-request-field-multiline' : 'proof-request-field'}>
      <span>{label}</span>
      <strong>{value === undefined || value === null || value === '' ? '—' : value}</strong>
    </div>
  );
}

function FilePreviewGallery({ files, emptyText }: { files: PreviewFile[]; emptyText: string }) {
  if (!files.length) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />;
  }
  return (
    <div className="proof-file-preview-grid">
      {files.map((file) => (
        <div className="proof-file-preview-card" key={file.id}>
          {file.fileUrl && isPreviewImage(file) ? (
            <Image src={file.fileUrl} alt={file.fileName} className="proof-file-preview-image" />
          ) : null}
          {file.fileUrl && isPreviewPdf(file) ? (
            <iframe className="proof-file-preview-pdf" title={file.fileName} src={file.fileUrl} />
          ) : null}
          {!isPreviewImage(file) && !isPreviewPdf(file) ? (
            <div className="proof-file-preview-generic">
              <FileOutlined />
            </div>
          ) : null}
          <div className="proof-file-preview-meta">
            {file.fileUrl ? (
              <a href={file.fileUrl} target="_blank" rel="noreferrer">{file.fileName}</a>
            ) : (
              <strong>{file.fileName}</strong>
            )}
            {file.remark ? <span>{file.remark}</span> : null}
            <span>{file.uploadedAt ?? file.fileType ?? '資料'}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
