import type { ButtonProps } from 'antd';
import { Button, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import type { PlatformUser } from '@tcp/api-client';
import { loadSession } from '../services/platformClient';

export type RoleCode = 'ADMIN' | 'SALES' | 'SALES_MANAGER' | 'PREPRESS' | 'FACTORY' | 'FINANCE' | 'ACCOUNTING';
export type Permission =
  | 'viewSensitiveCosts'
  | 'viewCostGridTemplates'
  | 'publishCostGridTemplates'
  | 'generateEstimateQuote'
  | 'submitEstimateQuote'
  | 'sendProofPrepress'
  | 'returnProofSales'
  | 'shareProofFactory'
  | 'registerSampleFeedback'
  | 'createProductionInstruction'
  | 'sendFactoryInstruction'
  | 'advanceProductionStatus'
  | 'savePurchaseReceiving'
  | 'importPurchase'
  | 'sendFinalEstimate'
  | 'completeCase'
  | 'receiveCustomerOrder'
  | 'generateSalesImport'
  | 'exportSalesExcel'
  | 'markSalesImported';

const PERMISSIONS: Record<Permission, RoleCode[]> = {
  viewSensitiveCosts: ['ADMIN', 'SALES_MANAGER'],
  viewCostGridTemplates: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  publishCostGridTemplates: ['ADMIN', 'SALES_MANAGER'],
  generateEstimateQuote: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  submitEstimateQuote: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  sendProofPrepress: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  returnProofSales: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  shareProofFactory: ['ADMIN', 'PREPRESS', 'SALES_MANAGER'],
  registerSampleFeedback: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  createProductionInstruction: ['ADMIN', 'SALES_MANAGER'],
  sendFactoryInstruction: ['ADMIN', 'SALES_MANAGER'],
  advanceProductionStatus: ['ADMIN', 'FACTORY'],
  savePurchaseReceiving: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  importPurchase: ['ADMIN'],
  sendFinalEstimate: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  completeCase: ['ADMIN', 'SALES_MANAGER'],
  receiveCustomerOrder: ['ADMIN', 'SALES', 'SALES_MANAGER'],
  generateSalesImport: ['ADMIN', 'SALES_MANAGER'],
  exportSalesExcel: ['ADMIN', 'SALES_MANAGER'],
  markSalesImported: ['ADMIN']
};

const MENU_PATHS: Record<RoleCode, string[]> = {
  ADMIN: ['*'],
  SALES: [
    '/dashboard',
    '/estimates',
    '/estimates/new',
    '/proofs',
    '/production/instructions',
    '/finance/sales-postings',
    '/masters/customers',
    '/masters/products',
    '/masters/spec-templates',
    '/masters/cost-grid-templates',
    '/masters/proof-request-templates'
  ],
  SALES_MANAGER: ['*'],
  PREPRESS: ['/dashboard', '/proofs', '/masters/parts-materials'],
  FACTORY: ['/dashboard', '/proofs', '/production/instructions'],
  FINANCE: ['/dashboard', '/finance/sales-postings'],
  ACCOUNTING: ['/dashboard', '/finance/sales-postings']
};

export const NO_PERMISSION_TEXT = 'このアクションを行う権限がありません';

export function roleOf(user?: PlatformUser): RoleCode {
  return ((user?.roleCode ?? 'ADMIN') as RoleCode) || 'ADMIN';
}

export function currentUser() {
  return loadSession()?.user;
}

export function hasRole(user: PlatformUser | undefined, roles: RoleCode[]) {
  const role = roleOf(user);
  return roles.includes(role);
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
