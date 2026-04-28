import { FileOutlined, SendOutlined, ShareAltOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, ProofDetail } from '@tcp/api-client';
import { Alert, Button, Card, DatePicker, Descriptions, Form, Image, Input, Select, Space, Steps, Table, Tag, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { BusinessTimeline } from '../../components/BusinessTimeline';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton } from '../../auth/permissions';

export function ProofDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [caseFiles, setCaseFiles] = useState<BusinessFile[]>([]);

  useEffect(() => {
    async function load() {
      if (!id) {
        throw new Error('校正依頼番号が指定されていません。');
      }
      const loaded = await platformClient.getProof(id);
      setProof(loaded);
      const [proofFiles, originalFiles] = await Promise.all([
        platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
        platformClient.listBusinessFiles('case', String(loaded.main.caseId))
      ]);
      setFiles(proofFiles);
      setCaseFiles(originalFiles);
    }

    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const handoff = proof?.handoff;
  const history = [
    { actor: '営業', time: main?.requestDate ?? '', action: '样品条件を登録', color: 'green' },
    { actor: '制版', time: handoff?.sharedAt ?? '未共有', action: handoff?.factoryShareStatus ?? '工場共有待ち', color: handoff?.sharedAt ? 'blue' : 'gray' }
  ];
  const roundColumns = [
    { title: '回数', dataIndex: 'roundNo', render: (value: number) => `第${value}回` },
    { title: '校正依頼番号', dataIndex: 'proofNo' },
    { title: 'コピー元', dataIndex: 'parentProofNo', render: (value?: string) => value ?? '-' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
    { title: '再校正理由', dataIndex: 'reproofReasonTypes', render: (value?: string) => value || '-' }
  ];

  async function uploadProofFile(file: File, fileType: string) {
    if (!main) {
      return false;
    }
    const caseLevel = fileType === 'customer_original';
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: caseLevel ? 'case' : 'proof',
      bizId: caseLevel ? String(main.caseId) : String(main.proofRequestId),
      caseId: main.caseId,
      fileType
    });
    if (caseLevel) {
      setCaseFiles((current) => [uploaded, ...current]);
    } else {
      setFiles((current) => [uploaded, ...current]);
    }
    message.success(`${file.name} を保存しました`);
    return false;
  }

  return (
    <div className="page">
      <PageHeader
        title="校正依頼書"
        breadcrumb={['校正依頼', id ?? '—', '校正依頼書']}
        actions={<Button type="primary" disabled={!id} onClick={() => id && navigate(`/proofs/${id}/receiving`)}>受入へ</Button>}
      />
      <Card className="qf-card">
        <Descriptions column={6} size="small">
          <Descriptions.Item label="顧客">{main?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品">{main?.productName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="校正回数">第{main?.roundNo ?? '-'}回校正</Descriptions.Item>
          <Descriptions.Item label="希望納期">{main?.plannedDeliveryDate ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="担当">{proof?.handoff.assigneeName ?? '—'}</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={main?.status ?? '未着手'} /></Descriptions.Item>
          <Descriptions.Item label="コピー元校正依頼">{main?.parentProofNo ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="再校正理由">{main?.reproofReasonTypes ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>
      <ActionStatusPanel
        title="校正依頼ステータス"
        status={handoff?.factoryShareStatus === '工場共有済み' ? '工場共有済み' : main?.status ?? '未着手'}
        nextAction={handoff?.factoryShareStatus === '工場共有済み' ? '工場制作開始待ち' : '制版確認と工場共有'}
        owner={proof?.handoff.assigneeName ?? '—'}
        actions={
          <>
            <PermissionButton
              permission="sendProofPrepress"
              icon={<SendOutlined />}
              onClick={() => {
                if (!main) return;
                void platformClient.sendProofToPrepress(main.proofRequestId).then(setProof).then(() => message.success('制版へ送信しました'));
              }}
            >
              制版へ送信
            </PermissionButton>
            <PermissionButton
              permission="shareProofFactory"
              type="primary"
              icon={<ShareAltOutlined />}
              onClick={() => {
                if (!main) return;
                void platformClient.shareProofToFactory(main.proofRequestId).then(setProof).then(() => message.success('工場へ共有しました'));
              }}
            >
              工場へ共有
            </PermissionButton>
          </>
        }
        history={[
          { time: '現在', content: handoff?.prepressStatus ?? '確認待ち', done: true },
          { time: handoff?.sharedAt ?? '未共有', content: handoff?.factoryShareStatus ?? '未共有' }
        ]}
      />
      <div className="wide-middle">
        <Card className="qf-card" title="営業上传の原始資料">
          <Image width="100%" height={140} style={{ objectFit: 'cover', background: '#F2F4F7' }} src="https://placehold.co/480x180?text=Sample" />
          {caseFiles.filter((file) => file.fileType === 'customer_original').map((file) => <p key={file.id}><FileOutlined /> <a href={file.fileUrl} target="_blank" rel="noreferrer">{file.fileName}</a></p>)}
          <Space wrap>
            {[
              ['客户原始資料', 'customer_original'],
              ['PDF校正データ', 'proof_pdf'],
              ['制版设计資料', 'prepress_design'],
              ['生产用文件', 'production_file']
            ].map(([label, fileType]) => (
              <Upload key={fileType} showUploadList={false} beforeUpload={(file) => uploadProofFile(file, fileType)}>
                <Button icon={<UploadOutlined />}>{label}</Button>
              </Upload>
            ))}
          </Space>
        </Card>
        <Card className="qf-card" title="校正条件">
          <Form layout="vertical" initialValues={{ sample: 'sample_A_B_C.jpg', color: '4C', samples: main?.plannedQuantity, address: main?.shippingAddressNotes, notes: main?.colorSettingNotes }}>
            <div className="three-column">
              <Form.Item label="样本 JPG" name="sample"><Input /></Form.Item>
              <Form.Item label="色数" name="color"><Select options={[{ value: '4C' }, { value: '特色' }]} /></Form.Item>
              <Form.Item label="サンプル数" name="samples"><Input /></Form.Item>
              <Form.Item label="希望納期"><DatePicker style={{ width: '100%' }} /></Form.Item>
            </div>
            <Form.Item label="注意事項" name="notes"><Input.TextArea rows={3} /></Form.Item>
            <Form.Item label="配送先" name="address"><Input /></Form.Item>
            <Space><Tag>A案</Tag><Tag>B案</Tag><Tag>C案</Tag></Space>
          </Form>
        </Card>
        <Card className="qf-card" title="プロセス・引き渡し">
          <Steps
            orientation="vertical"
            current={handoff?.factoryShareStatus === '工場共有済み' ? 3 : handoff?.prepressStatus === '制版依頼済み' ? 2 : 1}
            items={[
              { title: '営業作成', content: '完了' },
              { title: '制版確認', content: handoff?.prepressStatus ?? '確認待ち' },
              { title: '文件補充', content: 'PDF校正データ / 制版文件 / 生产用文件' },
              { title: '工場共有', content: handoff?.factoryShareStatus ?? '未共有' },
              { title: '工場制作', content: handoff?.factoryShareStatus === '工場共有済み' ? '着手待ち' : '未着手' }
            ]}
          />
        </Card>
      </div>
      <div className="two-column">
        <Card className="qf-card" title="校正依頼書プレビュー">
          <p><strong>{main?.customerName}</strong></p>
          <p>入稿データリンク: /files/artwork_ai.zip</p>
          <p>PDF校正データ: /proofs/{id}.pdf</p>
          <p>制版ファイル: /plate/{id}.zip</p>
          {handoff?.factoryShareStatus === '工場共有済み' ? <Alert type="success" showIcon title={`工場共有済み: ${handoff.sharedAt ?? ''} / 担当 ${handoff.assigneeName ?? ''}`} /> : <Alert type="info" showIcon title="工場共有前: 制版確認と生产用文件の補充が必要です" />}
        </Card>
        <Card className="qf-card" title="制版・工場交接文件">
          <Table rowKey="id" size="small" columns={[
            { title: '資料', dataIndex: 'fileRole' },
            { title: 'ファイル', dataIndex: 'fileName' },
            { title: '担当', dataIndex: 'ownerName' },
            { title: '状態', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> }
          ]} dataSource={proof?.handoffFiles ?? []} pagination={false} />
          <Table rowKey="id" size="small" style={{ marginTop: 16 }} columns={[
                { title: '種別', dataIndex: 'fileType' },
                { title: 'ファイル', dataIndex: 'fileName', render: (value: string, record: BusinessFile) => <a href={record.fileUrl} target="_blank" rel="noreferrer">{value}</a> },
                { title: '保存', dataIndex: 'storageProvider' },
                { title: '備考', dataIndex: 'remark', render: (value?: string) => value?.includes('copied') ? <Tag color="blue">copied</Tag> : value ?? '-' },
                { title: 'アップロード日時', dataIndex: 'uploadedAt' }
          ]} dataSource={[...caseFiles.filter((file) => file.fileType === 'customer_original'), ...files]} pagination={false} />
        </Card>
      </div>
      <Card className="qf-card" title="校正履歴">
        <Table rowKey="proofRequestId" columns={roundColumns} dataSource={proof?.rounds ?? []} pagination={false} />
      </Card>
      <Card className="qf-card" title="引き渡し履歴"><BusinessTimeline items={history} /></Card>
    </div>
  );
}
