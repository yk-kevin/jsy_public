import { InboxOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import type { CreatePlatformUserInput, PlatformRole, PlatformUser } from '@tcp/api-client';
import { Button, Card, Drawer, Form, Input, Select, Space, Table, Tag, Transfer, Upload, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

type UserForm = CreatePlatformUserInput;

const roleNameToCode: Record<string, string> = {
  管理者: 'ADMIN',
  営業: 'SALES',
  営業責任者: 'SALES_MANAGER',
  制版担当: 'PREPRESS',
  工場担当: 'FACTORY'
};

const permissions = ['原価内訳を閲覧', '利益率を閲覧', '見積概算を修正', '見積書を提出', '売上取込を実行'].map((title, index) => ({ key: String(index), title }));

function pick(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value).trim();
    }
  }
  return undefined;
}

function normalizeRole(value?: string) {
  if (!value) {
    return 'ADMIN';
  }
  return roleNameToCode[value] ?? value;
}

function parseWorkbookRows(file: File): Promise<CreatePlatformUserInput[]> {
  return file.arrayBuffer().then((buffer) => {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    const parsed: CreatePlatformUserInput[] = [];
    rows.forEach((row, index) => {
      const loginId = pick(row, ['loginId', 'ログインID', 'ログインID', 'ユーザー名', 'ユーザーID', 'userNo']);
      const displayName = pick(row, ['displayName', 'ユーザー名', 'ユーザー名', '氏名', 'name']);
      if (!loginId || !displayName) {
        return;
      }
      parsed.push({
        userNo: pick(row, ['userNo', 'ユーザー番号', 'ユーザー番号']) ?? `U${String(index + 1).padStart(4, '0')}`,
        loginId,
        displayName,
        roleCode: normalizeRole(pick(row, ['roleCode', '役割', 'ロール', 'role'])),
        salesStaffCode: pick(row, ['salesStaffCode', '売上担当者コード', '営業担当者コード', '担当者コード']),
        salesGroup: pick(row, ['salesGroup', '営業グループ', '小组', '小組']),
        managerUserId: Number(pick(row, ['managerUserId', '主管ID']) ?? '') || undefined,
        email: pick(row, ['email', 'メール', 'メール']),
        department: pick(row, ['department', '部門', '部門']),
        status: pick(row, ['status', '状態', '状態']) ?? 'ACTIVE',
        password: pick(row, ['password', 'パスワード', 'パスワード']) ?? 'admin'
      });
    });
    return parsed;
  });
}

