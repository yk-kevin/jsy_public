import {
  CalculatorOutlined,
  FilePdfOutlined,
  FileProtectOutlined,
  InboxOutlined,
  ShopOutlined,
  UploadOutlined
} from '@ant-design/icons';
import { Button, Card, Form, Input, Space, message } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function WorkbenchPage() {
  const navigate = useNavigate();
  const [caseNo, setCaseNo] = useState('');

  const go = (path: (encoded: string) => string) => {
    const value = caseNo.trim();
    if (!value) {
      message.warning('案件番号を入力してください');
      return;
    }
    navigate(path(encodeURIComponent(value)));
  };

  const verify = async () => {
    const value = caseNo.trim();
    if (!value) {
      message.warning('案件番号を入力してください');
      return;
    }
    const found = await platformClient.getCaseByNo(value);
    message.success(`${found.caseNo} を確認しました`);
  };

  return (
    <MobilePage title="案件処理入口" breadcrumb={['QuoteFlow', '案件']}>
      <Card className="qf-card" title="案件番号で開く">
        <Form layout="vertical">
          <Form.Item label="案件番号">
            <Input.Search value={caseNo} onChange={(event) => setCaseNo(event.target.value)} onSearch={() => void verify()} enterButton="確認" placeholder="QF-..." />
          </Form.Item>
        </Form>
        <div className="mobile-workbench-actions">
          <Button icon={<CalculatorOutlined />} onClick={() => go((encoded) => `/estimates/${encoded}/calculation`)}>原価計算・概算見積</Button>
          <Button icon={<FilePdfOutlined />} onClick={() => go((encoded) => `/estimates/${encoded}/quote-preview`)}>概算見積書生成</Button>
          <Button icon={<FileProtectOutlined />} onClick={() => go((encoded) => `/final-estimates/${encoded}`)}>最終見積・受注</Button>
          <Button icon={<ShopOutlined />} onClick={() => go((encoded) => `/production/${encoded}/instruction`)}>下版・生産連絡</Button>
          <Button icon={<InboxOutlined />} onClick={() => go((encoded) => `/purchases/${encoded}/receiving`)}>仕入れ・入荷</Button>
          <Button icon={<UploadOutlined />} onClick={() => go((encoded) => `/sales/${encoded}/customer-order`)}>顧客発注書受領</Button>
          <Button icon={<UploadOutlined />} onClick={() => go((encoded) => `/sales/${encoded}/import`)}>売上データ取込</Button>
        </div>
      </Card>
      <Card className="qf-card" title="クイック入口">
        <Space wrap>
          <Button type="primary" onClick={() => navigate('/estimates/new')}>案件作成</Button>
          <Button onClick={() => navigate('/estimates')}>案件一覧</Button>
          <Button onClick={() => navigate('/proofs')}>校正依頼</Button>
        </Space>
      </Card>
    </MobilePage>
  );
}
