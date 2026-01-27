import { useLocation } from 'wouter';
import { formatCurrency } from '../../lib/exchangeRate';

interface RecipientCardProps {
  recipient: {
    phone: string;
    name: string;
    totalAmount: number;
    lastTransferDate: Date;
  };
}

const RecipientCard = ({ recipient }: RecipientCardProps) => {
  const [, navigate] = useLocation();

  const handleSendAgain = () => {
    // Pre-fill the send money form with this recipient
    navigate(`/diaspora/send?phone=${recipient.phone}&name=${encodeURIComponent(recipient.name)}`);
  };

  return (
    <div className="flex-shrink-0 w-24 bg-white rounded-xl shadow-sm p-4 text-center hover:shadow-lg transition-all duration-200 cursor-pointer border border-gray-100">
      <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-white shadow-sm">
        <span className="text-sm">🇬🇭</span>
      </div>

      <div className="text-xs font-semibold text-gray-900 mb-2 truncate leading-tight">
        {recipient.name}
      </div>

      <button
        onClick={handleSendAgain}
        className="w-full bg-purple-600 text-white text-xs py-2 px-3 rounded-lg hover:bg-purple-700 transition-colors font-medium shadow-sm"
      >
        Send $
      </button>
    </div>
  );
};

export default RecipientCard;