export function UserPermissionPage() {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [roles, setRoles] = useState<PlatformRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<UserForm>();
  const { options: salesGroupOptions } = useDropdownOptions('sales.group');
  const { options: statusOptions } = useDropdownOptions('common.status');

  async function load() {
    setLoading(true);
    try {
      const [loadedRoles, loadedUsers] = await Promise.all([
        platformClient.listPlatformRoles(),
        platformClient.listPlatformUsers()
      ]);
      setRoles(loadedRoles);
      setUsers(loadedUsers);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'ユーザー情報の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.roleCode, label: `${role.roleName} (${role.effectiveRoleCode})` })),
    [roles]
  );

  async function createUser(values: UserForm) {
    const created = await platformClient.createPlatformUser({
      ...values,
      managerUserId: values.managerUserId ? Number(values.managerUserId) : undefined,
      status: values.status ?? 'ACTIVE',
      password: values.password ?? 'admin'
    });
    message.success(`${created.displayName} を追加しました`);
    setOpen(false);
    form.resetFields();
    await load();
  }

  async function importUsers(file: File) {
    try {
      const parsed = await parseWorkbookRows(file);
      if (parsed.length === 0) {
        message.warning('取込可能なユーザー行がありません');
        return;
      }
      const result = await platformClient.createPlatformUsersBatch(parsed);
      message.success(`${result.createdCount} 件のユーザーを追加しました`);
      await load();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'Excel取込に失敗しました');
    }
  }

  const columns = [
    { title: 'ユーザー番号', dataIndex: 'userNo' },
    { title: 'ログインID', dataIndex: 'loginId' },
    { title: 'ユーザー名', dataIndex: 'displayName' },
    { title: '部門', dataIndex: 'department' },
    { title: '役割', dataIndex: 'roleName' },
    { title: '売上担当者コード', dataIndex: 'salesStaffCode', render: (value?: string) => value ?? '-' },
    { title: '営業グループ', dataIndex: 'salesGroup', render: (value?: string) => value ?? '-' },
    { title: '主管ID', dataIndex: 'managerUserId', render: (value?: number) => value ?? '-' },
    { title: '実効権限', dataIndex: 'effectiveRoleCode', render: (value: string) => <Tag color="blue">{value}</Tag> },
    { title: 'メール', dataIndex: 'email' },
    { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
    { title: 'アクション', render: () => <Button onClick={() => setOpen(true)}>権限設定</Button> }
  ];

  return (
    <div className="page">
      <PageHeader
        title="ユーザー・権限管理"
        breadcrumb={['QuoteFlow', 'システム設定', 'ユーザー・権限管理']}
        actions={
          <>
            <Upload
              accept=".xlsx,.xls,.csv"
              showUploadList={false}
              beforeUpload={(file) => {
                void importUsers(file);
                return false;
              }}
            >
              <Button icon={<UploadOutlined />}>Excel一括追加</Button>
            </Upload>
            <Button icon={<ReloadOutlined />} onClick={() => void load()}>再読込</Button>
            <Button type="primary" onClick={() => setOpen(true)}>ユーザー追加</Button>
          </>
        }
      />
      <Card className="qf-card" title="第一段階役割定義">
        <Space wrap>
          {roles.map((role) => (
            <Tag key={role.roleCode} color={role.effectiveRoleCode === 'ADMIN' ? 'blue' : 'default'}>
              {role.roleName}: {role.effectiveRoleCode}
            </Tag>
          ))}
        </Space>
      </Card>
      <Table rowKey="userId" loading={loading} className="qf-card" columns={columns} dataSource={users} />
      <Drawer title="ユーザー・権限管理" open={open} onClose={() => setOpen(false)} size="large">
        <Form<UserForm>
          form={form}
          layout="vertical"
          initialValues={{ roleCode: 'ADMIN', status: 'ACTIVE', password: 'admin' }}
          onFinish={(values) => void createUser(values)}
        >
          <div className="two-form-column">
            <Form.Item label="ユーザー番号" name="userNo"><Input placeholder="未入力ならログインIDを使用" /></Form.Item>
            <Form.Item label="ログインID" name="loginId" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="ユーザー名" name="displayName" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="部門" name="department"><Input /></Form.Item>
            <Form.Item label="役割" name="roleCode" rules={[{ required: true }]}><Select options={roleOptions} /></Form.Item>
            <Form.Item label="売上担当者コード" name="salesStaffCode"><Input placeholder="例: T001 / S001" /></Form.Item>
            <Form.Item label="営業グループ" name="salesGroup"><Select allowClear options={salesGroupOptions} /></Form.Item>
            <Form.Item label="直属上長ユーザーID" name="managerUserId"><Input /></Form.Item>
            <Form.Item label="メール" name="email"><Input /></Form.Item>
            <Form.Item label="初期パスワード" name="password"><Input.Password /></Form.Item>
            <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
          </div>
          <Form.Item label="権限チェック">
            <Tag color="blue">一期役割: 管理者 / 営業 / 営業責任者 / 制版 / 工場</Tag>
          </Form.Item>
          <Form.Item label="権限設定">
            <Transfer dataSource={permissions} targetKeys={['0', '1', '2', '3', '4']} render={(item) => item.title} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">保存</Button>
            <Button onClick={() => setOpen(false)}>キャンセル</Button>
          </Space>
        </Form>
        <Card className="qf-card import-help" title="Excel列名" size="small">
          <p><InboxOutlined /> loginId / displayName / roleCode / salesStaffCode / salesGroup / managerUserId / email / department / password</p>
          <p className="muted">日本語列名も対応: ログインID、ユーザー名、ロール、売上担当者コード、営業グループ、部門、パスワード</p>
        </Card>
      </Drawer>
    </div>
  );
}
