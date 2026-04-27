import type { ButtonProps } from 'antd';
import { Button, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import type { PlatformUser } from '@tcp/api-client';
import { loadSession } from '../services/platformClient';

export type RoleCode = 'ADMIN' | 'SALES' | 'SALES_MANAGER' | 'PREPRESS' | 'FACTORY' | 'WAREHOUSE' | 'ACCOUNTING' | 'FINANCE';
export type Permission =
  | 'viewSensitiveCosts'
  | 'generateEstimateQuote'
  | 'submitEstimateQuote'
  | 'sendProofPrepress'
  | 'shareProofFactory'
  | 'registerSampleFeedback'
  | 'createProductionInstruction'
  | 'sendFactoryInstruction'
  | 'advanceProductionStatus'
  | 'savePurchaseReceiving'
  | 'importPurchase'
  | 'sendFinalEstimate'
  | 'generateFinalQuotePdf'
  | 'completeCase'
  | 'receiveCustomerOrder'
  | 'generateSalesImport'
  | 'exportSalesExcel'
  | 'markSalesImported';

const PERMISSIONS: Record<Permission, RoleCode[]> = {
  viewSensitiveCosts: ['ADMIN', 'SALES_MANAGER'],
  generateEstimateQuote: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  submitEstimateQuote: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  sendProofPrepress: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  shareProofFactory: ['ADMIN', 'PREPRESS', 'SALES_MANAGER'],
  registerSampleFeedback: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  createProductionInstruction: ['ADMIN', 'SALES_MANAGER'],
  sendFactoryInstruction: ['ADMIN', 'SALES_MANAGER'],
  advanceProductionStatus: ['ADMIN', 'FACTORY'],
  savePurchaseReceiving: ['ADMIN', 'WAREHOUSE'],
  importPurchase: ['ADMIN', 'WAREHOUSE'],
  sendFinalEstimate: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  generateFinalQuotePdf: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  completeCase: ['ADMIN', 'SALES_MANAGER', 'ACCOUNTING', 'FINANCE'],
  receiveCustomerOrder: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  generateSalesImport: ['ADMIN', 'ACCOUNTING', 'FINANCE', 'SALES_MANAGER'],
  exportSalesExcel: ['ADMIN', 'ACCOUNTING', 'FINANCE', 'SALES_MANAGER'],
  markSalesImported: ['ADMIN', 'ACCOUNTING', 'FINANCE']
};

const MENU_PATHS: Record<RoleCode, string[]> = {
  ADMIN: ['*'],
  SALES: ['/dashboard', '/estimates', '/estimates/new', '/estimates/QF-2025-00568/calculation', '/proofs', '/proofs/PR-2025-00128', '/proofs/PR-2025-00128/receiving', '/final-estimates/QF-2025-00568', '/sales/QF-2025-00568/customer-order', '/sales/QF-2025-00568/import'],
  SALES_MANAGER: ['*'],
  PREPRESS: ['/dashboard', '/proofs', '/proofs/PR-2025-00128', '/proofs/PR-2025-00128/receiving'],
  FACTORY: ['/dashboard', '/production/QF-2025-00568/instruction'],
  WAREHOUSE: ['/dashboard', '/purchases/QF-2025-00568/receiving'],
  ACCOUNTING: ['/dashboard', '/final-estimates/QF-2025-00568', '/sales/QF-2025-00568/customer-order', '/sales/QF-2025-00568/import'],
  FINANCE: ['/dashboard', '/final-estimates/QF-2025-00568', '/sales/QF-2025-00568/customer-order', '/sales/QF-2025-00568/import']
};

export const NO_PERMISSION_TEXT = 'この操作を行う権限がありません';

export function roleOf(user?: PlatformUser): RoleCode {
  return ((user?.roleCode ?? 'ADMIN') as RoleCode) || 'ADMIN';
}

export function currentUser() {
  return loadSession()?.user;
}

export function hasRole(user: PlatformUser | undefined, roles: RoleCode[]) {
  const role = roleOf(user);
  return roles.includes(role) || (role === 'FINANCE' && roles.includes('ACCOUNTING'));
}

export function can(permission: Permission, user = currentUser()) {
  return hasRole(user, PERMISSIONS[permission]);
}

export function canAccessMenu(path: string, user = currentUser()) {
  const allowed = MENU_PATHS[roleOf(user)] ?? MENU_PATHS.ADMIN;
  return allowed.includes('*') || allowed.includes(path);
}

export function PermissionGuard({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  return can(permission) ? <>{children}</> : <>{fallback}</>;
}

export function PermissionButton({ permission, disabled, children, ...props }: ButtonProps & { permission: Permission }) {
  const allowed = can(permission);
  const button = (
    <Button {...props} disabled={disabled || !allowed}>
      {children}
    </Button>
  );
  return allowed ? button : <Tooltip title={NO_PERMISSION_TEXT}><span>{button}</span></Tooltip>;
}
