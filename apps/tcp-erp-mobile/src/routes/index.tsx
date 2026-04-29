import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MobileLayout } from '../layouts/MobileLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { WorkbenchPage } from '../pages/dashboard/WorkbenchPage';
import { EstimateCalculationPage } from '../pages/estimates/EstimateCalculationPage';
import { EstimateCreatePage } from '../pages/estimates/EstimateCreatePage';
import { EstimateListPage } from '../pages/estimates/EstimateListPage';
import { EstimateQuotePreviewPage } from '../pages/estimates/EstimateQuotePreviewPage';
import { FinalEstimateOrderPage } from '../pages/finalEstimates/FinalEstimateOrderPage';
import { ProductionInstructionPage } from '../pages/finalEstimates/ProductionInstructionPage';
import { PurchaseReceivingPage } from '../pages/finalEstimates/PurchaseReceivingPage';
import { CustomerMasterPage } from '../pages/masters/CustomerMasterPage';
import { CostGridTemplateMasterPage } from '../pages/masters/CostGridTemplateMasterPage';
import { FactoryMasterPage } from '../pages/masters/FactoryMasterPage';
import { ProductTypeMasterPage } from '../pages/masters/ProductTypeMasterPage';
import { ProofDetailPage } from '../pages/proofs/ProofDetailPage';
import { ProofListPage } from '../pages/proofs/ProofListPage';
import { ProofReceivingPage } from '../pages/proofs/ProofReceivingPage';
import { CustomerOrderReceivingPage } from '../pages/sales/CustomerOrderReceivingPage';
import { SalesImportPage } from '../pages/sales/SalesImportPage';
import { UserPermissionPage } from '../pages/settings/UserPermissionPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<MobileLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/workbench" element={<WorkbenchPage />} />
          <Route path="/estimates" element={<EstimateListPage />} />
          <Route path="/estimates/new" element={<EstimateCreatePage />} />
          <Route path="/estimates/:id/calculation" element={<EstimateCalculationPage />} />
          <Route path="/estimates/:id/quote-preview" element={<EstimateQuotePreviewPage />} />
          <Route path="/proofs" element={<ProofListPage />} />
          <Route path="/proofs/:id" element={<ProofDetailPage />} />
          <Route path="/proofs/:id/receiving" element={<ProofReceivingPage />} />
          <Route path="/final-estimates/:id" element={<FinalEstimateOrderPage />} />
          <Route path="/production/:id/instruction" element={<ProductionInstructionPage />} />
          <Route path="/purchases/:id/receiving" element={<PurchaseReceivingPage />} />
          <Route path="/sales/:id/customer-order" element={<CustomerOrderReceivingPage />} />
          <Route path="/sales/:id/import" element={<SalesImportPage />} />
          <Route path="/masters/customers" element={<CustomerMasterPage />} />
          <Route path="/masters/cost-grid-templates" element={<CostGridTemplateMasterPage />} />
          <Route path="/masters/product-types" element={<ProductTypeMasterPage />} />
          <Route path="/masters/factories" element={<FactoryMasterPage />} />
          <Route path="/settings/users" element={<UserPermissionPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
