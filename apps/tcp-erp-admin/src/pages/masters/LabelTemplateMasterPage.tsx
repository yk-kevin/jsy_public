import type { PlatformLabelTemplate, PlatformLabelTemplateField } from '@tcp/api-client';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { AutoComplete, Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const labelPurposeOptions = [
  { value: 'COMMON', label: '共通' },
  { value: 'SAMPLE', label: 'サンプル分ラベル' },
  { value: 'MASS', label: '量産納品分ラベル' }
];

const statusOptions = [
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'ARCHIVED', label: 'ARCHIVED' }
];

const standardFieldOptions = [
  { value: 'title', label: 'title' },
  { value: 'productName', label: 'productName' },
  { value: 'janCode', label: 'janCode' },
  { value: 'cartonCount', label: 'cartonCount' },
  { value: 'managementNo', label: 'managementNo' },
  { value: 'deliveryDate', label: 'deliveryDate' }
];

const defaultFields: PlatformLabelTemplateField[] = [
  { fieldKey: 'title', fieldLabel: 'タイトル', sortOrder: 10, status: 'ACTIVE' },
  { fieldKey: 'productName', fieldLabel: '柄名 / 商品名', sortOrder: 20, status: 'ACTIVE' },
  { fieldKey: 'janCode', fieldLabel: '価格タグコード', sortOrder: 30, status: 'ACTIVE' },
  { fieldKey: 'cartonCount', fieldLabel: '箱入数', defaultValue: '個', sortOrder: 40, status: 'ACTIVE' }
];

export function LabelTemplateMasterPage() {
  const [templates, setTemplates] = useState<PlatformLabelTemplate[]>([]);
  const [editing, setEditing] = useState<PlatformLabelTemplate>();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  async function load() {
    setTemplates(await platformClient.listLabelTemplates());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : 'ラベルテンプレート取得に失敗しました'));
  }, []);

  function openCreate() {
    setEditing(undefined);
    form.resetFields();
    form.setFieldsValue({
      labelPurpose: 'COMMON',
      status: 'ACTIVE',
      sortOrder: 10,
      fields: defaultFields
    });
    setOpen(true);
  }

  function openEdit(template: PlatformLabelTemplate) {
    setEditing(template);
    form.setFieldsValue({
      ...template,
      fields: template.fields.length > 0 ? template.fields : defaultFields
    });
    setOpen(true);
  }

  function closeDrawer() {
    setOpen(false);
    setEditing(undefined);
    form.resetFields();
  }

  function normalizeFields(fields?: PlatformLabelTemplateField[]) {
    return (fields ?? []).map((field, index) => ({
      ...field,
      sortOrder: field.sortOrder ?? (index + 1) * 10,
      status: field.status || 'ACTIVE'
    }));
  }

  return (
    <div className="page">
      <PageHeader
        title="ラベルテンプレート"
        breadcrumb={['SL-Flow', 'マスタ管理', 'ラベルテンプレート']}
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新規作成</Button>}
      />
      <Table
        rowKey="labelTemplateId"
        className="qf-card"
        columns={[
          { title: 'テンプレートコード', dataIndex: 'templateCode', width: 180 },
          { title: 'テンプレート名', dataIndex: 'templateName', width: 220 },
          {
            title: '用途',
            dataIndex: 'labelPurpose',
            width: 160,
            render: (value: string) => labelPurposeOptions.find((option) => option.value === value)?.label ?? value
          },
          { title: '行数', dataIndex: 'fields', width: 100, render: (fields: PlatformLabelTemplateField[]) => fields.filter((field) => field.status !== 'ARCHIVED').length },
          { title: '表示順', dataIndex: 'sortOrder', width: 100 },
          { title: '状態', dataIndex: 'status', width: 110, render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
          {
            title: 'アクション',
            fixed: 'right' as const,
            width: 180,
            render: (_: unknown, record: PlatformLabelTemplate) => (
              <Space>
                <Button onClick={() => openEdit(record)}>編集</Button>
                <Popconfirm
                  title="ラベルテンプレートを停止しますか?"
                  okText="停止"
                  cancelText="キャンセル"
                  onConfirm={async () => {
                    try {
                      await platformClient.deleteLabelTemplate(record.labelTemplateId);
                      message.success('ラベルテンプレートを停止しました');
                      await load();
                    } catch (caught) {
                      message.error(caught instanceof Error ? caught.message : 'ラベルテンプレート停止に失敗しました');
                    }
                  }}
                >
                  <Button danger>停止</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
        dataSource={templates}
        scroll={{ x: 1100 }}
      />
      <Drawer title={editing ? 'ラベルテンプレート編集' : 'ラベルテンプレート作成'} open={open} onClose={closeDrawer} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const payload = {
                ...values,
                fields: normalizeFields(values.fields)
              };
              if (editing) {
                await platformClient.updateLabelTemplate(editing.labelTemplateId, payload);
              } else {
                await platformClient.createLabelTemplate(payload);
              }
              message.success('ラベルテンプレートを保存しました');
              closeDrawer();
              await load();
            } catch (caught) {
              message.error(caught instanceof Error ? caught.message : 'ラベルテンプレート保存に失敗しました');
            }
          }}
        >
          <div className="two-form-column">
            <Form.Item label="テンプレートコード" name="templateCode" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="テンプレート名" name="templateName" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="用途" name="labelPurpose" rules={[{ required: true }]}><Select options={labelPurposeOptions} /></Form.Item>
            <Form.Item label="表示順" name="sortOrder"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
            <Form.Item label="備考" name="remark"><Input /></Form.Item>
          </div>

          <Form.List name="fields" rules={[{ validator: async (_, value) => {
            if (!value || value.length === 0) {
              throw new Error('ラベル行を追加してください');
            }
          } }]}>
            {(fields, { add, remove }) => (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Space>
                  <Button icon={<PlusOutlined />} onClick={() => add({ sortOrder: (fields.length + 1) * 10, status: 'ACTIVE' })}>
                    行を追加
                  </Button>
                </Space>
                {fields.map((field) => (
                  <div className="two-form-column" key={field.key}>
                    <Form.Item label="fieldKey" name={[field.name, 'fieldKey']} rules={[{ required: true }]}>
                      <AutoComplete options={standardFieldOptions} />
                    </Form.Item>
                    <Form.Item label="fieldLabel" name={[field.name, 'fieldLabel']} rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                    <Form.Item label="defaultValue" name={[field.name, 'defaultValue']}>
                      <Input />
                    </Form.Item>
                    <Form.Item label="表示順" name={[field.name, 'sortOrder']}>
                      <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item label="状態" name={[field.name, 'status']}>
                      <Select options={statusOptions} />
                    </Form.Item>
                    <Form.Item label=" ">
                      <Button danger icon={<DeleteOutlined />} onClick={() => remove(field.name)}>削除</Button>
                    </Form.Item>
                  </div>
                ))}
              </Space>
            )}
          </Form.List>

          <div style={{ marginTop: 24 }}>
            <Button type="primary" htmlType="submit">保存</Button>
          </div>
        </Form>
      </Drawer>
    </div>
  );
}
