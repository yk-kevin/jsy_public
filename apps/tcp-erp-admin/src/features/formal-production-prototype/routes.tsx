import { Route } from 'react-router-dom';
import {
  CaseFlowPrototypePage,
  CorrectionPrototypePage,
  CustomerDeliveryRequirementsPrototypePage,
  DownplatePrototypePage,
  FactoryCorrectionPrototypePage,
  FactoryPackagePrototypePage,
  FactoryShipmentPrototypePage,
  FinalEstimatePrototypePage,
  ProductionPackagePrototypePage,
  PurchaseOrderPrototypePage,
  QuoteHistoryPrototypePage,
  ReceivingPrototypePage,
  SalesExportPrototypePage,
  SamplesPrototypePage
} from './pages/PrototypePages';

export const formalProductionPrototypeRouteElements = (
  <>
    <Route path="/prototype/formal-production/cases/:caseId" element={<CaseFlowPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/quote-history" element={<QuoteHistoryPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/correction" element={<CorrectionPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/factory-correction" element={<FactoryCorrectionPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/samples" element={<SamplesPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/downplate" element={<DownplatePrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/production-package" element={<ProductionPackagePrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/factory-package" element={<FactoryPackagePrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/factory-shipment" element={<FactoryShipmentPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/receiving" element={<ReceivingPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/purchase-order" element={<PurchaseOrderPrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/final-estimate" element={<FinalEstimatePrototypePage />} />
    <Route path="/prototype/formal-production/cases/:caseId/sales-export" element={<SalesExportPrototypePage />} />
    <Route path="/prototype/formal-production/customer-delivery-requirements" element={<CustomerDeliveryRequirementsPrototypePage />} />
  </>
);
