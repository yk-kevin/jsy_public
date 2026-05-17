import type { PlatformDropdownOption } from '@tcp/api-client';
import { Alert, Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

const categoryLabels: Record<string, string> = {
  'common.status': '共通ステータス',
  'factory.type': '工場種別',
  'notification.method': '通知方式',
  'production.route': '生産ルート',
  'proof.status': '校正ステータス',
  'proof.round': '校正回数',
  'proof.color': '校正色',
  'proof.appearance_result': '校正受入外観',
  'proof.sample_feedback': '校正フィードバック',
  'sample.department': 'サンプル配布部門',
  'proof.template_field_type': '校正依頼書テンプレート項目タイプ',
  'delivery.company': '配送会社',
  'purchase.inspection_result': '入荷検品結果',
  'purchase.order_check_result': '発注照合結果',
  'quote.feedback_decision': '見積フィードバック',
  'estimate.status_group': '案件絞り込み',
  'sales.group': '営業グループ',
  'template.sheet_role': 'テンプレートシート役割',
  'template.value_type': 'テンプレート値型',
  'template.visibility': 'テンプレート公開範囲',
  'template.column_source': '列データソース',
  'template.part_material_source': '部材・材料ソース項目',
  'delivery.document_type': '納品書類',
  'template.output_target_scope': 'テンプレート出力先'
};

type MenuLocation = {
  mainMenuLabel: string;
  subMenuLabel: string;
  pageLabel: string;
};

const realMenuLocations: MenuLocation[] = [
  { mainMenuLabel: '見積案件管理', subMenuLabel: '見積案件一覧', pageLabel: '見積案件一覧' },
  { mainMenuLabel: '見積案件管理', subMenuLabel: '見積案件一覧', pageLabel: '案件更新' },
  { mainMenuLabel: '見積案件管理', subMenuLabel: '見積案件一覧', pageLabel: '数量別原価計算・概算見積ワークベンチ' },
  { mainMenuLabel: '見積案件管理', subMenuLabel: '見積案件一覧', pageLabel: '概算見積書生成' },
  { mainMenuLabel: '見積案件管理', subMenuLabel: '見積案件一覧', pageLabel: '顧客向け概算見積書' },
  { mainMenuLabel: '見積案件管理', subMenuLabel: '新規見積案件', pageLabel: '新規見積案件' },
  { mainMenuLabel: '校正管理', subMenuLabel: '校正依頼一覧', pageLabel: '校正依頼一覧' },
  { mainMenuLabel: '校正管理', subMenuLabel: '校正依頼一覧', pageLabel: '校正依頼書' },
  { mainMenuLabel: '校正管理', subMenuLabel: '校正依頼一覧', pageLabel: '校正品受入・仕分け' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '校正依頼書テンプレート', pageLabel: '校正依頼書テンプレート' },
  { mainMenuLabel: '生産・仕入管理', subMenuLabel: '生産指示・仕入一覧', pageLabel: '生産指示・仕入一覧' },
  { mainMenuLabel: '生産・仕入管理', subMenuLabel: '生産指示・仕入一覧', pageLabel: '下版・生産連絡' },
  { mainMenuLabel: '売上・入金管理', subMenuLabel: '売上計上・入金確認', pageLabel: '売上計上データ作成・入金確認' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '顧客マスタ', pageLabel: '顧客マスタ' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '商品区分マスタ', pageLabel: '商品区分マスタ' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '原価計算マスタ', pageLabel: '部材・材料マスタ' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '原価計算マスタ', pageLabel: '原価計算テンプレート' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '原価計算マスタ', pageLabel: '原価計算テンプレート詳細' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '工場・仕入先マスタ', pageLabel: '工場・仕入先マスタ' },
  { mainMenuLabel: 'マスタ管理', subMenuLabel: '選択肢マスタ', pageLabel: '選択肢マスタ' },
  { mainMenuLabel: 'システム設定', subMenuLabel: 'ユーザー・権限管理', pageLabel: 'ユーザー・権限管理' }
];

const uniqueOptions = (values: string[]) =>
  Array.from(new Set(values)).map((value) => ({ value, label: value }));

const suspiciousTextPattern = /�|\?{2,}|æ|ã.|è|ç|å/;

function hasSuspiciousText(record: PlatformDropdownOption) {
  return [
    record.mainMenuLabel,
    record.subMenuLabel,
    record.pageLabel,
    record.fieldLabel,
    record.optionLabel,
    record.remark
  ].some((value) => Boolean(value && suspiciousTextPattern.test(value)));
}

export function DropdownOptionMasterPage() {
  const [rows, setRows] = useState<PlatformDropdownOption[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformDropdownOption | undefined>();
  const [showSuspiciousOnly, setShowSuspiciousOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>();
  const [mainMenuFilter, setMainMenuFilter] = useState<string>();
  const [subMenuFilter, setSubMenuFilter] = useState<string>();
  const [pageFilter, setPageFilter] = useState<string>();
  const [form] = Form.useForm();
  const { options: statusOptions } = useDropdownOptions('common.status');
  const drawerMainMenu = Form.useWatch('mainMenuLabel', form);
  const drawerSubMenu = Form.useWatch('subMenuLabel', form);

  async function load() {
    setRows(await platformClient.listDropdownOptions());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '選択肢マスタの取得に失敗しました'));
  }, []);

  const categoryOptions = useMemo(() => {
    const keys = Array.from(new Set(rows.map((item) => item.categoryKey))).sort();
    return keys.map((key) => {
      const sample = rows.find((item) => item.categoryKey === key);
      const fieldLabel = sample?.fieldLabel || categoryLabels[key] || key;
      return { value: key, label: `${fieldLabel} / ${key}` };
    });
  }, [rows]);

  const mainMenuOptions = useMemo(
    () => Array.from(new Set(rows.map((item) => item.mainMenuLabel).filter(Boolean) as string[])).sort().map((value) => ({ value, label: value })),
    [rows]
  );

  const subMenuOptions = useMemo(
    () => Array.from(new Set(rows.filter((item) => !mainMenuFilter || item.mainMenuLabel === mainMenuFilter).map((item) => item.subMenuLabel).filter(Boolean) as string[])).sort().map((value) => ({ value, label: value })),
    [mainMenuFilter, rows]
  );

  const pageOptions = useMemo(
    () => Array.from(new Set(rows
      .filter((item) => (!mainMenuFilter || item.mainMenuLabel === mainMenuFilter) && (!subMenuFilter || item.subMenuLabel === subMenuFilter))
      .map((item) => item.pageLabel)
      .filter(Boolean) as string[])).sort().map((value) => ({ value, label: value })),
    [mainMenuFilter, rows, subMenuFilter]
  );

  const drawerMainMenuOptions = useMemo(
    () => uniqueOptions(realMenuLocations.map((item) => item.mainMenuLabel)),
    []
  );

  const drawerSubMenuOptions = useMemo(
    () => uniqueOptions(realMenuLocations
      .filter((item) => !drawerMainMenu || item.mainMenuLabel === drawerMainMenu)
      .map((item) => item.subMenuLabel)),
    [drawerMainMenu]
  );

  const drawerPageOptions = useMemo(
    () => uniqueOptions(realMenuLocations
      .filter((item) => (!drawerMainMenu || item.mainMenuLabel === drawerMainMenu) && (!drawerSubMenu || item.subMenuLabel === drawerSubMenu))
      .map((item) => item.pageLabel)),
    [drawerMainMenu, drawerSubMenu]
  );

  const filteredRows = useMemo(
    () => rows.filter((item) =>
      (!mainMenuFilter || item.mainMenuLabel === mainMenuFilter)
      && (!subMenuFilter || item.subMenuLabel === subMenuFilter)
      && (!pageFilter || item.pageLabel === pageFilter)
      && (!categoryFilter || item.categoryKey === categoryFilter)
      && (!showSuspiciousOnly || hasSuspiciousText(item))
    ),
    [categoryFilter, mainMenuFilter, pageFilter, rows, showSuspiciousOnly, subMenuFilter]
  );
  const suspiciousRows = useMemo(() => rows.filter(hasSuspiciousText), [rows]);

  function openDrawer(record?: PlatformDropdownOption) {
    setEditing(record);
    form.setFieldsValue(record ?? { status: 'ACTIVE', sortOrder: 10, mainMenuLabel: mainMenuFilter, subMenuLabel: subMenuFilter, pageLabel: pageFilter });
    setOpen(true);
  }

  return (
    <div className="page">
      <PageHeader
        title="選択肢マスタ"
        breadcrumb={['SalesOne', 'マスタ管理', '選択肢マスタ']}
        actions={<Button type="primary" onClick={() => openDrawer()}>追加</Button>}
      />
      <Alert
        showIcon
        type={suspiciousRows.length ? 'warning' : 'success'}
        style={{ marginBottom: 16 }}
        message={suspiciousRows.length ? `文字化けの疑いがある選択肢が ${suspiciousRows.length} 件あります` : '文字化けの疑いがある選択肢はありません'}
        description="検査対象はメニュー、ページ、項目名、表示名、説明です。"
        action={
          <Button size="small" onClick={() => setShowSuspiciousOnly((value) => !value)}>
            {showSuspiciousOnly ? 'すべて表示' : '疑いのみ表示'}
          </Button>
        }
      />
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          allowClear
          showSearch
          placeholder="メインメニュー"
          optionFilterProp="label"
          style={{ width: 200 }}
          options={mainMenuOptions}
          value={mainMenuFilter}
          onChange={(value) => {
            setMainMenuFilter(value);
            setSubMenuFilter(undefined);
            setPageFilter(undefined);
          }}
        />
        <Select
          allowClear
          showSearch
          placeholder="サブメニュー"
          optionFilterProp="label"
          style={{ width: 220 }}
          options={subMenuOptions}
          value={subMenuFilter}
          onChange={(value) => {
            setSubMenuFilter(value);
            setPageFilter(undefined);
          }}
        />
        <Select
          allowClear
          showSearch
          placeholder="ページ"
          optionFilterProp="label"
          style={{ width: 240 }}
          options={pageOptions}
          value={pageFilter}
          onChange={setPageFilter}
        />
        <Select
          allowClear
          showSearch
          placeholder="選択肢 key"
          optionFilterProp="label"
          style={{ width: 360 }}
          options={categoryOptions}
          value={categoryFilter}
          onChange={setCategoryFilter}
        />
      </Space>
      <Table
        rowKey="dropdownOptionId"
        className="qf-card"
        dataSource={filteredRows}
        columns={[
          { title: 'メインメニュー', dataIndex: 'mainMenuLabel', width: 130, render: (value?: string) => value ?? '-' },
          { title: 'サブメニュー', dataIndex: 'subMenuLabel', width: 160, render: (value?: string) => value ?? '-' },
          { title: 'ページ', dataIndex: 'pageLabel', width: 170, render: (value?: string) => value ?? '-' },
          { title: '選択肢項目', dataIndex: 'fieldLabel', width: 150, render: (value: string | undefined, record: PlatformDropdownOption) => value ?? categoryLabels[record.categoryKey] ?? '-' },
          { title: 'Key', dataIndex: 'categoryKey', width: 210, render: (value: string) => <Typography.Text code>{value}</Typography.Text> },
          { title: 'Code', dataIndex: 'optionCode' },
          { title: '表示名', dataIndex: 'optionLabel' },
          { title: '表示順', dataIndex: 'sortOrder', sorter: (a, b) => a.sortOrder - b.sortOrder },
          { title: 'ステータス', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
          { title: '説明', dataIndex: 'remark', render: (value?: string) => value ?? '-' },
          {
            title: 'アクション',
            render: (_, record) => (
              <Space>
                <Button onClick={() => openDrawer(record)}>編集</Button>
                <Popconfirm
                  title="この選択肢を削除しますか?"
                  okText="削除"
                  cancelText="キャンセル"
                  onConfirm={async () => {
                    try {
                      await platformClient.deleteDropdownOption(record.dropdownOptionId);
                      message.success('削除しました');
                      await load();
                    } catch (caught) {
                      message.error(caught instanceof Error ? caught.message : '参照済みのため削除できません');
                    }
                  }}
                >
                  <Button danger>削除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />
      <Drawer title={editing ? '選択肢編集' : '選択肢追加'} open={open} onClose={() => setOpen(false)} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            if (editing) {
              await platformClient.updateDropdownOption(editing.dropdownOptionId, values);
              message.success('更新しました');
            } else {
              await platformClient.createDropdownOption(values);
              message.success('追加しました');
            }
            setOpen(false);
            setEditing(undefined);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="分類 key" name="categoryKey" rules={[{ required: true }]}>
            <Input placeholder="例: proof.status" />
          </Form.Item>
          <Form.Item label="メインメニュー" name="mainMenuLabel">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="例: 校正管理"
              options={drawerMainMenuOptions}
              onChange={() => form.setFieldsValue({ subMenuLabel: undefined, pageLabel: undefined })}
            />
          </Form.Item>
          <Form.Item label="サブメニュー" name="subMenuLabel">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="例: 校正依頼一覧"
              options={drawerSubMenuOptions}
              onChange={() => form.setFieldsValue({ pageLabel: undefined })}
            />
          </Form.Item>
          <Form.Item label="ページ" name="pageLabel">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="例: 校正品受入・仕分け"
              options={drawerPageOptions}
            />
          </Form.Item>
          <Form.Item label="選択肢項目名" name="fieldLabel">
            <Input placeholder="例: 顧客サンプルフィードバック" />
          </Form.Item>
          <Form.Item label="Code" name="optionCode">
            <Input placeholder="未入力の場合は自動採番" />
          </Form.Item>
          <Form.Item label="表示名" name="optionLabel" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="表示順" name="sortOrder" rules={[{ required: true }]}>
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="状態" name="status" rules={[{ required: true }]}>
            <Select options={statusOptions} />
          </Form.Item>
          <Form.Item label="説明" name="remark">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
