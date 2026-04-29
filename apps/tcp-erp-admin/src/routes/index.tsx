import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { EstimateCalculationPage } from '../pages/estimates/EstimateCalculationPage';
import { EstimateCreatePage } from '../pages/estimates/EstimateCreatePage';
import { EstimateEditPage } from '../pages/estimates/EstimateEditPage';
import { EstimateListPage } from '../pages/estimates/EstimateListPage';
import { EstimateQuoteDocumentPage, EstimateQuotePreviewPage } from '../pages/estimates/EstimateQuotePreviewPage';
import { FinalEstimateOrderPage } from '../pages/finalEstimates/FinalEstimateOrderPage';
import { ProductionInstructionPage } from '../pages/finalEstimates/ProductionInstructionPage';
import { PurchaseReceivingPage } from '../pages/finalEstimates/PurchaseReceivingPage';
import { CustomerMasterPage } from '../pages/masters/CustomerMasterPage';
import { CostGridTemplateDetailPage, CostGridTemplateMasterPage } from '../pages/masters/CostGridTemplateMasterPage';
import { FactoryMasterPage } from '../pages/masters/FactoryMasterPage';
import { PartMaterialMasterPage } from '../pages/masters/PartMaterialMasterPage';
import { ProductTypeMasterPage } from '../pages/masters/ProductTypeMasterPage';
import { SupplierPriceMasterPage } from '../pages/masters/SupplierPriceMasterPage';
import { ProofDetailPage } from '../pages/proofs/ProofDetailPage';
import { ProofListPage } from '../pages/proofs/ProofListPage';
import { ProofReceivingPage } from '../pages/proofs/ProofReceivingPage';
import { CustomerOrderReceivingPage } from '../pages/sales/CustomerOrderReceivingPage';
import { SalesImportPage } from '../pages/sales/SalesImportPage';
import { UserPermissionPage } from '../pages/settings/UserPermissionPage';
import { WorkflowCaseListPage } from '../pages/WorkflowCaseListPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/estimates" element={<EstimateListPage />} />
          <Route path="/estimates/new" element={<EstimateCreatePage />} />
          <Route path="/estimates/:id/edit" element={<EstimateEditPage />} />
          <Route path="/estimates/:id/calculation" element={<EstimateCalculationPage />} />
          <Route path="/estimates/:id/quote-preview" element={<EstimateQuotePreviewPage />} />
          <Route path="/estimates/:id/quote-document" element={<EstimateQuoteDocumentPage />} />
          <Route path="/proofs" element={<ProofListPage />} />
          <Route path="/proofs/:id" element={<ProofDetailPage />} />
          <Route path="/proofs/:id/receiving" element={<ProofReceivingPage />} />
          <Route path="/final-estimates/:id" element={<FinalEstimateOrderPage />} />
          <Route path="/final-estimates" element={<WorkflowCaseListPage title="最終見積・受注" routeForCase={(caseNo) => `/final-estimates/${encodeURIComponent(caseNo)}`} />} />
          <Route path="/production/:id/instruction" element={<ProductionInstructionPage />} />
          <Route path="/production/instructions" element={<WorkflowCaseListPage title="下版・生産連絡" routeForCase={(caseNo) => `/production/${encodeURIComponent(caseNo)}/instruction`} />} />
          <Route path="/purchases/:id/receiving" element={<PurchaseReceivingPage />} />
          <Route path="/purchases/receivings" element={<WorkflowCaseListPage title="仕入れ・入荷" routeForCase={(caseNo) => `/purchases/${encodeURIComponent(caseNo)}/receiving`} />} />
          <Route path="/sales/:id/customer-order" element={<CustomerOrderReceivingPage />} />
          <Route path="/sales/customer-orders" element={<WorkflowCaseListPage title="顧客発注書受領" routeForCase={(caseNo) => `/sales/${encodeURIComponent(caseNo)}/customer-order`} />} />
          <Route path="/sales/:id/import" element={<SalesImportPage />} />
          <Route path="/sales/imports" element={<WorkflowCaseListPage title="売上データ取込" routeForCase={(caseNo) => `/sales/${encodeURIComponent(caseNo)}/import`} />} />
          <Route path="/masters/customers" element={<CustomerMasterPage />} />
          <Route path="/masters/cost-grid-templates" element={<CostGridTemplateMasterPage />} />
          <Route path="/masters/cost-grid-templates/:templateVersionId" element={<CostGridTemplateDetailPage />} />
          <Route path="/masters/parts-materials" element={<PartMaterialMasterPage />} />
          <Route path="/masters/supplier-prices" element={<SupplierPriceMasterPage />} />
          <Route path="/masters/product-types" element={<ProductTypeMasterPage />} />
          <Route path="/masters/factories" element={<FactoryMasterPage />} />
          <Route path="/settings/users" element={<UserPermissionPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
