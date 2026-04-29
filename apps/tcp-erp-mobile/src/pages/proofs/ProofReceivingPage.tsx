import { InboxOutlined } from '@ant-design/icons';
import type { ProofDetail } from '@tcp/api-client';
import { Alert, Button, Card, Checkbox, DatePicker, Form, Input, InputNumber, Radio, Select, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { DecisionPanel } from '../../components/DecisionPanel';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;
const sampleFeedbackOptions = [
  { label: 'OK', value: 'ok', description: '校了へ進む' },
  { label: '再校正', value: 'reproof', description: '新しい校正依頼を作成する' },
  { label: '仕様変更', value: 'change', description: '原価計算へ戻す' }
];

export function ProofReceivingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [feedback, setFeedback] = useState('ok');
  const [comment, setComment] = useState('');
  const [reasons, setReasons] = useState<string[]>([]);
  const [copyFiles, setCopyFiles] = useState(true);
  const [createdProofNo, setCreatedProofNo] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('校正依頼番号が指定されていません。');
    setProof(await platformClient.getProof(id));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正品受入情報の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  const receiving = proof?.receiving;

  async function registerResult() {
    if (!proof?.receiving.proofReceivingId) {
      message.error('校正品受入IDが取得できません。');
      return;
    }
    if (feedback === 'reproof') {
      if (!id || reasons.length === 0) {
        message.warning('再校正理由を選択してください');
        return;
      }
      const created = await platformClient.createReproof(id, { reasonTypes: reasons, comment, copyFiles });
      setCreatedProofNo(created.proofNo);
      setProof(created.proof);
      message.success('新しい校正依頼を作成しました');
      return;
    }
    const decision = feedback === 'ok' ? 'OK' : 'SPEC_CHANGE';
    const updated = await platformClient.registerSampleFeedback(proof.receiving.proofReceivingId, { decision, reasons: reasons.join(','), comment });
    setProof(updated);
    message.success('結果を登録しました');
  }

  return (
    <MobilePage title="校正品受入・仕分け" breadcrumb={['校正依頼', id ?? '—']} loading={loading} backTo={id ? `/proofs/${encodeURIComponent(id)}` : '/proofs'}>
      <Card className="qf-card" title="受入情報">
        <DataRows rows={[
          { label: '校正依頼', value: proof?.main.proofNo },
          { label: '商品', value: proof?.main.productName },
          { label: '受入状態', value: <StatusTag status={receiving?.status ?? '未受入'} /> },
          { label: '受入日', value: receiving?.receivedDate ?? '—' },
          { label: '受入数', value: receiving?.receivedQuantity ?? '—' },
          { label: '外観確認', value: receiving?.appearanceResult ?? '—' }
        ]} />
      </Card>

      <Card className="qf-card" title="校正品受入登记">
        <Form layout="vertical">
          <Form.Item label="校正品受入日"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="受入数量"><InputNumber min={0} style={{ width: '100%' }} defaultValue={receiving?.receivedQuantity} /></Form.Item>
          <Form.Item label="外観確認"><Radio.Group defaultValue={receiving?.appearanceResult ?? '問題なし'} options={[{ label: '問題なし', value: '問題なし' }, { label: '要確認', value: '要確認' }]} /></Form.Item>
          <Form.Item label="送り状番号"><Input defaultValue={receiving?.trackingNo} /></Form.Item>
          <Form.Item label="配送会社"><Select defaultValue={receiving?.deliveryCompany} options={[{ value: 'ヤマト運輸' }, { value: '佐川急便' }]} /></Form.Item>
          <Space wrap><DatePicker placeholder="出荷日" /><DatePicker placeholder="到着日" /></Space>
        </Form>
      </Card>

      <Table rowKey="sortingId" size="small" columns={[
        { title: '送付先', dataIndex: 'destinationName' },
        { title: '数量', dataIndex: 'quantity' },
        { title: '方法', dataIndex: 'deliveryMethod' },
        { title: '状態', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> }
      ]} dataSource={proof?.sorting ?? []} pagination={false} scroll={{ x: 620 }} />

      <DecisionPanel title="顧客フィードバック" value={feedback} options={sampleFeedbackOptions} onChange={setFeedback}>
        {feedback === 'reproof' ? (
          <Space orientation="vertical" className="full-width">
            <Checkbox.Group options={['色', '印刷', 'サイズ', '仕様', 'その他']} value={reasons} onChange={(values) => setReasons(values.map(String))} />
            <Input.TextArea rows={3} placeholder="再校正コメント" value={comment} onChange={(event) => setComment(event.target.value)} />
            <Checkbox checked={copyFiles} onChange={(event) => setCopyFiles(event.target.checked)}>前回ファイルをコピー</Checkbox>
          </Space>
        ) : (
          <Input.TextArea rows={3} placeholder="コメント" value={comment} onChange={(event) => setComment(event.target.value)} />
        )}
        <Space wrap style={{ marginTop: 12 }}>
          <PermissionButton permission="registerSampleFeedback" type="primary" onClick={() => void registerResult()}>結果を登録</PermissionButton>
          {createdProofNo ? <Button onClick={() => navigate(`/proofs/${encodeURIComponent(createdProofNo)}`)}>新しい校正依頼を開く</Button> : null}
        </Space>
      </DecisionPanel>

      <Card className="qf-card" title="資料アップロード">
        <Dragger beforeUpload={() => false}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p>校正品写真・受領資料をアップロード</p>
        </Dragger>
      </Card>

      {feedback === 'change' ? <Alert showIcon type="warning" title="仕様変更の場合は原価計算へ戻して再見積してください。" /> : null}
    </MobilePage>
  );
}
