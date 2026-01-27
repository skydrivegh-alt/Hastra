import twilio from 'twilio';

const client = twilio(process.env.TWILIO_SID!, process.env.TWILIO_AUTH_TOKEN!);

export interface SMSOptions {
  to: string;
  message: string;
}

/**
 * Send SMS using Twilio
 */
export async function sendSMS(options: SMSOptions): Promise<boolean> {
  try {
    await client.messages.create({
      body: options.message,
      from: process.env.TWILIO_PHONE!,
      to: options.to,
    });
    return true;
  } catch (error) {
    console.error('SMS send error:', error);
    return false;
  }
}

/**
 * Send welcome SMS to new users
 */
export async function sendWelcomeSMS(phone: string, name: string): Promise<boolean> {
  const message = `Welcome to HastraPay, ${name}! 🎉 Your account is ready. Start sending money safely across Ghana and beyond. Download our app for the best experience.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send money received SMS
 */
export async function sendMoneyReceivedSMS(phone: string, amount: number, sender: string): Promise<boolean> {
  const message = `💰 Money received! You got ₵${amount.toFixed(2)} from ${sender}. Your HastraPay balance has been updated.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send money sent confirmation SMS
 */
export async function sendMoneySentSMS(phone: string, amount: number, recipient: string): Promise<boolean> {
  const message = `✅ Money sent! ₵${amount.toFixed(2)} has been sent to ${recipient}. They'll receive it instantly.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send airtime purchase confirmation SMS
 */
export async function sendAirtimeSMS(phone: string, amount: number, network: string): Promise<boolean> {
  const message = `📱 Airtime purchase successful! ₵${amount.toFixed(2)} ${network.toUpperCase()} airtime sent to your number. Reference: ${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

  return sendSMS({ to: phone, message });
}

/**
 * Send bill payment confirmation SMS
 */
export async function sendBillPaymentSMS(phone: string, amount: number, provider: string, accountNumber: string): Promise<boolean> {
  const message = `💡 Bill payment successful! ₵${amount.toFixed(2)} paid to ${provider.toUpperCase()} for account ${accountNumber}. Receipt: BILL_${Date.now().toString().substr(-8)}`;

  return sendSMS({ to: phone, message });
}

/**
 * Send pending transfer notification SMS
 */
export async function sendPendingTransferSMS(phone: string, amount: number, sender: string, claimLink: string): Promise<boolean> {
  const message = `🎁 Pending transfer! ${sender} sent you ₵${amount.toFixed(2)}. Claim it at: ${claimLink}. Expires in 48 hours.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send KYC approved SMS
 */
export async function sendKYCApprovedSMS(phone: string): Promise<boolean> {
  const message = `✅ Account verified! Your KYC is approved. New daily limit: ₵10,000. You can now send and receive larger amounts.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send transfer expired SMS
 */
export async function sendTransferExpiredSMS(phone: string, amount: number, recipient: string): Promise<boolean> {
  const message = `⏰ Transfer expired. Your ₵${amount.toFixed(2)} transfer to ${recipient} has expired and been refunded to your account.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send password reset SMS
 */
export async function sendPasswordResetSMS(phone: string, resetCode: string): Promise<boolean> {
  const message = `🔐 Password reset code: ${resetCode}. This code expires in 10 minutes. Do not share with anyone.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send verification code SMS
 */
export async function sendVerificationSMS(phone: string, code: string): Promise<boolean> {
  const message = `📞 Your HastraPay verification code is: ${code}. Valid for 10 minutes.`;

  return sendSMS({ to: phone, message });
}

export default {
  sendSMS,
  sendWelcomeSMS,
  sendMoneyReceivedSMS,
  sendMoneySentSMS,
  sendAirtimeSMS,
  sendBillPaymentSMS,
  sendPendingTransferSMS,
  sendKYCApprovedSMS,
  sendTransferExpiredSMS,
  sendPasswordResetSMS,
  sendVerificationSMS,
};