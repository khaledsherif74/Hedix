import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

// Phase 10d: finance.
export const financeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFinanceDashboard: build.query({
      query: (params) => ({ url: '/finance/dashboard', params }),
      transformResponse: unwrap,
      providesTags: ['Finance'],
    }),
    getPnl: build.query({
      query: (params) => ({ url: '/finance/pnl', params }),
      transformResponse: unwrap,
      providesTags: ['Finance'],
    }),
    getCashflow: build.query({
      query: (params) => ({ url: '/finance/cashflow', params }),
      transformResponse: unwrap,
      providesTags: ['Finance'],
    }),
    getBalances: build.query({
      query: (params) => ({ url: '/finance/balances', params }),
      transformResponse: unwrap,
      providesTags: ['Finance'],
    }),
    listExpenses: build.query({
      query: (params) => ({ url: '/finance/expenses', params }),
      transformResponse: unwrap,
      providesTags: ['Expense'],
    }),
    createExpense: build.mutation({
      query: (body) => ({ url: '/finance/expenses', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Expense', 'Finance'],
    }),
    updateExpense: build.mutation({
      query: ({ id, ...body }) => ({ url: `/finance/expenses/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Expense', 'Finance'],
    }),
    listLocks: build.query({
      query: () => ({ url: '/finance/locks' }),
      transformResponse: unwrap,
      providesTags: ['FinanceLock'],
    }),
    lockMonth: build.mutation({
      query: (month) => ({ url: '/finance/locks', method: 'POST', body: { month } }),
      invalidatesTags: ['FinanceLock', 'Finance'],
    }),
    unlockMonth: build.mutation({
      query: (month) => ({ url: `/finance/locks/${month}`, method: 'DELETE' }),
      invalidatesTags: ['FinanceLock', 'Finance'],
    }),
    listFees: build.query({
      query: () => ({ url: '/finance/fees' }),
      transformResponse: unwrap,
      providesTags: ['FinanceFee'],
    }),
    setFee: build.mutation({
      query: (body) => ({ url: '/finance/fees', method: 'PUT', body }),
      invalidatesTags: ['FinanceFee'],
    }),
  }),
});

export const {
  useGetFinanceDashboardQuery,
  useGetPnlQuery,
  useGetCashflowQuery,
  useGetBalancesQuery,
  useListExpensesQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useListLocksQuery,
  useLockMonthMutation,
  useUnlockMonthMutation,
  useListFeesQuery,
  useSetFeeMutation,
} = financeApi;
