// src/store.ts
import { create, StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Expense, Category, UserProfile } from './types';

const defaultProfile: UserProfile = {
  currency: 'SEK',
  annualSavingsTarget: 12000,
  region: 'SE',
  demoMode: true,
};

const seed = (): Expense[] => {
  const iso = (d: Date) => d.toISOString();
  const t = new Date();
  return [
    { id: 'e1', amount: 45, date: iso(t), category: 'Transport', note: 'Train to client' },
    { id: 'e2', amount: 120, date: iso(t), category: 'Home Office', note: 'Ergonomic chair' },
    { id: 'e3', amount: 19, date: iso(t), category: 'Meals', note: 'Client lunch' },
    { id: 'e4', amount: 60, date: iso(t), category: 'Education', note: 'Online course' },
  ];
};

type ByCategory = Partial<Record<Category, number>>;

type Store = {
  profile: UserProfile;
  expenses: Expense[];
  deductibleRate: number;
  setProfile: (patch: Partial<UserProfile>) => void;
  addExpense: (e: Omit<Expense, 'id'>) => void;
  removeExpense: (id: string) => void;
  clearExpenses: () => void;
  getMonthStats: () => {
    monthTotal: number;
    savingsEstimate: number;
    progress: number;
    byCategory: ByCategory;
  };
};

// Typed state creator so `set` / `get` aren’t implicit any.
const storeCreator: StateCreator<
  Store,
  [],                                  // no custom middlewares before persist
  [['zustand/persist', unknown]]        // persist middleware
> = (set, get) => ({
  profile: defaultProfile,
  expenses: seed(),
  deductibleRate: 0.25,

  setProfile: (patch) =>
    set((s) => ({ profile: { ...s.profile, ...patch } })),

  addExpense: (e) =>
    set((s) => ({
      expenses: [{ id: Math.random().toString(36).slice(2), ...e }, ...s.expenses],
    })),

  removeExpense: (id) =>
    set((s) => ({ expenses: s.expenses.filter((x) => x.id !== id) })),

  clearExpenses: () => set({ expenses: [] }),

  getMonthStats: () => {
    const s = get();
    const now = new Date();
    const thisMonth = s.expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const monthTotal = thisMonth.reduce((a, b) => a + b.amount, 0);
    const byCategory = thisMonth.reduce<ByCategory>((acc, cur) => {
      acc[cur.category] = (acc[cur.category] ?? 0) + cur.amount;
      return acc;
    }, {});

    const savingsEstimate = monthTotal * s.deductibleRate;
    const progress = Math.min(
      (savingsEstimate || 0) / (s.profile.annualSavingsTarget || 1),
      1
    );

    return { monthTotal, savingsEstimate, progress, byCategory };
  },
});

export const useStore = create<Store>()(
  persist(storeCreator, {
    name: 'tax-shield-store',
    storage: createJSONStorage(() => AsyncStorage),
  })
);
