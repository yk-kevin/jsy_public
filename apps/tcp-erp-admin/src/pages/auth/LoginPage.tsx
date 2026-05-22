import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, Typography, message } from 'antd';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { platformClient, saveSession } from '../../services/platformClient';

type LoginForm = {
  loginId: string;
  password: string;
};

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return '/dashboard';
  }
  return value;
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(values: LoginForm) {
    setLoading(true);
    setError('');
    try {
      const session = await platformClient.login(values);
      saveSession(session);
      message.success('ログインしました');
      navigate(safeNextPath(searchParams.get('next')), { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ログインに失敗しました');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <Card className="qf-card login-card">
        <div className="login-brand">
          <img src="/brand/tcp-customer-logo.png" alt="TOTAL CREATIVE PLANNING" className="login-product-logo" />
        </div>
        <Typography.Title level={2}>販売管理システム</Typography.Title>
        <Typography.Text type="secondary">SalesOne</Typography.Text>
        {error ? <Alert type="error" showIcon title={error} /> : null}
        <Form<LoginForm>
          layout="vertical"
          initialValues={{ loginId: 'admin', password: 'admin' }}
          onFinish={(values) => void submit(values)}
        >
          <Form.Item label="ログインID" name="loginId" rules={[{ required: true }]}>
            <Input prefix={<UserOutlined />} />
          </Form.Item>
          <Form.Item label="パスワード" name="password" rules={[{ required: true }]}>
            <Input.Password prefix={<LockOutlined />} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            ログイン
          </Button>
        </Form>
      </Card>
    </div>
  );
}
