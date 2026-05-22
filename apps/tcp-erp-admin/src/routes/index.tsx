import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { EstimateCalculationPage } from '../pages/estimates/EstimateCalculationPage';
import { EstimateCreatePage } from '../pages/estimates/EstimateCreatePage';
import { EstimateEditPage } from '../pages/estimates/EstimateEditPage';
import { EstimateListPage } from '../pages/estimates/EstimateListPage';
import { EstimateQuoteDocumentPage, EstimateQuotePreviewPage } from '../pages/estimates/EstimateQuotePreviewPage';
import { FinanceOrderIssuePage } from '../pages/finance/FinanceOrderIssuePage';
import { DeliveryPreparationPage } from '../pages/finalEstimates/DeliveryPreparationPage';
import { ProductionInstructionPage } from '../pages/finalEstimates/ProductionInstructionPage';
import { CustomerDetailPage } from '../pages/masters/CustomerDetailPage';
import { CustomerMasterPage } from '../pages/masters/CustomerMasterPage';
import { CostGridTemplateDetailPage, CostGridTemplateMasterPage } from '../pages/masters/CostGridTemplateMasterPage';
import { DropdownOptionMasterPage } from '../pages/masters/DropdownOptionMasterPage';
import { FactoryMasterPage } from '../pages/masters/FactoryMasterPage';
import { PartMaterialDetailPage, PartMaterialMasterPage } from '../pages/masters/PartMaterialMasterPage';
import { ProductMasterPage } from '../pages/masters/ProductMasterPage';
import { ProductTypeMasterPage } from '../pages/masters/ProductTypeMasterPage';
import { SpecTemplateMasterPage } from '../pages/masters/SpecTemplateMasterPage';
import { ProductionPurchaseListPage } from '../pages/production/ProductionPurchaseListPage';
import { ProofRequestTemplateDetailPage, ProofRequestTemplateMasterPage } from '../pages/masters/ProofRequestTemplateMasterPage';
import { ProofDetailPage } from '../pages/proofs/ProofDetailPage';
import { ProofFactoryPage } from '../pages/proofs/ProofFactoryPage';
import { ProofListPage } from '../pages/proofs/ProofListPage';
import { ProofPrepressPage } from '../pages/proofs/ProofPrepressPage';
import { ProofReceivingPage } from '../pages/proofs/ProofReceivingPage';
import { UserPermissionPage } from '../pages/settings/UserPermissionPage';
import { WorkflowCaseListPage } from '../pages/WorkflowCaseListPage';
import { formalProductionPrototypeRouteElements } from '../features/formal-production-prototype/routes';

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
          <Route path="/proofs/:id/prepress" element={<ProofPrepressPage />} />
          <Route path="/proofs/:id/factory" element={<ProofFactoryPage />} />
          <Route path="/proofs/:id/receiving" element={<ProofReceivingPage />} />
          <Route path="/production/:id/instruction" element={<ProductionInstructionPage />} />
          <Route path="/production/:id/delivery-preparation" element={<DeliveryPreparationPage />} />
          <Route path="/production/instructions" element={<ProductionPurchaseListPage />} />
          <Route path="/finance/:id/sales-posting" element={<FinanceOrderIssuePage />} />
          <Route path="/finance/sales-postings" element={<WorkflowCaseListPage title="売上計上・入金確認" breadcrumbParent="売上・入金管理" statusGroup="customerOrderPending" routeForCase={(caseNo) => `/finance/${encodeURIComponent(caseNo)}/sales-posting`} />} />
          <Route path="/masters/customers" element={<CustomerMasterPage />} />
          <Route path="/masters/customers/new" element={<CustomerDetailPage />} />
          <Route path="/masters/customers/:customerId" element={<CustomerDetailPage />} />
          <Route path="/masters/products" element={<ProductMasterPage />} />
          <Route path="/masters/spec-templates" element={<SpecTemplateMasterPage />} />
          <Route path="/masters/cost-grid-templates" element={<CostGridTemplateMasterPage />} />
          <Route path="/masters/cost-grid-templates/:templateVersionId" element={<CostGridTemplateDetailPage />} />
          <Route path="/masters/parts-materials" element={<PartMaterialMasterPage />} />
          <Route path="/masters/parts-materials/new" element={<PartMaterialDetailPage />} />
          <Route path="/masters/parts-materials/:partId" element={<PartMaterialDetailPage />} />
          <Route path="/masters/product-types" element={<ProductTypeMasterPage />} />
          <Route path="/masters/proof-request-templates" element={<ProofRequestTemplateMasterPage />} />
          <Route path="/masters/proof-request-templates/:templateId" element={<ProofRequestTemplateDetailPage />} />
          <Route path="/masters/factories" element={<FactoryMasterPage />} />
          <Route path="/masters/dropdown-options" element={<DropdownOptionMasterPage />} />
          <Route path="/settings/users" element={<UserPermissionPage />} />
          {formalProductionPrototypeRouteElements}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
