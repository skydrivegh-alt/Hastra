interface NetworkSelectorProps {
  onNetworkSelect: (network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel') => void;
}

const NetworkSelector = ({ onNetworkSelect }: NetworkSelectorProps) => {
  const networks = [
    {
      id: 'mtn' as const,
      name: 'MTN',
      color: 'bg-yellow-500',
      logo: '📱',
    },
    {
      id: 'vodafone' as const,
      name: 'Vodafone',
      color: 'bg-red-500',
      logo: '📞',
    },
    {
      id: 'airteltigo' as const,
      name: 'AirtelTigo',
      color: 'bg-blue-500',
      logo: '📶',
    },
    {
      id: 'telecel' as const,
      name: 'Telecel',
      color: 'bg-green-500',
      logo: '📱',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Choose Network</h2>
        <p className="text-xl text-gray-600">Tap your network provider</p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {networks.map((network) => (
          <button
            key={network.id}
            onClick={() => onNetworkSelect(network.id)}
            className={`h-40 ${network.color} rounded-3xl flex flex-col items-center justify-center text-white shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 active:scale-95 border-4 border-white/20`}
          >
            <div className="text-7xl mb-3">{network.logo}</div>
            <div className="text-3xl font-black">{network.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default NetworkSelector;