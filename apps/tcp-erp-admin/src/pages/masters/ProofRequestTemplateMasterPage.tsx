import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { PlatformProductType, ProofRequestTemplateField, ProofRequestTemplateSummary } from '@tcp/api-client';
import { Alert, Button, Card, Empty, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

const defaultFields: ProofRequestTemplateField[] = [
  { fieldKey: 'plannedDeliveryDate', fieldLabel: '予定納期', valueType: 'date', required: false, sortOrder: 10 },
  { fieldKey: 'plannedQuantity', fieldLabel: '予定数量', valueType: 'input', required: false, placeholderText: '例: 12,690pcs程度', sortOrder: 20 },
  { fieldKey: 'proofArrivalDesiredAt', fieldLabel: '校正：本社到着希望日', valueType: 'input', required: false, placeholderText: '例: 3月4日(水) AM', sortOrder: 30 },
  { fieldKey: 'requiredQuantity', fieldLabel: '必要個数', valueType: 'input', required: false, placeholderText: '例: 18種×2パターン×各5部 / 計180個', sortOrder: 40 },
  { fieldKey: 'accessoriesNotes', fieldLabel: '校正時付属品＆個数', valueType: 'textarea', required: false, sortOrder: 50 },
  { fieldKey: 'directShipping', fieldLabel: '直送', valueType: 'select', dropdownCategoryKey: 'proof.yes_no', required: false, sortOrder: 60 },
  { fieldKey: 'patternOutput', fieldLabel: 'パターン出し', valueType: 'select', dropdownCategoryKey: 'proof.yes_no', required: false, sortOrder: 70 },
  { fieldKey: 'part1Size', fieldLabel: 'パーツ①サイズ', valueType: 'input', required: false, placeholderText: '例: 横90mm × 縦200mm', sortOrder: 80 },
  { fieldKey: 'part2Size', fieldLabel: 'パーツ②サイズ', valueType: 'input', required: false, placeholderText: '例: 横 mm × 縦 mm', sortOrder: 90 },
  { fieldKey: 'mimakiPrintMode', fieldLabel: 'MIMAKI 印刷モード', valueType: 'input', required: false, placeholderText: '例: MIMAKIカラー / JAPANカラー', sortOrder: 100 },
  { fieldKey: 'rolandPrintMode', fieldLabel: 'Roland 印刷モード', valueType: 'input', required: false, placeholderText: '例: マックスインパクト / プリプレスUS', sortOrder: 110 },
  { fieldKey: 'mimakiDensity', fieldLabel: 'MIMAKI 濃度', valueType: 'select', dropdownCategoryKey: 'proof.print_density', required: false, sortOrder: 120 },
  { fieldKey: 'rolandDensity', fieldLabel: 'Roland 調整', valueType: 'input', required: false, placeholderText: '例: データ通り / プラス5まで', sortOrder: 130 },
  { fieldKey: 'cutStart', fieldLabel: 'CUT始点', valueType: 'select', dropdownCategoryKey: 'proof.cut_start', required: false, sortOrder: 140 },
  { fieldKey: 'whitePlateEscape', fieldLabel: '白版逃げ', valueType: 'select', dropdownCategoryKey: 'proof.white_plate_escape', required: false, sortOrder: 150 },
  { fieldKey: 'whitePrintCount', fieldLabel: '白版印刷回数', valueType: 'select', dropdownCategoryKey: 'proof.white_print_count', required: false, sortOrder: 160 },
  { fieldKey: 'primerPlate', fieldLabel: 'プライマー版', valueType: 'select', dropdownCategoryKey: 'proof.primer_plate', required: false, sortOrder: 170 },
  { fieldKey: 'printSide', fieldLabel: '刷り面', valueType: 'select', dropdownCategoryKey: 'proof.print_side', required: false, sortOrder: 180 },
  { fieldKey: 'backPrint', fieldLabel: '裏面刷り', valueType: 'select', dropdownCategoryKey: 'proof.yes_no', required: false, sortOrder: 190 },
  { fieldKey: 'acrylicPlateType', fieldLabel: 'アクリル板種類', valueType: 'select', dropdownCategoryKey: 'proof.acrylic_plate_type', required: false, sortOrder: 200 },
  { fieldKey: 'colorAdjustment', fieldLabel: '色調整', valueType: 'select', dropdownCategoryKey: 'proof.color_adjustment', required: false, sortOrder: 210 },
  { fieldKey: 'standBase', fieldLabel: 'スタンドの台座', valueType: 'select', dropdownCategoryKey: 'proof.stand_base', required: false, sortOrder: 220 },
  { fieldKey: 'standStopper', fieldLabel: 'スタンドの留め', valueType: 'select', dropdownCategoryKey: 'proof.yes_no', required: false, sortOrder: 230 },
  { fieldKey: 'proofSpecNotes', fieldLabel: '校正仕様指示 / 注意事項', valueType: 'textarea', required: false, sortOrder: 240 },
  { fieldKey: 'shippingAddressNotes', fieldLabel: '発送先 / 直送先住所', valueType: 'textarea', required: false, sortOrder: 250 },
  { fieldKey: 'sampleDesign', fieldLabel: 'サンプルデザイン原稿', valueType: 'file', required: false, sortOrder: 260 },
  { fieldKey: 'remark', fieldLabel: '備考', valueType: 'textarea', required: false, sortOrder: 270 }
];

const visibilityOptions = [
  { value: 'PRIVATE', label: '自分だけ' },
  { value: 'PUBLIC', label: '公開' }
];

const fallbackFieldTypeOptions = [
  { value: 'input', label: 'テキスト入力' },
  { value: 'textarea', label: '複数行入力' },
  { value: 'select', label: '選択式' },
  { value: 'date', label: '日付' },
  { value: 'number', label: '数字' },
  { value: 'file', label: 'ファイルアップロード' }
];

function TemplateDefaultValueField({ fieldName }: { fieldName: number }) {
  const valueType = Form.useWatch(['fields', fieldName, 'valueType']);
  const dropdownCategoryKey = Form.useWatch(['fields', fieldName, 'dropdownCategoryKey']);
  const { options, loading } = useDropdownOptions(valueType === 'select' && dropdownCategoryKey ? dropdownCategoryKey : '');

  if (valueType === 'select') {
    return (
      <Form.Item label="既定値" name={[fieldName, 'defaultValue']}>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          loading={loading}
          options={options}
          placeholder={dropdownCategoryKey ? 'テンプレート既定値を選択' : '先に選択肢分類 key を入力'}
        />
      </Form.Item>
    );
  }

  if (valueType === 'textarea') {
    return (
      <Form.Item label="既定値" name={[fieldName, 'defaultValue']}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} />
      </Form.Item>
    );
  }

  if (valueType === 'number') {
    return (
      <Form.Item label="既定値" name={[fieldName, 'defaultValue']}>
        <InputNumber min={0} style={{ width: '100%' }} />
      </Form.Item>
    );
  }

  if (valueType === 'file') {
    return (
      <Form.Item label="既定值" name={[fieldName, 'defaultValue']}>
        <Input disabled placeholder="ファイル項目にはテンプレート既定値を設定しません" />
      </Form.Item>
    );
  }

  return (
    <Form.Item label="既定值" name={[fieldName, 'defaultValue']}>
      <Input />
    </Form.Item>
  );
}

export function ProofRequestTemplateMasterPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<ProofRequestTemplateSummary[]>([]);

  async function load() {
    setRows(await platformClient.listProofRequestTemplates());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼テンプレート取得に失敗しました'));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="校正依頼書テンプレート"
        breadcrumb={['SalesOne', 'マスタ管理', '校正依頼書テンプレート']}
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/masters/proof-request-templates/new')}>
            新規テンプレート
          </Button>
        }
      />
      <Table
        rowKey="templateId"
        className="qf-card"
        dataSource={rows}
        columns={[
          { title: 'テンプレート名', dataIndex: 'templateName' },
          { title: '商品タイプ', dataIndex: 'productCategory', render: (value?: string) => value || '汎用' },
          { title: '商品タイプ既定', dataIndex: 'defaultForCategory', render: (value: boolean) => <Tag color={value ? 'gold' : 'default'}>{value ? 'DEFAULT' : '-'}</Tag> },
          { title: '公開範囲', dataIndex: 'visibility', render: (value: string) => <Tag color={value === 'PUBLIC' ? 'blue' : 'default'}>{value}</Tag> },
          { title: '状態', dataIndex: 'status', render: (value: string) => <Tag color={value === 'ACTIVE' ? 'green' : 'default'}>{value}</Tag> },
          { title: '更新日時', dataIndex: 'updatedAt' },
          {
            title: 'アクション',
            render: (_: unknown, record: ProofRequestTemplateSummary) => (
              <Button onClick={() => navigate(`/masters/proof-request-templates/${record.templateId}`)}>編集</Button>
            )
          }
        ]}
      />
    </div>
  );
}

