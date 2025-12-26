export interface NaicsCode {
  code: string;
  desc: string;
}

export interface Address {
  line1: string;
  city: string;
  region: string;
  postalCode: string;
  countryCode: string;
}

export interface InitialUser {
  firstName: string;
  lastName: string;
  birthDate: string;
  nationalId: string;
  countryOfIssue: string;
  email: string;
  address: Address;
  ipAddress: string;
  isTermsOfServiceAccepted: boolean;
  walletAddress: string;
}

export interface Entity {
  name: string;
  description: string;
  industry: string;
  registrationNumber: string;
  taxId: string;
  website: string;
}

export interface Representative {
  firstName: string;
  lastName: string;
  birthDate: string;
  nationalId: string;
  countryOfIssue: string;
  email: string;
  address: Address;
}

export interface UltimateBeneficialOwner {
  firstName: string;
  lastName: string;
  birthDate: string;
  nationalId: string;
  countryOfIssue: string;
  email: string;
  address: Address;
}

export interface CompanyApplicationData {
  initialUser: InitialUser;
  name: string;
  address: Address;
  entity: Entity;
  representatives: Representative[];
  ultimateBeneficialOwners: UltimateBeneficialOwner[];
  sourceKey: string;
}

export interface BalanceResult {
  address: string;
  balanceWei: string;
  balanceEth: string;
}

export interface SignedMessageResult {
  message: string;
  signature: string;
}

export interface TransactionResult {
  from: string;
  to: string;
  txHash: string;
}

export interface ApiResponse<T> {
  status_code: number;
  data: T;
}
