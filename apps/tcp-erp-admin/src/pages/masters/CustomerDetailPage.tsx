import type { BusinessFile, CustomerAddress, PlatformCustomer, PlatformCustomerContact } from '@tcp/api-client';
import { PlusOutlined } from '@ant-design/icons';
import { Button, Checkbox, Form, Input, Modal, Select, Space, Spin, Table, Tabs, Tag, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const statusOptions = [
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'INACTIVE', label: 'INACTIVE' }
];

export function CustomerDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { customerId } = useParams();
  const isNew = customerId === 'new' || location.pathname.endsWith('/new');
  const numericCustomerId = Number(customerId);
  const [customer, setCustomer] = useState<PlatformCustomer>();
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [contactOpen, setContactOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [form] = Form.useForm();
  const [contactForm] = Form.useForm();
  const [addressForm] = Form.useForm();

  async function load() {
    if (isNew || !numericCustomerId) {
      form.setFieldsValue({
        status: 'ACTIVE',
        billing: { paymentType: '掛け' },
        contacts: [{ isDefaultContact: true, status: 'ACTIVE' }],
        addresses: [{ isDefaultDelivery: true, status: 'ACTIVE' }]
      });
      setLoading(false);
      return;
    }
    setLoading(true);
    const [customerData, contactData, addressData] = await Promise.all([
      platformClient.getCustomer(numericCustomerId),
      platformClient.listCustomerContacts(numericCustomerId),
      platformClient.listCustomerDeliveryAddresses(numericCustomerId)
    ]);
    setCustomer(customerData);
    setContacts(contactData);
    setAddresses(addressData);
    form.setFieldsValue(customerData);
    setLoading(false);
  }

  useEffect(() => {
    void load().catch((caught) => {
      setLoading(false);
      message.error(caught instanceof Error ? caught.message : '顧客情報の取得に失敗しました');
    });
  }, [customerId]);

  async function saveCustomer(values: Partial<PlatformCustomer>) {
    const saved = isNew
      ? await platformClient.createCustomer(values)
      : await platformClient.updateCustomer(numericCustomerId, values);
    setCustomer(saved);
    form.setFieldsValue(saved);
    message.success('顧客を保存しました');
    if (isNew) {
      navigate(`/masters/customers/${saved.customerId}`, { replace: true });
    }
  }

  async function reloadContacts() {
    if (customer) setContacts(await platformClient.listCustomerContacts(customer.customerId));
  }

  async function reloadAddresses() {
    if (customer) setAddresses(await platformClient.listCustomerDeliveryAddresses(customer.customerId));
  }

  async function uploadAddressFile(file: File, address: CustomerAddress) {
    await platformClient.uploadBusinessFile(file, {
      bizType: 'customer_address',
      bizId: String(address.addressId),
      fileType: 'customer_address_file'
    });
    await reloadAddresses();
    message.success(`${file.name} を保存しました`);
    return false;
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="顧客マスタ詳細" breadcrumb={['SalesOne', 'マスタ管理', '顧客マスタ', String(customerId)]} actions={<Button onClick={() => navigate('/masters/customers')}>一覧へ戻る</Button>} />
        <section className="qf-card"><Spin /></section>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={isNew ? '顧客マスタ新規作成' : '顧客マスタ詳細'}
        breadcrumb={['SalesOne', 'マスタ管理', '顧客マスタ', isNew ? '新規' : customer?.customerName ?? String(customerId)]}
        actions={<Button onClick={() => navigate('/masters/customers')}>一覧へ戻る</Button>}
      />

      <section className="qf-card customer-detail-shell">
        <Tabs
          className="customer-detail-tabs"
          items={[
            {
              key: 'basic',
              label: '基本情報',
              children: (
                <Form form={form} layout="vertical" onFinish={saveCustomer}>
                  <div className="customer-detail-form-grid">
                    <div className="customer-detail-form-section">
                      <div className="module-section-title"><span>顧客識別</span></div>
                      <div className="two-form-column">
                        <Form.Item label="顧客コード" name="customerCode"><Input placeholder="未入力の場合は自動採番" /></Form.Item>
                        <Form.Item label="得意先名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
                        <Form.Item label="得意先略称" name="customerShortName"><Input placeholder="未入力の場合は得意先名を使用" /></Form.Item>
                        <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
                      </div>
                      <Form.Item label="備考" name="remark"><Input.TextArea rows={3} /></Form.Item>
                    </div>

                    <div className="customer-detail-form-section">
                      <div className="module-section-title"><span>請求設定</span></div>
                      <div className="two-form-column">
                        <Form.Item label="現金区分" name={['billing', 'paymentType']}><Select options={[{ value: '現金', label: '現金' }, { value: '掛け', label: '掛け' }]} /></Form.Item>
                        <Form.Item label="支払条件" name={['billing', 'paymentTerms']}><Input /></Form.Item>
                      </div>
                    </div>

                    {isNew && (
                      <>
                        <div className="customer-detail-form-section">
                          <div className="module-section-title"><span>初期担当者</span></div>
                          <Form.List name="contacts">
                            {(fields) => fields.map((field) => (
                              <div className="two-form-column" key={field.key}>
                                <Form.Item label="担当者名" name={[field.name, 'contactName']} rules={[{ required: true }]}><Input /></Form.Item>
                                <Form.Item label="所属部門" name={[field.name, 'department']}><Input /></Form.Item>
                                <Form.Item label="役職" name={[field.name, 'positionName']}><Input /></Form.Item>
                                <Form.Item label="メール" name={[field.name, 'email']}><Input /></Form.Item>
                                <Form.Item label="電話" name={[field.name, 'phone']}><Input /></Form.Item>
                                <Form.Item label="既定担当者" name={[field.name, 'isDefaultContact']} valuePropName="checked"><Checkbox>既定に設定</Checkbox></Form.Item>
                              </div>
                            ))}
                          </Form.List>
                        </div>

                        <div className="customer-detail-form-section">
                          <div className="module-section-title"><span>初期納品先</span></div>
                          <Form.List name="addresses">
                            {(fields) => fields.map((field) => (
                              <div key={field.key}>
                                <div className="two-form-column">
                                  <Form.Item label="住所コード" name={[field.name, 'addressCode']}><Input /></Form.Item>
	                                  <Form.Item label="納品先名" name={[field.name, 'addressName']}><Input /></Form.Item>
                                  <Form.Item label="受取部門" name={[field.name, 'recipientDepartment']}><Input /></Form.Item>
                                  <Form.Item label="受取担当" name={[field.name, 'recipientName']}><Input /></Form.Item>
                                  <Form.Item label="郵便番号" name={[field.name, 'postalCode']}><Input /></Form.Item>
                                  <Form.Item label="電話" name={[field.name, 'phone']}><Input /></Form.Item>
                                  <Form.Item label="既定納品先" name={[field.name, 'isDefaultDelivery']} valuePropName="checked"><Checkbox>既定に設定</Checkbox></Form.Item>
                                </div>
                                <Form.Item label="住所" name={[field.name, 'address']} rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
                              </div>
                            ))}
                          </Form.List>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="customer-detail-actions">
                    <Button type="primary" htmlType="submit">顧客を保存</Button>
                  </div>
                </Form>
              )
            },
            ...(customer
              ? [
                  {
                    key: 'contacts',
                    label: '担当者',
                    children: (
                      <>
                        <div className="customer-detail-actions">
                          <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                              contactForm.setFieldsValue({ status: 'ACTIVE', isDefaultContact: contacts.length === 0 });
                              setContactOpen(true);
                            }}
                          >
                            担当者を追加
                          </Button>
                        </div>
                        <Table
                          rowKey="contactId"
                          size="small"
                          pagination={false}
                          columns={[
                            { title: '既定', dataIndex: 'isDefaultContact', render: (value: boolean) => value ? <Tag color="blue">既定</Tag> : '-' },
                            { title: '顧客担当', dataIndex: 'contactName' },
                            { title: '部門', dataIndex: 'department', render: (value?: string) => value ?? '-' },
                            { title: '役職', dataIndex: 'positionName', render: (value?: string) => value ?? '-' },
                            { title: 'メール', dataIndex: 'email', render: (value?: string) => value ?? '-' },
                            { title: '電話', dataIndex: 'phone', render: (value?: string) => value ?? '-' },
                            { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                          ]}
                          dataSource={contacts}
                        />
                        <Modal
                          title="担当者を追加"
                          open={contactOpen}
                          onCancel={() => {
                            setContactOpen(false);
                            contactForm.resetFields();
                          }}
                          onOk={() => contactForm.submit()}
                          okText="保存"
                          cancelText="キャンセル"
                          destroyOnHidden
                        >
                          <Form
                            form={contactForm}
                            layout="vertical"
                            initialValues={{ status: 'ACTIVE' }}
                            onFinish={async (values) => {
                              await platformClient.createCustomerContact({ ...values, customerId: customer.customerId });
                              message.success('顧客担当を保存しました');
                              setContactOpen(false);
                              contactForm.resetFields();
                              await reloadContacts();
                            }}
                          >
                            <div className="two-form-column">
                              <Form.Item label="担当者名" name="contactName" rules={[{ required: true }]}><Input /></Form.Item>
                              <Form.Item label="所属部門" name="department"><Input /></Form.Item>
                              <Form.Item label="役職" name="positionName"><Input /></Form.Item>
                              <Form.Item label="メール" name="email"><Input /></Form.Item>
                              <Form.Item label="電話" name="phone"><Input /></Form.Item>
                              <Form.Item label="既定担当者" name="isDefaultContact" valuePropName="checked"><Checkbox>既定に設定</Checkbox></Form.Item>
                              <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
                            </div>
                            <Form.Item label="備考" name="remark"><Input.TextArea rows={2} /></Form.Item>
                          </Form>
                        </Modal>
                      </>
                    )
                  },
                  {
                    key: 'addresses',
                    label: '納品先',
                    children: (
                      <>
                        <div className="customer-detail-actions">
                          <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                              addressForm.setFieldsValue({ status: 'ACTIVE', isDefaultDelivery: addresses.length === 0 });
                              setAddressOpen(true);
                            }}
                          >
                            納品先を追加
                          </Button>
                        </div>
                        <Table
                          rowKey="addressId"
                          dataSource={addresses}
                          pagination={false}
                          expandable={{
                            expandedRowRender: (record) => (
                              <Space direction="vertical" style={{ width: '100%' }}>
	                                <Upload showUploadList={false} beforeUpload={(file) => uploadAddressFile(file, record)}>
	                                  <Button>納品先添付ファイルをアップロード</Button>
	                                </Upload>
                                <Table<BusinessFile>
                                  rowKey="id"
                                  size="small"
                                  pagination={false}
                                  dataSource={record.files ?? []}
                                  columns={[
                                    { title: 'ファイル名', dataIndex: 'fileName' },
                                    { title: '種別', dataIndex: 'fileType' },
                                    { title: 'アップロード日時', dataIndex: 'uploadedAt' }
                                  ]}
                                />
                              </Space>
                            )
                          }}
                          columns={[
                            { title: '既定', dataIndex: 'isDefaultDelivery', render: (value: boolean) => value ? <Tag color="blue">既定</Tag> : '-' },
                            { title: '住所コード', dataIndex: 'addressCode', render: (value?: string) => value ?? '-' },
                            { title: '納品先名', dataIndex: 'addressName', render: (value?: string) => value ?? '-' },
                            { title: '受取部門', dataIndex: 'recipientDepartment', render: (value?: string) => value ?? '-' },
                            { title: '受取担当', dataIndex: 'recipientName', render: (value?: string) => value ?? '-' },
                            { title: '郵便番号', dataIndex: 'postalCode', render: (value?: string) => value ?? '-' },
                            { title: '住所', dataIndex: 'address', render: (value?: string) => value ?? '-' },
                            { title: '電話', dataIndex: 'phone', render: (value?: string) => value ?? '-' },
                            { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                          ]}
                        />
                        <Modal
                          title="納品先を追加"
                          open={addressOpen}
                          onCancel={() => {
                            setAddressOpen(false);
                            addressForm.resetFields();
                          }}
                          onOk={() => addressForm.submit()}
                          okText="保存"
                          cancelText="キャンセル"
                          destroyOnHidden
                        >
                          <Form
                            form={addressForm}
                            layout="vertical"
                            initialValues={{ isDefaultDelivery: true, status: 'ACTIVE' }}
                            onFinish={async (values) => {
                              await platformClient.createCustomerDeliveryAddress(customer.customerId, values);
                              setAddressOpen(false);
                              addressForm.resetFields();
	                              await reloadAddresses();
	                              message.success('納品先を保存しました');
	                            }}
                          >
	                            <div className="two-form-column">
	                              <Form.Item label="住所コード" name="addressCode"><Input /></Form.Item>
	                              <Form.Item label="納品先名" name="addressName"><Input /></Form.Item>
                              <Form.Item label="受取部門" name="recipientDepartment"><Input /></Form.Item>
                              <Form.Item label="受取担当" name="recipientName"><Input /></Form.Item>
                              <Form.Item label="郵便番号" name="postalCode"><Input /></Form.Item>
                              <Form.Item label="電話" name="phone"><Input /></Form.Item>
                              <Form.Item label="既定納品先" name="isDefaultDelivery" valuePropName="checked"><Checkbox>既定に設定</Checkbox></Form.Item>
                              <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
                            </div>
                            <Form.Item label="住所" name="address" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
                            <Form.Item label="備考" name="remark"><Input.TextArea rows={2} /></Form.Item>
                          </Form>
                        </Modal>
                      </>
                    )
                  }
                ]
              : [])
          ]}
        />
      </section>
    </div>
  );
}
