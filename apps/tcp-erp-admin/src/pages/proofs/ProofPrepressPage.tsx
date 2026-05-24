import { DeleteOutlined, PlusOutlined, RollbackOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, PlatformFactory, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofSampleColorCandidate, ProofSampleItem } from '@tcp/api-client';
import { Alert, Button, Card, Empty, Form, Input, InputNumber, Modal, Select, Space, Tooltip, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { currentUser, hasRole } from '../../auth/permissions';
import { platformClient } from '../../services/platformClient';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';
import { ProofRequestTemplateView } from './ProofDetailPage';

const SAMPLE_NOT_REQUIRED = 'SAMPLE_NOT_REQUIRED';

function isClosedProofStatus(status?: string) {
  return ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(status ?? '');
}

function isPrepressEditableStatus(status?: string) {
  return status === 'PLATEMAKING_IN_PROGRESS' || status === '制版処理中';
}

function formValues(requestForm?: ProofRequestForm) {
  const values: Record<string, string | number | undefined> = {};
  for (const field of requestForm?.fields ?? []) {
    values[field.fieldKey] = field.valueText;
    values[`${field.fieldKey}__fileId`] = field.fileId;
  }
  return values;
}

function prepressDesignMaterialFiles(files: BusinessFile[]) {
  return files.filter((file) => file.fileType === 'prepress_design_material');
}

function salesOriginalFiles(files: BusinessFile[]) {
  return files.filter((file) => file.fileType === 'sales_original_material');
}

function proofRequestFieldLabel(field: ProofRequestFormField) {
  if (field.fieldKey === 'sampleDesign') {
    return '顧客原稿添付';
  }
  return field.fieldLabel;
}

const sampleRequirementOptions = [
  { value: 'PLANNED', label: 'サンプル提出あり' },
  { value: SAMPLE_NOT_REQUIRED, label: 'サンプル提出不要' }
];

function sampleRequirementStatus(status?: string) {
  return sampleRequirementOptions.some((option) => option.value === status) ? status : 'PLANNED';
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
    plannedQuantity: sampleColorTotal(item.colorCandidates) || item.plannedQuantity,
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

function sampleColorTotal(items?: Partial<ProofSampleColorCandidate>[]) {
  return (items ?? []).reduce((sum, color) => sum + Number(color.plannedQuantity ?? 0), 0);
}

function sampleItemQuantityTotal(item?: Partial<ProofSampleItem>) {
  const colorTotal = sampleColorTotal(item?.colorCandidates);
  return colorTotal || Number(item?.plannedQuantity ?? 0) || 0;
}

export function ProofPrepressPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [proofFiles, setProofFiles] = useState<BusinessFile[]>([]);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [factoryShareOpen, setFactoryShareOpen] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [bulkSampleQuantity, setBulkSampleQuantity] = useState<number | null>(null);
  const [shareForm] = Form.useForm();
  const [requestEditForm] = Form.useForm();
  const [sampleForm] = Form.useForm();
  const watchedSampleItems = Form.useWatch('items', sampleForm) as Partial<ProofSampleItem>[] | undefined;

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    const [loadedForm, loadedProofFiles, factoryRows] = await Promise.all([
      platformClient.getProofRequestForm(id).catch(() => undefined),
      platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
      platformClient.listFactories()
    ]);
    setProof(loaded);
    setRequestForm(loadedForm);
    requestEditForm.setFieldsValue(formValues(loadedForm));
    sampleForm.setFieldsValue({
      items: sampleItemsToFormRows(loaded.sampleItems)
    });
    setProofFiles(Array.isArray(loadedProofFiles) ? loadedProofFiles : []);
    setFactories(Array.isArray(factoryRows) ? factoryRows : []);
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '制版処理情報の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const handoff = proof?.handoff;
  const user = currentUser();
  const isAdmin = hasRole(user, ['ADMIN']);
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || isClosedProofStatus(main.status);
  const canMaintainProofContent = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER', 'PREPRESS']) && !readonly && isPrepressEditableStatus(main?.status);
  const canReturnToSales = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && main?.status === 'PLATEMAKING_IN_PROGRESS';
  const canConfirmPrepressMaterials =
    hasRole(user, ['ADMIN', 'PREPRESS', 'SALES_MANAGER']) &&
    !readonly &&
    isPrepressEditableStatus(main?.status) &&
    !handoff?.prepressMaterialChecked;
  const canShareFactory =
    hasRole(user, ['ADMIN', 'PREPRESS', 'SALES_MANAGER']) &&
    !readonly &&
    isPrepressEditableStatus(main?.status) &&
    handoff?.prepressMaterialChecked === true &&
    handoff?.factoryShareStatus !== '工場共有済み';
  const currentPatterns = proof?.sampleItems ?? [];
  const hasCurrentRoundPattern = currentPatterns.length > 0;
  const totalPlannedSampleQuantity = (watchedSampleItems ?? []).reduce((sum, item) => sum + sampleItemQuantityTotal(item), 0);
  const inHouseFactories = factories.filter((factory) => factory.status === 'ACTIVE' && factory.factoryType.includes('自社'));

  async function uploadFormFile(file: File, field: ProofRequestFormField) {
    if (!main || !canMaintainProofContent) {
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof',
      bizId: String(main.proofRequestId),
      caseId: main.caseId,
      fileType: `proof_field_${field.fieldKey}`,
      remark: `校正依頼書項目:${proofRequestFieldLabel(field)}`
    });
    setProofFiles((current) => [uploaded, ...current]);
    requestEditForm.setFieldsValue({ [field.fieldKey]: uploaded.fileName, [`${field.fieldKey}__fileId`]: uploaded.id });
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function uploadPrepressStageFile(file: File) {
    if (!main || !canMaintainProofContent) {
      message.warning('制版資料をアップロードできる状態ではありません');
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof',
      bizId: String(main.proofRequestId),
      caseId: main.caseId,
      fileType: 'prepress_design_material',
      remark: '制版デザイン材料'
    });
    setProofFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function deleteProofFile(file: BusinessFile) {
    if (!canMaintainProofContent) {
      return;
    }
    try {
      await platformClient.deleteBusinessFile(file.id);
      setProofFiles((current) => current.filter((item) => item.id !== file.id));
      if (file.fileType.startsWith('proof_field_')) {
        const fieldKey = file.fileType.replace(/^proof_field_/, '');
        requestEditForm.setFieldsValue({ [fieldKey]: undefined, [`${fieldKey}__fileId`]: undefined });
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
    requestEditForm.setFieldsValue(formValues(saved));
    if (showSuccess) {
      message.success('校正依頼書を保存しました');
    }
    return saved;
  }

  async function saveRequestForm() {
    setSavingForm(true);
    try {
      const values = requestEditForm.getFieldsValue(true);
      await persistRequestForm(values, true);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '校正依頼書の保存に失敗しました');
    } finally {
      setSavingForm(false);
    }
  }

  async function saveSampleItems() {
    if (!id || !canMaintainProofContent) return;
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
        plannedQuantity: nextColors.length ? sampleColorTotal(nextColors) : quantity,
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

  async function confirmPrepressMaterials() {
    if (!main || !canConfirmPrepressMaterials) return;
    try {
      const updated = await platformClient.confirmProofPrepressMaterials(main.proofRequestId);
      setProof(updated);
      message.success('制版資料確認を記録しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '資料確認の記録に失敗しました');
    }
  }

  function openFactoryShareModal() {
    if (!main || !canShareFactory) return;
    shareForm.setFieldsValue({
      sampleFactoryId: handoff?.sampleFactoryId,
      factorySelectionNote: handoff?.factorySelectionNote
    });
    setFactoryShareOpen(true);
  }

  async function shareToFactory() {
    if (!main || !canShareFactory) return;
    try {
      const values = await shareForm.validateFields();
      const updated = await platformClient.shareProofToFactory(main.proofRequestId, {
        sampleFactoryId: values.sampleFactoryId,
        productionFactoryId: values.sampleFactoryId,
        factoriesSame: true,
        factorySelectionNote: values.factorySelectionNote
      });
      setProof(updated);
      setFactoryShareOpen(false);
      message.success('工場へ共有しました');
      const proofNo = encodeURIComponent(updated.main?.proofNo ?? main.proofNo ?? id ?? '');
      navigate(`/proofs/${proofNo}/factory`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '工場共有に失敗しました');
    }
  }

  function returnToSalesPreparation() {
    if (!main || !canReturnToSales) return;
    Modal.confirm({
      title: '校正依頼を営業準備中へ戻す',
      content: '差し戻し後は営業が依頼書を再編集して、再度制版へ送信できます。',
      okText: '差し戻す',
      cancelText: 'キャンセル',
      onOk: async () => {
        const updated = await platformClient.returnProofToSales(main.proofRequestId);
        setProof(updated);
        message.success('校正依頼を営業準備中へ戻しました');
      }
    });
  }

  return (
    <div className="page">
      <PageHeader
        title="制版処理"
        breadcrumb={['校正管理', id ?? '—', '制版処理']}
        actions={
          <Space wrap>
            {isAdmin ? <AdminProofViewSwitcher proofNo={main?.proofNo ?? id} current="prepress" status={main?.status} factoryShareStatus={handoff?.factoryShareStatus} /> : null}
            {!isAdmin ? <Button disabled={!id} onClick={() => id && navigate(`/proofs/${id}`)}>営業校正依頼へ戻る</Button> : null}
            {canReturnToSales && !handoff?.prepressMaterialChecked ? (
              <Button icon={<RollbackOutlined />} onClick={() => returnToSalesPreparation()}>営業準備中へ戻す</Button>
            ) : null}
            {canConfirmPrepressMaterials ? (
              <Button type="primary" onClick={() => void confirmPrepressMaterials()}>資料確認済みにする</Button>
            ) : null}
            {!canConfirmPrepressMaterials && canShareFactory ? (
              <Button type="primary" onClick={() => openFactoryShareModal()}>工場へ共有</Button>
            ) : null}
          </Space>
        }
      />

      {!canMaintainProofContent ? (
        <Alert
          type="info"
          showIcon
          title="この制版処理ページは現在閲覧モードです。"
          description="制版処理中の最新輪次のみ、校正依頼書・資料・柄情報を編集できます。"
        />
      ) : null}

      <Card
        className="qf-card"
        title="校正依頼書"
        extra={
          <Button type="primary" icon={<SaveOutlined />} loading={savingForm} disabled={!canMaintainProofContent || !requestForm} onClick={() => void saveRequestForm()}>
            依頼書を保存
          </Button>
        }
      >
        {main ? (
          <ProofRequestTemplateView
            main={main}
            requestForm={requestForm}
            form={requestEditForm}
            readonly={!canMaintainProofContent}
            files={proofFiles}
            onUploadFieldFile={uploadFormFile}
            onDeleteFieldFile={deleteProofFile}
          />
        ) : (
          <Empty description="校正依頼書データがありません" />
        )}
      </Card>

      <Card className="qf-card" title="営業側ファイル">
        <FilePreviewGallery
          files={salesOriginalFiles(proofFiles)}
          emptyText="営業原始需求材料はまだ登録されていません"
          onDeleteFile={(file) => deleteProofFile(file as BusinessFile)}
          deleteDisabled={!canMaintainProofContent}
        />
      </Card>

      <Card
        className="qf-card"
        title="制版側ファイル"
        extra={
          <Upload showUploadList={false} beforeUpload={(file) => uploadPrepressStageFile(file)} disabled={!canMaintainProofContent}>
            <Button size="small" icon={<UploadOutlined />} disabled={!canMaintainProofContent}>アップロード</Button>
          </Upload>
        }
      >
        <div className="proof-request-meta-grid" style={{ marginBottom: 16 }}>
          <ReadOnlyField label="資料確認" value={handoff?.prepressMaterialChecked ? `確認済み / ${handoff.prepressMaterialCheckedByName ?? '-'}` : '未確認'} />
          <ReadOnlyField label="工場共有" value={handoff?.factoryShareStatus ?? '未共有'} />
          <ReadOnlyField label="工場選択理由" value={handoff?.factorySelectionNote} />
        </div>
        <FilePreviewGallery
          files={prepressDesignMaterialFiles(proofFiles)}
          emptyText="制版デザイン材料はまだ登録されていません"
          onDeleteFile={(file) => deleteProofFile(file as BusinessFile)}
          deleteDisabled={!canMaintainProofContent}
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
                disabled={!canMaintainProofContent}
                onChange={(value) => setBulkSampleQuantity(value)}
              />
              <Button disabled={!canMaintainProofContent || bulkSampleQuantity === null} onClick={() => applyBulkSampleQuantity()}>
                全色候補に反映
              </Button>
            </div>
            <Button type="primary" icon={<SaveOutlined />} disabled={!canMaintainProofContent} onClick={() => void saveSampleItems()}>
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
            description="再校正対象の柄を追加してから工場へ共有してください。"
          />
        ) : null}
        <Form form={sampleForm} layout="vertical" disabled={!canMaintainProofContent}>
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
                          disabled={!canMaintainProofContent}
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
                                        disabled={!canMaintainProofContent || colorFields.length <= 1}
                                        onClick={() => removeColor(colorField.name)}
                                      />
                                    </Tooltip>
                                  </div>
                                ))}
                                <Button
                                  className="proof-color-add-button"
                                  icon={<PlusOutlined />}
                                  disabled={!canMaintainProofContent}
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
                  <Button
                    disabled={!canMaintainProofContent}
                    onClick={() => add({ itemName: samplePatternName(fields.length), status: 'PLANNED', sortOrder: (fields.length + 1) * 10, colorCandidates: [{ colorName: '', plannedQuantity: 0, finalSelected: false, sortOrder: 10 }] })}
                  >
                    柄を追加
                  </Button>
                </Space>
              </div>
            )}
          </Form.List>
        </Form>
      </Card>

      <Modal
        open={factoryShareOpen}
        title="工場共有前の工場選択"
        okText="選択して工場へ共有"
        cancelText="キャンセル"
        onOk={() => void shareToFactory()}
        onCancel={() => setFactoryShareOpen(false)}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="校正サンプル制作は自社工場のみ選択できます。"
          description="制版側ファイルを確認したうえで、自社工場へ制作依頼を共有します。"
        />
        <Form form={shareForm} layout="vertical">
          <Form.Item label="自社工場" name="sampleFactoryId" rules={[{ required: true, message: '自社工場を選択してください' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={inHouseFactories.map((factory) => ({ value: factory.factoryId, label: `${factory.factoryName} / ${factory.factoryType}` }))}
            />
          </Form.Item>
          <Form.Item
            label="工場共有メモ"
            name="factorySelectionNote"
          >
            <Input.TextArea rows={3} placeholder="例: 納期都合 / 制作時の注意点" />
          </Form.Item>
        </Form>
      </Modal>

    </div>
  );
}

function ReadOnlyField({ label, value, multiline = false }: { label: string; value?: string | number; multiline?: boolean }) {
  return (
    <div className={multiline ? 'proof-request-field proof-request-field-multiline' : 'proof-request-field'}>
      <span>{label}</span>
      <strong>{value === undefined || value === null || value === '' ? '—' : value}</strong>
    </div>
  );
}
