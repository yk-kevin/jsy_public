import { CheckCircleOutlined, ClockCircleOutlined, MailOutlined, SyncOutlined } from '@ant-design/icons';
import { Card, Steps, Tag, Timeline } from 'antd';

const mainFlow = [
  '見積概算',
  '顧客反馈登録',
  '校正依頼',
  '工場共有',
  '校正品受入',
  '下版',
  '生産',
  '入荷',
  '最終見積',
  '発注書受領',
  '売上取込'
];

const branchFlow = [
  {
    color: 'blue',
    icon: <MailOutlined />,
    content: (
      <>
        <strong>概算报价确认</strong>
        <p>営業が見積書（概算）をメール/FAXで送信し、客户反馈を系统に登记。</p>
        <Tag color="orange">数量/条件変更</Tag>
        <Tag color="green">确认做样品</Tag>
        <Tag>拒否/暂停</Tag>
      </>
    )
  },
  {
    color: 'green',
    icon: <SyncOutlined />,
    content: (
      <>
        <strong>校正・样品循环</strong>
        <p>営業发起校正依頼、制版补充文件、工場制作校正品、営業受入・仕分け。</p>
        <Tag color="purple">再校正</Tag>
        <Tag color="blue">样品OK</Tag>
      </>
    )
  },
  {
    color: 'blue',
    icon: <CheckCircleOutlined />,
    content: (
      <>
        <strong>下版・生产・入荷</strong>
        <p>校了后锁定最终仕様，输出仕様書/工場発注書/仕入発注書并发送工場。</p>
        <Tag color="cyan">自社工場</Tag>
        <Tag color="cyan">外包工場</Tag>
        <Tag color="cyan">海外工場</Tag>
      </>
    )
  },
  {
    color: 'gray',
    icon: <ClockCircleOutlined />,
    content: (
      <>
        <strong>最終見積・売上完成</strong>
        <p>入荷后作成最終見積，受领顧客発注書，执行売上データ取込和アラジン计上确认。</p>
        <Tag color="green">売上側完成</Tag>
        <Tag color="green">仕入側完成</Tag>
      </>
    )
  }
];

export function BusinessFlowOverview() {
  return (
    <Card className="qf-card flow-overview-card" title="0426 業務フロー">
      <Steps
        className="flow-overview-steps"
        current={4}
        size="small"
        items={mainFlow.map((title, index) => ({
          title,
          status: index < 4 ? 'finish' : index === 4 ? 'process' : 'wait'
        }))}
      />
      <Timeline className="flow-overview-timeline" items={branchFlow} />
    </Card>
  );
}
