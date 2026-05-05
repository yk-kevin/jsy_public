import type { SelectProps } from 'antd';
import { message } from 'antd';
import type { PlatformDropdownOption } from '@tcp/api-client';
import { useEffect, useMemo, useState } from 'react';
import { platformClient } from '../services/platformClient';

export function dropdownSelectOptions(rows: PlatformDropdownOption[]): SelectProps['options'] {
  return (Array.isArray(rows) ? rows : [])
    .filter((item) => item.status === 'ACTIVE')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.dropdownOptionId - b.dropdownOptionId)
    .map((item) => ({ value: item.optionCode, label: item.optionLabel }));
}

export function useDropdownOptions(categoryKey: string) {
  const [rows, setRows] = useState<PlatformDropdownOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!categoryKey) {
      setRows([]);
      setLoading(false);
      return () => {
        mounted = false;
      };
    }
    setLoading(true);
    platformClient
      .listDropdownOptions(categoryKey)
      .then((nextRows) => {
        if (mounted) setRows(Array.isArray(nextRows) ? nextRows : []);
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '選択肢マスタの取得に失敗しました'))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [categoryKey]);

  const options = useMemo(() => dropdownSelectOptions(rows), [rows]);
  return { rows, options, loading };
}
