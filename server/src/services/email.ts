import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  templateId?: string;
  dynamicTemplateData?: Record<string, any>;
}

/**
 * Send email using SendGrid
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const msg = {
      to: options.to,
      from: {
        email: process.env.FROM_EMAIL || 'noreply@hastrapay.com',
        name: 'HastraPay',
      },
      subject: options.subject,
      text: options.text,
      html: options.html,
      templateId: options.templateId,
      dynamicTemplateData: options.dynamicTemplateData,
    };

    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

/**
 * Send welcome email to diaspora users
 */
export async function sendDiasporaWelcomeEmail(email: string, name: string): Promise<boolean> {
  const subject = `Welcome to HastraPay, ${name}! 🌍`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Welcome to HastraPay</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #7C3AED; margin-bottom: 10px;">Welcome to HastraPay! 🌍</h1>
        <p style="color: #6B7280; font-size: 18px;">Your trusted partner for international money transfers</p>
      </div>

      <div style="background: #F9FAFB; padding: 30px; border-radius: 12px; margin-bottom: 30px;">
        <h2 style="color: #1F2937; margin-top: 0;">Hi ${name},</h2>
        <p style="color: #4B5563; line-height: 1.6; font-size: 16px;">
          Thank you for choosing HastraPay! We're excited to help you send money to Ghana safely and affordably.
        </p>

        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #7C3AED;">
          <h3 style="color: #1F2937; margin-top: 0;">What you can do now:</h3>
          <ul style="color: #4B5563; padding-left: 20px;">
            <li>Send money to any mobile number in Ghana</li>
            <li>Track your transfers in real-time</li>
            <li>Receive instant notifications</li>
            <li>Access competitive exchange rates</li>
          </ul>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}/diaspora/dashboard"
             style="background: #7C3AED; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Start Sending Money
          </a>
        </div>
      </div>

      <div style="text-align: center; color: #9CA3AF; font-size: 14px;">
        <p>Questions? Contact our support team at support@hastrapay.com</p>
        <p>© 2024 HastraPay. All rights reserved.</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject,
    html,
  });
}

/**
 * Send transfer receipt email
 */
