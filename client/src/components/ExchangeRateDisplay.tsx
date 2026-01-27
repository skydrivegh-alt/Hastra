import { useExchangeRate, formatCurrency, getRateFromExchangeRate } from '../lib/exchangeRate';

const ExchangeRateDisplay = () => {
  const { data: exchangeRate, isLoading, error } = useExchangeRate();

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-6 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <div className="text-red-600 text-sm">
          Unable to load exchange rate
        </div>
      </div>
    );
  }

  const rate = getRateFromExchangeRate(exchangeRate);

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <div className="text-sm text-gray-600 mb-1">Current Exchange Rate</div>
      <div className="text-lg font-semibold">
        {formatCurrency(1, 'USD')} = {formatCurrency(rate, 'GHS')}
      </div>
      <div className="text-xs text-gray-500 mt-1">
        Updated: {exchangeRate ? new Date(exchangeRate.timestamp).toLocaleTimeString() : 'Unknown'}
      </div>
    </div>
  );
};

export default ExchangeRateDisplay;