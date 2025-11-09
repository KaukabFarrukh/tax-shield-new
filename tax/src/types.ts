// tax/src/types.ts
export interface Zone { id: string; color: string; }

export type AlertLevel = 'HIGH' | 'MED' | 'LOW';
export interface AlertItem {
  id: string;
  title: string;
  detail: string;
  level: AlertLevel;
  time: string;
  acknowledged: boolean;
}

export type Currency = 'SEK' | 'USD' | 'EUR';
export type Category =
  | 'Transport'
  | 'Education'
  | 'Home Office'
  | 'Health'
  | 'Meals'
  | 'Other';

export interface Expense {
  id: string;
  amount: number;
  date: string;
  category: Category;
  note?: string;
  receiptUri?: string;
}

export interface UserProfile {
  name?: string;
  region?: 'SE' | 'US' | 'EU';
  currency: Currency;
  annualSavingsTarget: number;
  demoMode?: boolean;
}
