interface ExchangeRateData {
  rate: number;
  lastUpdated: Date;
}

let cachedRate: ExchangeRateData | null = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

export async function getUsdToGhsRate(): Promise<ExchangeRateData> {
  // Return cached rate if it's still fresh
  if (cachedRate && (Date.now() - cachedRate.lastUpdated.getTime()) < CACHE_DURATION) {
    return cachedRate;
  }

  try {
    // Fetch from exchangerate-api.com
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');

    if (!response.ok) {
      throw new Error(`Exchange rate API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.rates || !data.rates.GHS) {
      throw new Error('Invalid exchange rate API response');
    }

    const rate = data.rates.GHS;
    const lastUpdated = new Date();

    // Cache the result
    cachedRate = { rate, lastUpdated };

    return cachedRate;
  } catch (error) {
    console.error('Exchange rate fetch error:', error);

    // Return cached rate if available, even if stale
    if (cachedRate) {
      console.warn('Using stale exchange rate due to API error');
      return cachedRate;
    }

    // Fallback rate if no cache available
    const fallbackRate = 12.5; // Common USD to GHS rate
    console.warn(`Using fallback exchange rate: ${fallbackRate}`);
    return {
      rate: fallbackRate,
      lastUpdated: new Date(),
    };
  }
}

export function convertUsdToGhs(usdAmount: number): number {
  // This function will be used after getting the rate
  // For now, return the amount as-is (will be used with actual rate)
  return usdAmount;
}

// Helper function to convert USD to GHS with current rate
export async function convertUsdToGhsWithRate(usdAmount: number): Promise<number> {
  const { rate } = await getUsdToGhsRate();
  const ghsAmount = usdAmount * rate;
  return Math.round(ghsAmount * 100) / 100; // Round to 2 decimal places
}