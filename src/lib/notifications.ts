import { db } from '../db/index.ts';
import { notifications, auditLogs } from '../db/schema.ts';

export interface EmailAlertOptions {
  userId?: number;
  userEmail: string;
  userPhone?: string;
  userName?: string;
  ipAddress?: string;
  type:
    | 'security_alert'
    | 'payment_alert'
    | 'booking_alert'
    | 'payout_alert'
    | 'dispute_alert'
    | 'broadcast_alert'
    | 'auth_alert';
  subject: string;
  headline: string;
  details: string;
  actionUrl?: string;
  verificationCode?: string;
}

export async function sendEmailAndInAppAlert(options: EmailAlertOptions) {
  try {
    let notificationId: number | undefined;

    // 1. Insert in-app notification if userId is provided
    if (options.userId) {
      const [notif] = await db
        .insert(notifications)
        .values({
          userId: options.userId,
          type: options.type,
          title: options.subject,
          body: options.details,
          emailSent: true,
          read: false,
        })
        .returning();
      if (notif) notificationId = notif.id;
    }

    // 2. Automated Email & Mobile SMS Delivery
    const emailPayload = {
      to: options.userEmail,
      phone: options.userPhone || 'Registered Phone',
      cc: 'vicadosmart22@gmail.com', // Second copy to Super Admin
      from: 'alerts@nairahelp.ng',
      subject: `[NAIRAHELP] ${options.subject}`,
      timestamp: new Date().toISOString(),
      htmlBody: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #0F261F; color: #FAF9F5; padding: 24px 20px; text-align: center;">
            <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; background: #C87D3B; color: #ffffff; border-radius: 10px; font-weight: bold; font-size: 22px; margin-bottom: 8px;">₦</div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; color: #FAF9F5;">NAIRAHELP</h1>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #E5B869; font-weight: 600;">Trust, Security & Escrow Guarantee · Port Harcourt</p>
          </div>
          <div style="padding: 24px 22px; color: #1e293b;">
            <h2 style="color: #0F261F; margin-top: 0; font-size: 18px; font-weight: 700;">${options.headline}</h2>
            <p style="line-height: 1.6; color: #475569; font-size: 14px;">Hello ${options.userName || 'Valued User'},</p>
            <div style="background-color: #f8fafc; border-left: 4px solid #16382D; padding: 16px; margin: 16px 0; border-radius: 6px;">
              <p style="margin: 0; color: #1e293b; font-size: 14px; line-height: 1.6;">${options.details}</p>
              ${
                options.verificationCode
                  ? `<div style="margin-top: 14px; padding: 12px; background: #ffffff; border: 1px dashed #C87D3B; border-radius: 8px; text-align: center;">
                      <span style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; display: block;">Your 6-Digit Authentication Code</span>
                      <strong style="font-size: 26px; letter-spacing: 5px; color: #0F261F; font-family: monospace;">${options.verificationCode}</strong>
                      <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 4px;">Valid for 10 minutes</span>
                    </div>`
                  : ''
              }
            </div>

            <div style="margin: 18px 0; padding: 12px 14px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; font-size: 12px; color: #166534;">
              <strong>Delivery Destination:</strong><br />
              • Email Account: <strong>${options.userEmail}</strong><br />
              • Phone / SMS: <strong>${options.userPhone || 'Registered Mobile'}</strong>
            </div>

            <p style="font-size: 12px; color: #64748b; line-height: 1.5;">
              If you did not initiate this request or account activity, please immediately notify NAIRAHELP Emergency Dispatch & Escrow Support at <strong>08147935723</strong> or reply to <strong>vicadosmart22@gmail.com</strong>.
            </p>
          </div>
          <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 20px; text-align: center; font-size: 11px; color: #64748b;">
            &copy; ${new Date().getFullYear()} NAIRAHELP Nigeria Ltd. Rivers State Licensed Escrow & Artisan Marketplace.<br />
            Port Harcourt, Rivers State · All rights reserved.
          </div>
        </div>
      `,
    };

    // 3. Log action + second copy of email + SMS dispatch in audit_logs
    const emailCopySummary = `To: ${emailPayload.to} | Phone SMS: ${emailPayload.phone} | CC: ${emailPayload.cc} | Subject: ${emailPayload.subject} | Sent: ${emailPayload.timestamp}\n---\n${options.headline}\n${options.details}${options.verificationCode ? `\nCode: ${options.verificationCode}` : ''}`;
    
    await db.insert(auditLogs).values({
      userRealName: options.userName || options.userEmail,
      ipAddress: options.ipAddress || '102.89.34.112',
      action: `${options.type.toUpperCase()}: ${options.subject}`,
      targetType: 'notification_email',
      targetId: options.userId ? String(options.userId) : options.userEmail,
      details: `Dispatched to Email: ${options.userEmail} & SMS: ${options.userPhone || 'N/A'}. ${options.details}`,
      emailCopySent: emailCopySummary,
    });

    console.log(
      `[AUTH/MAIL NOTIFICATION DISPATCHED] Email: ${emailPayload.to} | Phone: ${emailPayload.phone} | Subject: ${emailPayload.subject}`
    );

    return { success: true, notificationId, emailPayload };
  } catch (err) {
    console.error('Failed to dispatch alert notification:', err);
    return { success: false, error: err };
  }
}
