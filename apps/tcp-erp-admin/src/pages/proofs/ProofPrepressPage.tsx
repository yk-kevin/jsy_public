import { RollbackOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, PlatformFactory, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofSampleItem } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Empty, Form, Input, Modal, Select, Space, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { currentUser, hasRole } from '../../auth/permissions';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';

const SAMPLE_NOT_REQUIRED = 'SAMPLE_NOT_REQUIRED';
const CARRIED_OVER_LOCKED = 'CARRIED_OVER_LOCKED';

function isClosedProofStatus(status?: string) {
  return ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(status ?? '');
}

function isPrepressEditableStatus(status?: string) {
  return status === 'PLATEMAKING_IN_PROGRESS' || status === '制版処理中';
}

function isCarriedOverLocked(item?: ProofSampleItem) {
  return item?.status === CARRIED_OVER_LOCKED;
}

function customerSampleFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => ['customer_sample', 'customer_original', 'sample_jpg'].includes(file.fileType));
}

function prepressDesignFiles(item?: ProofSampleItem) {
  return (item?.files ?? [])
    .filter((file) => file.fileType === 'prepress_design')
    .sort((left, right) => (right.uploadedAt ?? '').localeCompare(left.uploadedAt ?? '') || right.id - left.id);
}

function latestPrepressDesignFileId(item?: ProofSampleItem) {
  return prepressDesignFiles(item)[0]?.id;
}

function proofFieldValue(field: ProofRequestFormField) {
  return field.fileName || field.valueText || '—';
}

function proofFieldFiles(field: ProofRequestFormField, files: BusinessFile[]) {
  return files.filter((file) => file.fileType === `proof_field_${field.fieldKey}`);
}

function proofRequestFieldLabel(field: ProofRequestFormField) {
  if (field.fieldKey === 'sampleDesign') {
    return '顧客原稿添付';
  }
  return field.fieldLabel;
}

