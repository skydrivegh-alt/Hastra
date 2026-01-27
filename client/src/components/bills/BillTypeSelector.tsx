interface BillTypeSelectorProps {
  onBillTypeSelect: (billType: 'electricity' | 'water' | 'internet' | 'tv') => void;
}

const BillTypeSelector = ({ onBillTypeSelect }: BillTypeSelectorProps) => {
  const billTypes = [
    {
      id: 'electricity' as const,
      name: 'Electricity',
      emoji: '💡',
      color: 'bg-yellow-500',
    },
    {
      id: 'water' as const,
      name: 'Water',
      emoji: '💧',
      color: 'bg-blue-500',
    },
    {
      id: 'internet' as const,
      name: 'Internet',
      emoji: '🌐',
      color: 'bg-green-500',
    },
    {
      id: 'tv' as const,
      name: 'TV',
      emoji: '📺',
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Select Bill Type</h2>
        <p className="text-xl text-gray-600">Choose what you want to pay</p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {billTypes.map((billType) => (
          <button
            key={billType.id}
            onClick={() => onBillTypeSelect(billType.id)}
            className={`h-40 ${billType.color} rounded-3xl flex flex-col items-center justify-center text-white shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 active:scale-95 border-4 border-white/20`}
          >
            <div className="text-7xl mb-3">{billType.emoji}</div>
            <div className="text-3xl font-black">{billType.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default BillTypeSelector;