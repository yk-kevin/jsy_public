UPDATE production_proof_request_template_fields
SET default_value = CASE field_key
  WHEN 'plannedDeliveryDate' THEN '2026-05-12'
  WHEN 'plannedQuantity' THEN '1100 個'
  WHEN 'proofArrivalDesiredAt' THEN '本社到着：校正開始希望日の前営業日午前'
  WHEN 'requiredQuantity' THEN '営業確認用 2個 / 予備 1個'
  WHEN 'accessoriesNotes' THEN '本体・台紙・付属パーツ一式を同梱'
  WHEN 'directShipping' THEN 'no'
  WHEN 'patternOutput' THEN 'no'
  WHEN 'part1Size' THEN '横90mm × 縦200mm'
  WHEN 'part2Size' THEN '該当なし'
  WHEN 'mimakiPrintMode' THEN 'MIMAKIカラー / 標準モード'
  WHEN 'rolandPrintMode' THEN 'マックスインパクト / 標準'
  WHEN 'mimakiDensity' THEN 'middle'
  WHEN 'rolandDensity' THEN 'データ通り'
  WHEN 'cutStart' THEN 'omakase'
  WHEN 'whitePlateEscape' THEN 'work'
  WHEN 'whitePrintCount' THEN '1'
  WHEN 'primerPlate' THEN 'none'
  WHEN 'printSide' THEN 'front'
  WHEN 'backPrint' THEN 'no'
  WHEN 'acrylicPlateType' THEN 'mitsubishi_605_440'
  WHEN 'colorAdjustment' THEN 'none'
  WHEN 'standBase' THEN 'new'
  WHEN 'standStopper' THEN 'yes'
  WHEN 'proofSpecNotes' THEN '色味・白版・カット位置を本紙指示通り確認。差異がある場合は営業へ連絡。'
  WHEN 'shippingAddressNotes' THEN 'TCP本社 営業担当宛。直送の場合は案件別指示を優先。'
  WHEN 'sampleDesign' THEN '未添付'
  WHEN 'remark' THEN 'テンプレート初期値。案件条件に合わせて営業が修正。'
  ELSE default_value
END
WHERE template_id = 1
  AND field_key IN (
    'plannedDeliveryDate',
    'plannedQuantity',
    'proofArrivalDesiredAt',
    'requiredQuantity',
    'accessoriesNotes',
    'directShipping',
    'patternOutput',
    'part1Size',
    'part2Size',
    'mimakiPrintMode',
    'rolandPrintMode',
    'mimakiDensity',
    'rolandDensity',
    'cutStart',
    'whitePlateEscape',
    'whitePrintCount',
    'primerPlate',
    'printSide',
    'backPrint',
    'acrylicPlateType',
    'colorAdjustment',
    'standBase',
    'standStopper',
    'proofSpecNotes',
    'shippingAddressNotes',
    'sampleDesign',
    'remark'
  );
