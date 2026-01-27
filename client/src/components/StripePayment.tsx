import React, { useState } from 'react';
import {
  useStripe,
  useElements,
  PaymentElement,
  Elements,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY!);

interface StripePaymentProps {
  clientSecret: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
}

const StripePaymentForm: React.FC<StripePaymentProps> = ({
  clientSecret,
  onSuccess,
  onError,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/payment-success`,
      },
      redirect: 'if_required',
    });

    setIsLoading(false);

    if (error) {
      console.error('Payment confirmation error:', error);
      onError(error.message || 'Payment failed');
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess(paymentIntent.id);
    } else {
      onError('Payment processing failed');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-white p-4 rounded-lg border">
        <PaymentElement
          options={{
            layout: 'tabs',
          }}
        />
      </div>

      <button
        type="submit"
        disabled={!stripe || isLoading}
        className="w-full bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        {isLoading ? 'Processing Payment...' : 'Pay Now'}
      </button>

      {!stripe && (
        <p className="text-sm text-gray-500 text-center">
          Loading payment form...
        </p>
      )}
    </form>
  );
};

interface StripePaymentWrapperProps {
  amount: number;
  recipientPhone: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
}

const StripePaymentWrapper: React.FC<StripePaymentWrapperProps> = ({
  amount,
  recipientPhone,
  onSuccess,
  onError,
}) => {
  const [clientSecret, setClientSecret] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [paymentData, setPaymentData] = useState<any>(null);

  React.useEffect(() => {
    const createPaymentIntent = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          onError('Not authenticated');
          return;
        }

        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/diaspora/create-payment-intent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            amount,
            recipientPhone,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          setClientSecret(data.clientSecret);
          setPaymentData(data);
        } else {
          onError(data.error || 'Failed to create payment intent');
        }
      } catch (error) {
        console.error('Create payment intent error:', error);
        onError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    createPaymentIntent();
  }, [amount, recipientPhone, onError]);

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="text-center p-4">
        <p className="text-red-600">Failed to initialize payment</p>
      </div>
    );
  }

  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
      variables: {
        colorPrimary: '#7c3aed', // purple-600
      },
    },
  };

  return (
    <div className="space-y-4">
      {paymentData && (
        <div className="bg-gray-50 p-4 rounded-lg space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Amount:</span>
            <span className="font-medium">${amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Fee:</span>
            <span className="font-medium">${paymentData.fee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total:</span>
            <span className="font-bold">${paymentData.totalAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Recipient gets:</span>
            <span className="font-medium">₵{paymentData.amountGhs.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Exchange rate:</span>
            <span className="text-sm">1 USD = ₵{paymentData.rate}</span>
          </div>
        </div>
      )}

      <Elements stripe={stripePromise} options={options}>
        <StripePaymentForm
          clientSecret={clientSecret}
          onSuccess={onSuccess}
          onError={onError}
        />
      </Elements>
    </div>
  );
};

export default StripePaymentWrapper;