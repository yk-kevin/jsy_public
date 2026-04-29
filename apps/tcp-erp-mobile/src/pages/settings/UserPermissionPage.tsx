import { PlusOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import type { PlatformRole, PlatformUser } from '@tcp/api-client';
import { Button, Card, Drawer, Form, Input, Select, Space, Table, Tag, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function UserPermissionPage() {
  const [roles, setRoles] = useState<PlatformRole[]>([]);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const [loadedRoles, loadedUsers] = await Promise.all([
      platformClient.listPlatformRoles(),
      platformClient.listPlatformUsers()
    ]);
    setRoles(loadedRoles);
    setUsers(loadedUsers);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : 'ユーザー情報の取得に失敗しました')).finally(() => setLoading(false));
  }, []);

  async function importUsers(file: File) {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
    const payload = rows
      .map((row) => ({
        userNo: row.userNo ?? row['ユーザー番号'],
        loginId: row.loginId ?? row['ログインID'],
        displayName: row.displayName ?? row['表示名'],
        roleCode: row.roleCode ?? row['権限'],
        email: row.email ?? row['メール'],
        department: row.department ?? row['部署'],
        status: row.status ?? 'ACTIVE'
      }))
      .filter((row) => row.loginId && row.displayName && row.roleCode);
    if (!payload.length) {
      message.warning('追加できるユーザー行がありません');
      return false;
    }
    const result = await platformClient.createPlatformUsersBatch(payload);
    await load();
    message.success(`${result.createdCount} 件のユーザーを追加しました`);
    return false;
  }

  return (
    <MobilePage
      title="ユーザー・権限設定"
      breadcrumb={['QuoteFlow', '設定']}
      loading={loading}
      actions={
        <>
          <Upload showUploadList={false} beforeUpload={(file) => importUsers(file)}>
            <Button icon={<UploadOutlined />}>Excel一括追加</Button>
          </Upload>
          <Button icon={<ReloadOutlined />} onClick={() => void load()}>更新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>新規</Button>
        </>
      }
    >
      <div className="mobile-card-grid">
        {users.map((item) => (
          <EntityCard
            key={item.userId}
            title={item.displayName}
            subtitle={`${item.loginId} / ${item.userNo}`}
            status={item.status}
            meta={<><span>{item.roleName}: {item.effectiveRoleCode}</span><span>{item.department ?? '部署未設定'}</span><span>{item.email ?? 'メール未設定'}</span></>}
          />
        ))}
      </div>
      <Card className="qf-card" title="ロール">
        <Table rowKey="roleCode" size="small" columns={[
          { title: 'コード', dataIndex: 'roleCode' },
          { title: '名称', dataIndex: 'roleName' },
          { title: '実効権限', dataIndex: 'effectiveRoleCode', render: (value: string) => <Tag color="blue">{value}</Tag> }
        ]} dataSource={roles} pagination={false} scroll={{ x: 620 }} />
      </Card>
      <Drawer title="ユーザー・権限設定" open={open} onClose={() => setOpen(false)} size="88vh" placement="bottom">
        <Form layout="vertical" onFinish={async (values) => {
          await platformClient.createPlatformUser({ ...values, status: values.status ?? 'ACTIVE' });
          setOpen(false);
          await load();
          message.success('ユーザーを作成しました');
        }}>
          <Form.Item label="ユーザー番号" name="userNo"><Input placeholder="未入力ならログインIDを使用" /></Form.Item>
          <Form.Item label="ログインID" name="loginId" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="表示名" name="displayName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="権限" name="roleCode" rules={[{ required: true }]}><Select options={roles.map((role) => ({ value: role.roleCode, label: `${role.roleName} (${role.roleCode})` }))} /></Form.Item>
          <Form.Item label="部署" name="department"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="初期パスワード" name="password"><Input.Password /></Form.Item>
          <Form.Item label="状態" name="status" initialValue="ACTIVE"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Drawer>
    </MobilePage>
  );
}