export async function sendTransferReceiptEmail(
  email: string,
  name: string,
  transaction: any
): Promise<boolean> {
  const subject = `Transfer Receipt - ₵${transaction.amountGhs?.toFixed(2) || transaction.amount}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Transfer Receipt</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #7C3AED; margin-bottom: 10px;">Transfer Receipt</h1>
        <p style="color: #6B7280;">Your transaction has been completed successfully</p>
      </div>

      <div style="background: #F9FAFB; padding: 30px; border-radius: 12px; margin-bottom: 30px;">
        <div style="background: white; padding: 25px; border-radius: 8px; border: 2px solid #E5E7EB;">

          <div style="display: table; width: 100%; margin-bottom: 20px;">
            <div style="display: table-row;">
              <div style="display: table-cell; padding: 8px 0; font-weight: bold; color: #374151;">Transaction ID:</div>
              <div style="display: table-cell; padding: 8px 0; text-align: right; color: #6B7280; font-family: monospace;">#${transaction.id}</div>
            </div>
            <div style="display: table-row;">
              <div style="display: table-cell; padding: 8px 0; font-weight: bold; color: #374151;">Date:</div>
              <div style="display: table-cell; padding: 8px 0; text-align: right; color: #6B7280;">${new Date(transaction.date).toLocaleDateString()}</div>
            </div>
            <div style="display: table-row;">
              <div style="display: table-cell; padding: 8px 0; font-weight: bold; color: #374151;">Amount Sent:</div>
              <div style="display: table-cell; padding: 8px 0; text-align: right; color: #7C3AED; font-weight: bold; font-size: 18px;">$${transaction.amountUsd?.toFixed(2) || transaction.amount}</div>
            </div>
            <div style="display: table-row;">
              <div style="display: table-cell; padding: 8px 0; font-weight: bold; color: #374151;">Amount Received:</div>
              <div style="display: table-cell; padding: 8px 0; text-align: right; color: #059669; font-weight: bold; font-size: 18px;">₵${transaction.amountGhs?.toFixed(2) || transaction.amount}</div>
            </div>
            <div style="display: table-row;">
              <div style="display: table-cell; padding: 8px 0; font-weight: bold; color: #374151;">Recipient:</div>
              <div style="display: table-cell; padding: 8px 0; text-align: right; color: #6B7280;">${transaction.counterpartyName}</div>
            </div>
            <div style="display: table-row; border-top: 2px solid #E5E7EB; margin-top: 10px;">
              <div style="display: table-cell; padding: 15px 0 0 0; font-weight: bold; color: #374151;">Status:</div>
              <div style="display: table-cell; padding: 15px 0 0 0; text-align: right;">
                <span style="background: #DCFCE7; color: #166534; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: bold;">✓ COMPLETED</span>
              </div>
            </div>
          </div>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}/history"
             style="background: #7C3AED; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            View in App
          </a>
        </div>
      </div>

      <div style="text-align: center; color: #9CA3AF; font-size: 14px;">
        <p>This is an automated email. Please do not reply.</p>
        <p>© 2024 HastraPay. All rights reserved.</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject,
    html,
  });
}

/**
 * Send pending transfer expiry warning
 */
export async function sendPendingTransferExpiryEmail(
  email: string,
  name: string,
  amount: number,
  recipientName: string,
  hoursLeft: number
): Promise<boolean> {
  const subject = `⏰ Action Required: Transfer Expiring Soon`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Transfer Expiring</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #F59E0B; margin-bottom: 10px;">⏰ Action Required</h1>
        <p style="color: #6B7280; font-size: 18px;">Your pending transfer is expiring soon</p>
      </div>

      <div style="background: #FFFBEB; border: 2px solid #F59E0B; padding: 30px; border-radius: 12px; margin-bottom: 30px;">
        <h2 style="color: #92400E; margin-top: 0;">Hi ${name},</h2>
        <p style="color: #78350F; line-height: 1.6; font-size: 16px;">
          Your ₵${amount.toFixed(2)} transfer to ${recipientName} will expire in ${hoursLeft} hours.
        </p>

        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
          <h3 style="color: #92400E; margin-top: 0;">What happens next:</h3>
          <ul style="color: #78350F; padding-left: 20px;">
            <li>If not claimed, the money will be refunded to your account</li>
            <li>Refunds typically take 3-5 business days</li>
            <li>You'll receive an email and SMS when refunded</li>
          </ul>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}/diaspora/pending"
             style="background: #F59E0B; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            View Pending Transfers
          </a>
        </div>
      </div>

      <div style="text-align: center; color: #9CA3AF; font-size: 14px;">
        <p>This is an automated email from HastraPay.</p>
        <p>© 2024 HastraPay. All rights reserved.</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject,
    html,
  });
}

/**
 * Send KYC approved email
 */
export async function sendKYCApprovedEmail(email: string, name: string): Promise<boolean> {
  const subject = `✅ Account Verified - Welcome to Premium!`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Account Verified</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #059669; margin-bottom: 10px;">✅ Account Verified!</h1>
        <p style="color: #6B7280; font-size: 18px;">Congratulations, ${name}!</p>
      </div>

      <div style="background: #ECFDF5; border: 2px solid #059669; padding: 30px; border-radius: 12px; margin-bottom: 30px;">
        <h2 style="color: #065F46; margin-top: 0;">🎉 Your account has been verified!</h2>
        <p style="color: #047857; line-height: 1.6; font-size: 16px;">
          You now have access to premium features and higher transaction limits.
        </p>

        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #065F46; margin-top: 0;">Your New Benefits:</h3>
          <ul style="color: #047857; padding-left: 20px;">
            <li>✅ Higher daily limit: ₵10,000 (was ₵500)</li>
            <li>✅ Instant transfers without delays</li>
            <li>✅ Priority customer support</li>
            <li>✅ Advanced security features</li>
          </ul>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}/local/dashboard"
             style="background: #059669; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Start Using Premium Features
          </a>
        </div>
      </div>

      <div style="text-align: center; color: #9CA3AF; font-size: 14px;">
        <p>Thank you for choosing HastraPay!</p>
        <p>© 2024 HastraPay. All rights reserved.</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject,
    html,
  });
}

export default {
  sendEmail,
  sendDiasporaWelcomeEmail,
  sendTransferReceiptEmail,
  sendPendingTransferExpiryEmail,
  sendKYCApprovedEmail,
};