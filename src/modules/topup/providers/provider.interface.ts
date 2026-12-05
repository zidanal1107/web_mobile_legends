export interface ValidateAccountResult {
  valid: boolean;
  nickname?: string;
}

export interface ExecuteTopupParams {
  referenceId: string;
  providerCode: string;
  playerId: string;
  serverId?: string | null;
}

export interface ExecuteTopupResult {
  providerRef?: string;
  status: 'processing' | 'success' | 'failed';
  rawResponse: Record<string, unknown>;
}

export interface TopupProviderAdapter {
  validateAccount(
    gameCode: string,
    playerId: string,
    serverId?: string
  ): Promise<ValidateAccountResult>;
  executeTopup(params: ExecuteTopupParams): Promise<ExecuteTopupResult>;
}