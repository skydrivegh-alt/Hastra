interface AmountButtonsProps {
  amounts: number[];
  selectedAmount: number;
  onAmountSelect: (amount: number) => void;
}

const AmountButtons = ({ amounts, selectedAmount, onAmountSelect }: AmountButtonsProps) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-3xl font-bold text-gray-800 mb-2">Quick Amounts</h3>
        <p className="text-2xl text-gray-600">Tap to select your amount</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {amounts.map((amount) => (
          <button
            key={amount}
            onClick={() => onAmountSelect(amount)}
            className={`h-24 rounded-3xl border-4 transition-all duration-300 transform hover:scale-105 active:scale-95 ${
              selectedAmount === amount
                ? 'bg-green-600 border-green-600 text-white shadow-2xl'
                : 'bg-white border-gray-300 text-gray-800 hover:border-green-400 shadow-lg'
            } flex items-center justify-center`}
          >
            <div className="text-center">
              <div className={`text-4xl font-black ${selectedAmount === amount ? 'text-white' : 'text-gray-800'}`}>
                ₵{amount}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Custom amount option */}
      <div className="text-center">
        <button
          onClick={() => onAmountSelect(-1)} // -1 means show custom input
          className={`py-4 px-8 rounded-2xl text-2xl font-bold transition-colors ${
            selectedAmount === -1
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
          }`}
        >
          Other Amount
        </button>
      </div>
    </div>
  );
};

export default AmountButtons;