export function ProofRequestTemplateDetailPage() {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productTypes, setProductTypes] = useState<PlatformProductType[]>([]);
  const isNew = templateId === 'new';
  const numericTemplateId = templateId && !isNew ? Number(templateId) : undefined;
  const { options: fieldTypeOptions } = useDropdownOptions('proof.template_field_type');
  const { options: statusOptions } = useDropdownOptions('common.status');

  const typeOptions = useMemo(
    () => (fieldTypeOptions ?? []).length ? fieldTypeOptions : fallbackFieldTypeOptions,
    [fieldTypeOptions]
  );
  const productTypeOptions = useMemo(
    () => productTypes.map((item) => ({ value: item.productTypeName, label: item.productTypeName })),
    [productTypes]
  );

  useEffect(() => {
    async function load() {
      setProductTypes(await platformClient.listProductTypes());
      if (isNew) {
        form.setFieldsValue({
          templateName: '新しい校正依頼書テンプレート',
          visibility: 'PRIVATE',
          status: 'ACTIVE',
          productCategory: undefined,
          defaultForCategory: false,
          fields: defaultFields
        });
        return;
      }
      if (!numericTemplateId || Number.isNaN(numericTemplateId)) {
        throw new Error('テンプレートIDが不正です。');
      }
      setLoading(true);
      try {
        const detail = await platformClient.getProofRequestTemplate(numericTemplateId);
        form.setFieldsValue({
          templateName: detail.template.templateName,
          visibility: detail.template.visibility,
          status: detail.template.status,
          productCategory: detail.template.productCategory,
          defaultForCategory: Boolean(detail.template.defaultForCategory),
          fields: detail.fields
        });
      } finally {
        setLoading(false);
      }
    }

    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼テンプレート取得に失敗しました'));
  }, [form, isNew, numericTemplateId]);

  async function save(values: { templateName: string; visibility: string; status: string; productCategory?: string; defaultForCategory?: boolean; fields: ProofRequestTemplateField[] }) {
    setSaving(true);
    try {
      const saved = await platformClient.saveProofRequestTemplate({
        templateId: numericTemplateId,
        templateName: values.templateName,
        visibility: values.visibility,
        status: values.status,
        productCategory: values.productCategory,
        defaultForCategory: Boolean(values.productCategory && values.defaultForCategory),
        fields: (values.fields ?? []).map((field, index) => ({
          ...field,
          defaultValue: field.defaultValue === undefined || field.defaultValue === null ? undefined : String(field.defaultValue),
          required: Boolean(field.required),
          sortOrder: Number(field.sortOrder ?? (index + 1) * 10)
        }))
      });
      message.success('保存しました');
      navigate(`/masters/proof-request-templates/${saved.template.templateId}`, { replace: true });
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title={isNew ? '校正依頼書テンプレート作成' : '校正依頼書テンプレート編集'}
        breadcrumb={['SalesOne', 'マスタ管理', '校正依頼書テンプレート', isNew ? '新規' : String(templateId ?? '')]}
        actions={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/masters/proof-request-templates')}>
              一覧へ戻る
            </Button>
            <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => form.submit()}>
              保存
            </Button>
          </Space>
        }
      />

      <Form form={form} layout="vertical" onFinish={(values) => void save(values)}>
        <Card className="qf-card" loading={loading}>
          <div className="three-column">
            <Form.Item label="テンプレート名" name="templateName" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item label="公開範囲" name="visibility" rules={[{ required: true }]}>
              <Select options={visibilityOptions} />
            </Form.Item>
            <Form.Item label="状態" name="status" rules={[{ required: true }]}>
              <Select options={statusOptions} />
            </Form.Item>
            <Form.Item label="商品タイプ" name="productCategory">
              <Select allowClear options={productTypeOptions} placeholder="未指定の場合は汎用テンプレート" />
            </Form.Item>
            <Form.Item label="商品タイプ既定" name="defaultForCategory" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Card>

        <Card
          className="qf-card"
          title="項目定義"
          extra={<Typography.Text type="secondary">選択式の項目には「選択肢マスタ」に登録済みの分類 key を設定してください。</Typography.Text>}
        >
          <Form.List name="fields">
            {(fields, { add, remove }) => (
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                {fields.length === 0 ? <Empty description="まだ項目がありません" /> : null}
                {fields.map((field) => (
                  <div className="template-field-row template-field-row-detail" key={field.key}>
                    <Form.Item label="項目 key" name={[field.name, 'fieldKey']} rules={[{ required: true }]}>
                      <Input placeholder="例: proofColor" />
                    </Form.Item>
                    <Form.Item label="項目名" name={[field.name, 'fieldLabel']} rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                    <Form.Item label="種別" name={[field.name, 'valueType']} rules={[{ required: true }]}>
                      <Select options={typeOptions} />
                    </Form.Item>
                    <Form.Item label="選択肢分類 key" name={[field.name, 'dropdownCategoryKey']}>
                      <Input placeholder="例: proof.color" />
                    </Form.Item>
                    <Form.Item label="表示順" name={[field.name, 'sortOrder']} rules={[{ required: true }]}>
                      <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item label="必須" name={[field.name, 'required']} valuePropName="checked">
                      <Switch />
                    </Form.Item>
                    <TemplateDefaultValueField fieldName={field.name} />
                    <Form.Item label="プレースホルダー" name={[field.name, 'placeholderText']}>
                      <Input />
                    </Form.Item>
                    <Button danger onClick={() => remove(field.name)}>削除</Button>
                  </div>
                ))}
                <Button icon={<PlusOutlined />} onClick={() => add({ valueType: 'input', required: false, sortOrder: (fields.length + 1) * 10 })}>
                  追加項目
                </Button>
              </Space>
            )}
          </Form.List>
        </Card>
      </Form>
    </div>
  );
}
