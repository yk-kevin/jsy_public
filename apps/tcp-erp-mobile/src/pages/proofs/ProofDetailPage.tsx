import { FileOutlined, SendOutlined, ShareAltOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, ProofDetail } from '@tcp/api-client';
import { Alert, Button, Card, Empty, Form, Input, Select, Space, Steps, Table, Tag, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function ProofDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [caseFiles, setCaseFiles] = useState<BusinessFile[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('校正依頼番号が指定されていません。');
    const loaded = await platformClient.getProof(id);
    setProof(loaded);
    const [proofFiles, originalFiles] = await Promise.all([
      platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
      platformClient.listBusinessFiles('case', String(loaded.main.caseId))
    ]);
    setFiles(proofFiles);
    setCaseFiles(originalFiles);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  const main = proof?.main;
  const handoff = proof?.handoff;

  async function uploadProofFile(file: File, fileType: string) {
    if (!main) return false;
    const caseLevel = fileType === 'customer_original';
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: caseLevel ? 'case' : 'proof',
      bizId: caseLevel ? String(main.caseId) : String(main.proofRequestId),
      caseId: main.caseId,
      fileType
    });
    if (caseLevel) setCaseFiles((current) => [uploaded, ...current]);
    else setFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  return (
    <MobilePage
      title="校正依頼書"
      breadcrumb={['校正依頼', id ?? '—']}
      loading={loading}
      backTo="/proofs"
      actions={<Button type="primary" disabled={!id} onClick={() => id && navigate(`/proofs/${encodeURIComponent(id)}/receiving`)}>受入へ</Button>}
    >
      <Card className="qf-card" title="基本情報">
        <DataRows rows={[
          { label: '顧客', value: main?.customerName },
          { label: '商品', value: main?.productName },
          { label: '校正回数', value: `第${main?.roundNo ?? '-'}回校正` },
          { label: '希望納期', value: main?.plannedDeliveryDate ?? '—' },
          { label: '担当', value: handoff?.assigneeName ?? '—' },
          { label: 'ステータス', value: <StatusTag status={main?.status ?? '未着手'} /> },
          { label: 'コピー元', value: main?.parentProofNo ?? '—' },
          { label: '再校正理由', value: main?.reproofReasonTypes ?? '—' }
        ]} />
      </Card>

      <ActionStatusPanel
        title="校正依頼ステータス"
        status={handoff?.factoryShareStatus === '工場共有済み' ? '工場共有済み' : main?.status ?? '未着手'}
        nextAction={handoff?.factoryShareStatus === '工場共有済み' ? '工場制作開始待ち' : '制版確認と工場共有'}
        owner={handoff?.assigneeName ?? '—'}
        actions={
          <>
            <PermissionButton permission="sendProofPrepress" icon={<SendOutlined />} onClick={() => main && platformClient.sendProofToPrepress(main.proofRequestId).then(setProof).then(() => message.success('制版へ送信しました'))}>制版へ送信</PermissionButton>
            <PermissionButton permission="shareProofFactory" type="primary" icon={<ShareAltOutlined />} onClick={() => main && platformClient.shareProofToFactory(main.proofRequestId).then(setProof).then(() => message.success('工場へ共有しました'))}>工場へ共有</PermissionButton>
          </>
        }
        history={[{ time: '現在', content: handoff?.prepressStatus ?? '確認待ち', done: true }, { time: handoff?.sharedAt ?? '未共有', content: handoff?.factoryShareStatus ?? '未共有' }]}
      />

      <Card className="qf-card" title="資料">
        {caseFiles.filter((file) => file.fileType === 'customer_original').length ? (
          caseFiles.filter((file) => file.fileType === 'customer_original').map((file) => <p key={file.id}><FileOutlined /> <a href={file.fileUrl} target="_blank" rel="noreferrer">{file.fileName}</a></p>)
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="営業がアップロードした顧客原稿資料はありません" />
        )}
        <Space wrap>
          {[
            ['顧客原稿資料', 'customer_original'],
            ['PDF校正データ', 'proof_pdf'],
            ['制版デザイン資料', 'prepress_design'],
            ['生産用ファイル', 'production_file']
          ].map(([label, fileType]) => (
            <Upload key={fileType} showUploadList={false} beforeUpload={(file) => uploadProofFile(file, fileType)}>
              <Button icon={<UploadOutlined />}>{label}</Button>
            </Upload>
          ))}
        </Space>
      </Card>

      <Card className="qf-card" title="校正条件">
        <Form layout="vertical" initialValues={{ color: main?.colorSettingNotes, samples: main?.plannedQuantity, address: main?.shippingAddressNotes, notes: main?.remark }}>
          <Form.Item label="色数" name="color"><Select options={[{ value: '4C' }, { value: '特色' }]} /></Form.Item>
          <Form.Item label="サンプル数" name="samples"><Input /></Form.Item>
          <Form.Item label="注意事項" name="notes"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item label="配送先" name="address"><Input /></Form.Item>
          <Space><Tag>A案</Tag><Tag>B案</Tag><Tag>C案</Tag></Space>
        </Form>
      </Card>

      <Card className="qf-card" title="プロセス・引き渡し">
        <Steps
          direction="vertical"
          current={handoff?.factoryShareStatus === '工場共有済み' ? 3 : handoff?.prepressStatus === '制版依頼済み' ? 2 : 1}
          items={[
            { title: '営業作成', description: '完了' },
            { title: '制版確認', description: handoff?.prepressStatus ?? '確認待ち' },
            { title: 'ファイル補充', description: 'PDF校正データ / 制版ファイル / 生産用ファイル' },
            { title: '工場共有', description: handoff?.factoryShareStatus ?? '未共有' },
            { title: '工場制作', description: handoff?.factoryShareStatus === '工場共有済み' ? '着手待ち' : '未着手' }
          ]}
        />
      </Card>

      {handoff?.factoryShareStatus === '工場共有済み' ? <Alert type="success" showIcon title={`工場共有済み: ${handoff.sharedAt ?? ''} / 担当 ${handoff.assigneeName ?? ''}`} /> : <Alert type="info" showIcon title="工場共有前: 制版確認と生産用ファイルの補充が必要です" />}

      <Table rowKey="id" size="small" columns={[
        { title: '種別', dataIndex: 'fileType' },
        { title: 'ファイル', dataIndex: 'fileName', render: (value: string, record: BusinessFile) => <a href={record.fileUrl} target="_blank" rel="noreferrer">{value}</a> },
        { title: '保存', dataIndex: 'storageProvider' },
        { title: 'アップロード日時', dataIndex: 'uploadedAt' }
      ]} dataSource={[...caseFiles.filter((file) => file.fileType === 'customer_original'), ...files]} pagination={false} scroll={{ x: 720 }} />
    </MobilePage>
  );
}
