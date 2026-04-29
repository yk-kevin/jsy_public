import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { platformClient, saveSession } from '../../services/platformClient';

export function LoginPage() {
  const navigate = useNavigate();

  return (
    <div className="login-page">
      <Card className="qf-card login-card">
        <div className="mobile-brand login-brand">
          <div className="mobile-brand-mark">QF</div>
          <div className="mobile-brand-text">
            <strong>QuoteFlow Mobile</strong>
            <span>TCP ERP</span>
          </div>
        </div>
        <Typography.Title level={2}>ログイン</Typography.Title>
        <Form
          layout="vertical"
          onFinish={async (values: { loginId: string; password: string }) => {
            try {
              const session = await platformClient.login(values);
              saveSession(session);
              message.success('ログインしました');
              navigate('/dashboard', { replace: true });
            } catch (caught) {
              message.error(caught instanceof Error ? caught.message : 'ログインに失敗しました');
            }
          }}
        >
          <Form.Item label="ログインID" name="loginId" rules={[{ required: true, message: 'ログインIDを入力してください' }]}>
            <Input prefix={<UserOutlined />} autoComplete="username" />
          </Form.Item>
          <Form.Item label="パスワード" name="password" rules={[{ required: true, message: 'パスワードを入力してください' }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            ログイン
          </Button>
        </Form>
      </Card>
    </div>
  );
}
