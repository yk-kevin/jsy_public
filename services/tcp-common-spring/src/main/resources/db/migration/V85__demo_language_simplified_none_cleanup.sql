UPDATE platform_customer_billing_settings
SET payment_terms = 'なし'
WHERE payment_terms = '无';

UPDATE platform_customers
SET remark = 'なし'
WHERE remark = '无';

UPDATE delivery_purchase_order_confirmations
SET difference_note = '差異なし'
WHERE difference_note IN ('无差异', 'なし差异');
