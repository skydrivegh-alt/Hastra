import { useQuery } from '@tanstack/react-query';

export interface ExchangeRate {
  usd: number;
  ghs: number;
  timestamp: string;
}

export interface ConversionResult {
  usdAmount: number;
  ghsAmount: number;
  rate: number;
  timestamp: string;
}

// Fetch exchange rate from API
async function fetchExchangeRate(): Promise<ExchangeRate> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/exchange-rate`);

  if (!response.ok) {
    throw new Error('Failed to fetch exchange rate');
  }

  return response.json();
}

// Convert USD to GHS
export async function convertUsdToGhs(usdAmount: number): Promise<ConversionResult> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/exchange-rate/convert`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ usdAmount }),
  });

  if (!response.ok) {
    throw new Error('Failed to convert currency');
  }

  return response.json();
}

// React Query hook for exchange rate
export function useExchangeRate() {
  return useQuery({
    queryKey: ['exchange-rate'],
    queryFn: fetchExchangeRate,
    refetchInterval: 30 * 60 * 1000, // Refetch every 30 minutes
    staleTime: 15 * 60 * 1000, // Consider data stale after 15 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

// Utility function to format currency
export function formatCurrency(amount: number, currency: 'USD' | 'GHS'): string {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency === 'USD' ? 'USD' : 'GHS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  // For GHS, replace USD symbol with ₵
  if (currency === 'GHS') {
    return formatter.format(amount).replace('$', '₵');
  }

  return formatter.format(amount);
}

// Calculate GHS equivalent from USD amount and rate
export function calculateGhsEquivalent(usdAmount: number, rate: number): number {
  return Math.round((usdAmount * rate) * 100) / 100;
}

// Get rate from exchange rate data
export function getRateFromExchangeRate(exchangeRate: ExchangeRate | undefined): number {
  return exchangeRate?.ghs || 0;
}