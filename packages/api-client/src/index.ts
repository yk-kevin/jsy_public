import type { CaseSummary, QuoteInstruction } from '@tcp/shared';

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

const jsonHeaders = { 'content-type': 'application/json' };

export class TcpApiClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? '';
    this.fetcher = options.fetcher ?? fetch;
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

  async createQuoteInstruction(input: CreateQuoteInstructionInput): Promise<QuoteInstruction> {
    return this.request('/api/quote/v1/instructions', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(input)
    });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await this.fetcher(`${this.baseUrl}${path}`, init);
    if (!response.ok) {
      throw new Error(`TCP API request failed: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }
}
