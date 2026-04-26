import type {
  ArtworkData,
  CaseStatus,
  CaseSummary,
  CostCalculation,
  ProofAsset,
  ProofConfirmation,
  ProofConfirmationDecision,
  ProofRequest,
  QuoteConfirmation,
  QuoteConfirmationDecision,
  QuoteDocument,
  QuoteInstruction
} from '@tcp/shared';

export type ApiClientOptions = {
  baseUrl?: string;
  fetcher?: typeof fetch;
};

export type CreateCaseInput = {
  customerId?: number;
  customerName: string;
  salesUserId?: number;
  productName: string;
  productCategory?: string;
  expectedQuantity?: number;
  expectedDeliveryDate?: string;
};

export type CreateQuoteInstructionInput = {
  caseId: number;
  requestedBy?: number;
  productName: string;
  expectedQuantity: number;
  remark?: string;
};

export type TransitionCaseInput = {
  actorUserId?: number;
  targetStatus: CaseStatus;
  reason?: string;
  relatedDocumentType?: string;
  relatedDocumentId?: string;
  remark?: string;
};

export type CreateCostCalculationInput = {
  caseId: number;
  quoteInstructionId: number;
  quantityTier: number;
  salesUnitPrice: number;
  costTotal: number;
};

export type CreateQuoteDocumentInput = {
  caseId: number;
  costCalculationId: number;
  customerName: string;
  productName?: string;
  specSummary?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  remark?: string;
  approvedLowMargin?: boolean;
};

export type RespondQuoteConfirmationInput = {
  decision: Exclude<QuoteConfirmationDecision, 'PENDING'>;
  comment?: string;
};

export type CreateArtworkDataInput = {
  caseId: number;
  productName: string;
  designCount?: number;
  expectedQuantity?: number;
  artworkDataUrl: string;
  proofColorNotes?: string;
  proofQuantityNotes?: string;
  deliveryScheduleNotes?: string;
  customerComment?: string;
  registeredBy?: number;
};

export type CreateProofRequestInput = {
  caseId: number;
  artworkDataId: number;
  managementNo?: string;
  requestDate?: string;
  requestedBy?: number;
  assigneeName?: string;
  productName: string;
  partSizesText?: string;
  designCount?: number;
  plannedDeliveryDate?: string;
  plannedQuantity?: string;
  directShipFlag?: boolean;
  patternOutputFlag?: boolean;
  machineMode?: string;
  colorSettingNotes?: string;
  proofArrivalDesiredAt?: string;
  requiredQuantity?: string;
  accessoriesNotes?: string;
  proofSpecNotes?: string;
  shippingAddressNotes?: string;
  remark?: string;
};

export type CreateProofAssetInput = {
  caseId: number;
  proofRequestId: number;
  versionNo: number;
  proofPdfUrl: string;
  proofDataUrl?: string;
  remark?: string;
  uploadedBy?: number;
};

export type RespondProofConfirmationInput = {
  decision: Exclude<ProofConfirmationDecision, 'PENDING'>;
  comment?: string;
};

const jsonHeaders = { 'content-type': 'application/json' };

export class TcpApiClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? '';
    this.fetcher = options.fetcher ?? globalThis.fetch.bind(globalThis);
  }

  async listCases(): Promise<CaseSummary[]> {
    return this.request('/api/core/v1/cases');
  }

  async createCase(input: CreateCaseInput): Promise<CaseSummary> {
    return this.request('/api/core/v1/cases', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getCase(caseId: number): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}`);
  }

  async transitionCase(caseId: number, input: TransitionCaseInput): Promise<CaseSummary> {
    return this.request(`/api/core/v1/cases/${caseId}/transitions`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteInstructions(caseId: number): Promise<QuoteInstruction[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/instructions`);
  }

  async createQuoteInstruction(input: CreateQuoteInstructionInput): Promise<QuoteInstruction> {
    return this.request('/api/quote/v1/instructions', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listCostCalculations(caseId: number): Promise<CostCalculation[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/cost-calculations`);
  }

  async createCostCalculation(input: CreateCostCalculationInput): Promise<CostCalculation> {
    return this.request('/api/quote/v1/cost-calculations', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listQuoteDocuments(caseId: number): Promise<QuoteDocument[]> {
    return this.request(`/api/quote/v1/cases/${caseId}/quote-documents`);
  }

  async createQuoteDocument(input: CreateQuoteDocumentInput): Promise<QuoteDocument> {
    return this.request('/api/quote/v1/quote-documents', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getQuoteConfirmation(token: string): Promise<QuoteConfirmation> {
    return this.request(`/api/quote/v1/customer-confirmations/${token}`);
  }

  async respondQuoteConfirmation(
    token: string,
    input: RespondQuoteConfirmationInput
  ): Promise<QuoteConfirmation> {
    return this.request(`/api/quote/v1/customer-confirmations/${token}/responses`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listArtworkData(caseId: number): Promise<ArtworkData[]> {
    return this.request(`/api/production/v1/cases/${caseId}/artwork-data`);
  }

  async createArtworkData(input: CreateArtworkDataInput): Promise<ArtworkData> {
    return this.request('/api/production/v1/artwork-data', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProofRequests(caseId: number): Promise<ProofRequest[]> {
    return this.request(`/api/production/v1/cases/${caseId}/proof-requests`);
  }

  async createProofRequest(input: CreateProofRequestInput): Promise<ProofRequest> {
    return this.request('/api/production/v1/proof-requests', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async listProofAssets(caseId: number): Promise<ProofAsset[]> {
    return this.request(`/api/production/v1/cases/${caseId}/proof-assets`);
  }

  async createProofAsset(input: CreateProofAssetInput): Promise<ProofAsset> {
    return this.request('/api/production/v1/proof-assets', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  async getProofConfirmation(token: string): Promise<ProofConfirmation> {
    return this.request(`/api/production/v1/proof-confirmations/${token}`);
  }

  async respondProofConfirmation(
    token: string,
    input: RespondProofConfirmationInput
  ): Promise<ProofConfirmation> {
    return this.request(`/api/production/v1/proof-confirmations/${token}/responses`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, init);
    if (!response.ok) {
      let message = `TCP API request failed: ${response.status}`;
      try {
        const body = (await response.json()) as { message?: string };
        message = body.message ?? message;
      } catch {
        // Keep the generic status message when the response is not JSON.
      }
      throw new Error(message);
    }
    return response.json() as Promise<T>;
  }
}
