import { InboxOutlined } from '@ant-design/icons';
import type { ProofDetail, ReproofResult } from '@tcp/api-client';
import { Alert, Button, Card, Checkbox, DatePicker, Form, Input, InputNumber, Radio, Select, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { BusinessTimeline } from '../../components/BusinessTimeline';
import { DecisionPanel } from '../../components/DecisionPanel';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton } from '../../auth/permissions';

const { Dragger } = Upload;
const sampleFeedbackOptions = [
  { label: 'OK', value: 'ok', description: '样品 OK，进入下版・生産連絡' },
  { label: '一部不満', value: 'partial', description: '记录不满原因，営業判断是否再校正' },
  { label: '再校正', value: 'reproof', description: '回到校正依頼書，制作下一回校正' }
];

export function ProofReceivingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [feedback, setFeedback] = useState('ok');
  const [reasons, setReasons] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [reproofResult, setReproofResult] = useState<ReproofResult>();

  useEffect(() => {
    if (!id) {
      message.error('校正依頼番号が指定されていません。');
      return;
    }
    void platformClient.getProof(id).then(setProof).catch((caught) => message.error(caught instanceof Error ? caught.message : '受入情報の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const receiving = proof?.receiving;
  const columns = [
    { title: '仕分け先', dataIndex: 'destinationName' },
    { title: '数量', dataIndex: 'quantity' },
    { title: '配送/保管', dataIndex: 'deliveryMethod' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> }
  ];

  function registerResult() {
    if (feedback === 'reproof') {
      if (!id) {
        message.error('校正依頼番号が指定されていません。');
        return;
      }
      void platformClient
        .createReproof(id, { reasonTypes: reasons, comment, copyFiles: true })
        .then((result) => {
          setReproofResult(result);
          setProof(result.proof);
          message.success(`再校正依頼 ${result.proofNo} を作成しました`);
        })
        .catch((caught) => message.error(caught instanceof Error ? caught.message : '再校正依頼の作成に失敗しました'));
      return;
    }
    if (!receiving) {
      return;
    }
    void platformClient
      .registerSampleFeedback(receiving.proofReceivingId, { decision: feedback, reasons: reasons.join(','), comment: '' })
      .then((updated) => {
        setProof(updated);
        message.success(feedback === 'ok' ? '样品OKとして登録しました' : feedback === 'reproof' ? '再校正として登録しました' : '一部不満として登録しました');
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '結果登録に失敗しました'));
  }

  return (
    <div className="page">
      <PageHeader title="校正品受入・仕分け" breadcrumb={['校正依頼', id ?? '—', '校正品受入・仕分け']} />
      <Card className="qf-card">
        <Space wrap>
          <span>校正依頼番号: <strong>{main?.proofNo ?? id}</strong></span>
          <span>顧客: {main?.customerName}</span>
          <span>商品: {main?.productName}</span>
          <span>校正回数: 第{main?.roundNo ?? '-'}回</span>
          <StatusTag status={receiving?.status ?? '校正品完成'} />
        </Space>
      </Card>
      <ActionStatusPanel
        title="受入・仕分けステータス"
        status={receiving?.status ?? '顧客フィードバック待ち'}
        nextAction={receiving?.status === 'OK' ? '下版・生産連絡へ進む' : receiving?.status === '再校正' ? '校正依頼書を再作成' : '顧客サンプル反馈を登録'}
        owner="—"
        actions={
          <>
            <Button onClick={() => message.success('受入情報を保存しました')}>受入保存</Button>
            <Button type="primary" disabled={!main?.caseNo} onClick={() => main?.caseNo && navigate(`/production/${encodeURIComponent(main.caseNo)}/instruction`)}>下版へ</Button>
          </>
        }
        history={[{ time: receiving?.receivedDate ?? '現在', content: receiving?.status ?? '顧客フィードバック待ち' }]}
      />
      <div className="two-column">
        <div className="page">
          <Card className="qf-card" title="受入情報">
            <Form layout="vertical">
              <div className="three-column">
                <Form.Item label="校正品受入日"><DatePicker style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="受入担当"><Input defaultValue={receiving?.receiverName} /></Form.Item>
                <Form.Item label="数量"><InputNumber min={1} defaultValue={receiving?.receivedQuantity} style={{ width: '100%' }} /></Form.Item>
              </div>
              <Form.Item label="外観確認結果"><Radio.Group options={['問題なし', '軽微な傷あり', '要確認']} defaultValue={receiving?.appearanceResult ?? '問題なし'} /></Form.Item>
              <Form.Item label="備考"><Input.TextArea rows={3} defaultValue={receiving?.remark} /></Form.Item>
            </Form>
          </Card>
          <Card className="qf-card" title="物流情報">
            <div className="three-column">
              <Input placeholder="送り状番号" defaultValue={receiving?.trackingNo} />
              <Select placeholder="配送会社" defaultValue={receiving?.deliveryCompany} options={[{ value: 'ヤマト運輸' }, { value: '佐川急便' }]} />
              <DatePicker placeholder="出荷日" />
              <DatePicker placeholder="到着日" />
            </div>
          </Card>
          <Table rowKey="sortingId" className="qf-card" title={() => '仕分け列表'} columns={columns} dataSource={proof?.sorting ?? []} pagination={false} />
        </div>
        <div className="page">
          <DecisionPanel title="顧客フィードバック" value={feedback} options={sampleFeedbackOptions} onChange={setFeedback}>
            {feedback !== 'ok' ? (
              <Space orientation="vertical">
                <span className="muted">再校正原因</span>
                <Checkbox.Group options={['色', '材質', '印刷', '工艺', 'サイズ', 'その他']} onChange={(values) => setReasons(values.map(String))} />
                <Input.TextArea rows={3} placeholder="再校正コメント" value={comment} onChange={(event) => setComment(event.target.value)} />
              </Space>
            ) : (
              <Alert type="success" showIcon title="样品 OK の場合は下版へ進めます" />
            )}
            <Space wrap style={{ marginTop: 16 }}>
              <PermissionButton permission="registerSampleFeedback" type="primary" onClick={registerResult}>結果を登録</PermissionButton>
              {reproofResult ? <Button onClick={() => navigate(`/proofs/${reproofResult.proofNo}`)}>新しい校正依頼を開く</Button> : null}
            </Space>
          </DecisionPanel>
          {reproofResult ? (
            <Card className="qf-card" title="新しい校正依頼">
              <Alert
                type="success"
                showIcon
                title={`${reproofResult.proofNo} / 第${reproofResult.roundNo}回校正`}
                description={`コピー元校正依頼: ${reproofResult.parentProofNo ?? id}`}
              />
            </Card>
          ) : null}
          <Card className="qf-card" title="受入写真">
            <Dragger beforeUpload={() => false}>
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p>写真・検品メモを添付</p>
            </Dragger>
          </Card>
          <Card className="qf-card" title="受入・配送履歴"><BusinessTimeline items={(proof?.feedback ?? []).map((item) => ({ actor: '営業', time: item.registeredAt ?? '', action: item.decision, color: 'blue' }))} /></Card>
        </div>
      </div>
    </div>
  );
}