export function ProofPrepressPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [proofFiles, setProofFiles] = useState<BusinessFile[]>([]);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [factoryShareOpen, setFactoryShareOpen] = useState(false);
  const [shareForm] = Form.useForm();
  const { options: factoryTypeOptions } = useDropdownOptions('factory.type');
  const factoriesSame = Form.useWatch('factoriesSame', shareForm);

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
  const canEditPrepress = hasRole(user, ['ADMIN', 'PREPRESS']) && !readonly && isPrepressEditableStatus(main?.status);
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
  const lockedPatterns = (proof?.sampleItems ?? []).filter((item) => item.status === CARRIED_OVER_LOCKED);
  const currentPatterns = (proof?.sampleItems ?? []).filter((item) => item.status !== CARRIED_OVER_LOCKED);

  async function uploadPrepressFile(file: File, item: ProofSampleItem, remark?: string) {
    if (!main || !canEditPrepress || isCarriedOverLocked(item)) {
      message.warning('制版資料をアップロードできる状態ではありません');
      return false;
    }
    await platformClient.uploadBusinessFile(file, {
      bizType: 'proof-sample-item',
      bizId: String(item.sampleItemId),
      caseId: main.caseId,
      fileType: 'prepress_design',
      remark: remark?.trim() || `制版デザイン資料:${item.itemName}`
    });
    await loadProof();
    message.success(`${file.name} を保存しました`);
    return false;
  }

  function promptPrepressUpload(file: File, item: ProofSampleItem) {
    let remark = '';
    Modal.confirm({
      title: '制版資料アップロード備考',
      content: (
        <Input.TextArea
          rows={3}
          placeholder="例: 第二版 色味調整済みPDF / 工場制作資料"
          onChange={(event) => {
            remark = event.target.value;
          }}
        />
      ),
      okText: 'アップロード',
      cancelText: 'キャンセル',
      onOk: () => uploadPrepressFile(file, item, remark)
    });
    return false;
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
      sampleFactoryType: handoff?.sampleFactoryType,
      sampleFactoryId: handoff?.sampleFactoryId,
      factoriesSame: handoff?.factoriesSame === false ? 'false' : 'true',
      productionFactoryType: handoff?.productionFactoryType,
      productionFactoryId: handoff?.productionFactoryId,
      factorySelectionNote: handoff?.factorySelectionNote
    });
    setFactoryShareOpen(true);
  }

  async function shareToFactory() {
    if (!main || !canShareFactory) return;
    try {
      const values = await shareForm.validateFields();
      const updated = await platformClient.shareProofToFactory(main.proofRequestId, {
        ...values,
        factoriesSame: values.factoriesSame !== 'false'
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

      <Card className="qf-card">
        <Descriptions column={4} size="small">
          <Descriptions.Item label="校正依頼番号">{main?.proofNo ?? id ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="案件番号">{main?.caseNo ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="顧客">{main?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品">{main?.productName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="校正回数">第{main?.roundNo ?? '-'}回校正</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={main?.status ?? '未着手'} /></Descriptions.Item>
          <Descriptions.Item label="資料確認">{handoff?.prepressMaterialChecked ? `確認済み / ${handoff.prepressMaterialCheckedByName ?? '-'}` : '未確認'}</Descriptions.Item>
          <Descriptions.Item label="工場共有"><StatusTag status={handoff?.factoryShareStatus ?? '未共有'} /></Descriptions.Item>
          <Descriptions.Item label="サンプル工場">{handoff?.sampleFactoryName ?? handoff?.sampleFactoryType ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="量産工場">{handoff?.productionFactoryName ?? handoff?.productionFactoryType ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="工場選択理由">{handoff?.factorySelectionNote ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      {!canEditPrepress ? (
        <Alert
          type="info"
          showIcon
          title="この制版処理ページは現在閲覧モードです。"
          description="制版処理中の最新輪次のみ、制版資料アップロード・資料確認・工場共有ができます。"
        />
      ) : null}

      <Card className="qf-card" title="営業依頼内容（顧客原稿 / 依頼内容）">
        <ProofRequestReadOnlySheet proof={proof} requestForm={requestForm} files={proofFiles} />
      </Card>

      {lockedPatterns.length ? (
        <Card className="qf-card" title="前回までの校正パタン（ロック済み）">
          <div className="proof-card-stack">
            {lockedPatterns.map((item) => (
              <PrepressPatternCard key={item.sampleItemId} item={item} readonly />
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="qf-card" title="今回の校正パタン / 制版デザイン・工場制作資料">
        <div className="proof-card-stack">
          {currentPatterns.map((item) => (
            <PrepressPatternCard
              key={item.sampleItemId}
              item={item}
              readonly={!canEditPrepress}
              onUpload={(file) => promptPrepressUpload(file, item)}
            />
          ))}
          {currentPatterns.length ? null : <Empty description="今回追加された校正パタンがありません" />}
        </div>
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
          title="再校正では前回の工場選択を初期値として引き継ぎます。"
          description="本輪次で工場を変える場合は、別工場理由 / リスク確認に理由を残してください。"
        />
        <Form form={shareForm} layout="vertical" initialValues={{ factoriesSame: 'true' }}>
          <Form.Item label="サンプル工場種別" name="sampleFactoryType" rules={[{ required: true, message: 'サンプル工場種別を選択してください' }]}>
            <Select options={factoryTypeOptions} />
          </Form.Item>
          <Form.Item label="サンプル工場" name="sampleFactoryId" rules={[{ required: true, message: 'サンプル工場を選択してください' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={factories.map((factory) => ({ value: factory.factoryId, label: `${factory.factoryName} / ${factory.factoryType}` }))}
            />
          </Form.Item>
          <Form.Item label="サンプル制作と量産は同一工場か" name="factoriesSame">
            <Select options={[{ value: 'true', label: '同一工場' }, { value: 'false', label: '別工場' }]} />
          </Form.Item>
          {factoriesSame === 'false' ? (
            <>
              <Form.Item label="量産工場種別" name="productionFactoryType" rules={[{ required: true, message: '量産工場種別を選択してください' }]}>
                <Select options={factoryTypeOptions} />
              </Form.Item>
              <Form.Item label="量産工場" name="productionFactoryId" rules={[{ required: true, message: '量産工場を選択してください' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={factories.map((factory) => ({ value: factory.factoryId, label: `${factory.factoryName} / ${factory.factoryType}` }))}
                />
              </Form.Item>
            </>
          ) : null}
          <Form.Item
            label="工場選択理由 / 変更理由"
            name="factorySelectionNote"
            rules={factoriesSame === 'false' ? [{ required: true, message: '別工場理由を入力してください' }] : undefined}
          >
            <Input.TextArea rows={3} placeholder="例: 前回同様 / 量産は別工場に切替 / 納期都合" />
          </Form.Item>
        </Form>
      </Modal>

    </div>
  );
}

function ProofRequestReadOnlySheet({
  proof,
  requestForm,
  files
}: {
  proof?: ProofDetail;
  requestForm?: ProofRequestForm;
  files: BusinessFile[];
}) {
  const main = proof?.main;
  if (!main || !requestForm) {
    return <Empty description="校正依頼書データがありません" />;
  }
  return (
    <div className="proof-request-sheet">
      <div className="proof-request-sheet-head">
        <div>
          <span>校正依頼書</span>
          <h2>{requestForm.templateName ?? '校正依頼書'}</h2>
          <p>{main.proofNo} / 第{main.roundNo}回校正</p>
        </div>
        <StatusTag status={main.status} />
      </div>
      <div className="proof-request-meta-grid">
        <ReadOnlyField label="案件番号" value={main.caseNo} />
        <ReadOnlyField label="顧客" value={main.customerName} />
        <ReadOnlyField label="商品名" value={main.productName} />
        <ReadOnlyField label="商品タイプ" value={main.productCategory ?? '—'} />
        <ReadOnlyField label="依頼書分類" value={requestForm.productCategory ?? '汎用'} />
        <ReadOnlyField label="希望納期" value={main.plannedDeliveryDate} />
        <ReadOnlyField label="制版担当" value={main.assigneeName ?? proof?.handoff.assigneeName} />
      </div>
      <div className="proof-request-section">
        <h3>校正条件</h3>
        {requestForm.fields.length ? (
          <div className="proof-request-form-grid">
            {requestForm.fields.map((field) => {
              const filesForField = proofFieldFiles(field, files);
              return (
                <div className={field.valueType === 'textarea' || field.valueType === 'file' ? 'proof-request-field proof-request-field-multiline proof-request-form-wide' : 'proof-request-field'} key={field.fieldKey}>
                  <span>{proofRequestFieldLabel(field)}</span>
                  <strong>{proofFieldValue(field)}</strong>
                  {filesForField.length ? <FilePreviewGallery files={filesForField} emptyText="添付資料がありません" /> : null}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty description="この校正依頼書には項目がありません" />
        )}
      </div>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="proof-request-field">
      <span>{label}</span>
      <strong>{value === undefined || value === null || value === '' ? '—' : value}</strong>
    </div>
  );
}

function PrepressPatternCard({
  item,
  readonly,
  onUpload
}: {
  item: ProofSampleItem;
  readonly: boolean;
  onUpload?: (file: File) => boolean;
}) {
  const prepressFiles = prepressDesignFiles(item);
  const statusLabel =
    item.status === CARRIED_OVER_LOCKED
      ? '前回パタン（ロック済み）'
      : item.status === SAMPLE_NOT_REQUIRED
        ? 'サンプル提出不要'
        : `サンプル提出あり / 予定数量: ${item.plannedQuantity ?? '-'}`;
  return (
    <div className="proof-sample-demand-card">
      <div className="proof-sample-demand-fields">
        <strong>{item.itemName}</strong>
        <span>{statusLabel}</span>
        {item.revisionSourceSampleItemId ? <span>改版元: {item.revisionSourceItemName ?? `#${item.revisionSourceSampleItemId}`}</span> : null}
        {item.customerRequirement ? <p>{item.customerRequirement}</p> : <p className="muted">顧客原稿要望 / 変更点は未記入です。</p>}
      </div>
      <div className="proof-sample-demand-assets">
        <strong>顧客原稿 / 依頼内容</strong>
        <FilePreviewGallery files={customerSampleFiles(item)} emptyText="未アップロード顧客原稿資料" />
        <div className="proof-sample-demand-assets-head proof-sample-prepress-assets-head">
          <strong>制版デザイン / 工場制作資料</strong>
          <Upload showUploadList={false} beforeUpload={onUpload} disabled={readonly || !onUpload || item.status === CARRIED_OVER_LOCKED}>
            <Button size="small" icon={<UploadOutlined />} disabled={readonly || !onUpload || item.status === CARRIED_OVER_LOCKED}>
              アップロード
            </Button>
          </Upload>
        </div>
        <FilePreviewGallery files={prepressFiles} latestFileId={latestPrepressDesignFileId(item)} emptyText="未アップロード制版デザイン資料" />
      </div>
    </div>
  );
}
