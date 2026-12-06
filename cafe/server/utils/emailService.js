/**
 * Email Service
 * Transactional email via Nodemailer (Google SMTP).
 * Auto-failover: Port 465 SSL -> Port 587 STARTTLS (IPv4 forced for Linux VPS compatibility).
 *
 * All sends are non-blocking / best-effort: a failed email never breaks
 * the booking process.
 */

const nodemailer = require('nodemailer');

/**
 * Deliver mail with dual-port failover (Port 465 SSL -> Port 587 STARTTLS)
 * and IPv4 resolution to prevent Hostinger VPS IPv6 timeouts.
 */
async function deliverMail(mailOptions) {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!user || !pass) {
    console.warn('⚠️  SMTP_USER or SMTP_PASS not configured — skipping email dispatch');
    return { success: false, error: 'SMTP credentials missing' };
  }

  const baseConfig = {
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
    family: 4, // Force IPv4 (avoids IPv6 hangs on Hostinger/Ubuntu VPS)
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  };

  const fromAddress = mailOptions.from || process.env.SMTP_FROM || `"R Sports & Cafe" <${user}>`;
  const finalOptions = { ...mailOptions, from: fromAddress };

  // 1. Try Port 465 (SMTPS direct SSL)
  try {
    const transporter465 = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: 465,
      secure: true,
      ...baseConfig,
    });
    const info = await transporter465.sendMail(finalOptions);
    console.log(`📧 Email delivered via Port 465 to ${finalOptions.to} (${info.messageId})`);
    return { success: true, info, port: 465 };
  } catch (err465) {
    console.warn(`[SMTP Port 465 warning]: ${err465.message}. Retrying via Port 587 STARTTLS...`);

    // 2. Fallback to Port 587 (STARTTLS)
    try {
      const transporter587 = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: 587,
        secure: false,
        ...baseConfig,
      });
      const info = await transporter587.sendMail(finalOptions);
      console.log(`📧 Email delivered via Port 587 to ${finalOptions.to} (${info.messageId})`);
      return { success: true, info, port: 587 };
    } catch (err587) {
      console.error(`❌ [SMTP failed on both 465 and 587]: ${err587.message}`);
      throw err587;
    }
  }
}

/**
 * 1. Send Table Booking Confirmation to Customer
 */
async function sendBookingConfirmation({ email, name, bookingNumber, date, time, guests, tableName, areaName, cancellationToken }) {
  if (!email) return;

  const baseUrl = process.env.CUSTOMER_SITE_URL 
    || (process.env.CLIENT_URL ? (process.env.CLIENT_URL.split(',').find(u => u.includes('rsportscafe.com')) || process.env.CLIENT_URL.split(',')[0]).trim() : 'https://rsportscafe.com');
  const cancelUrl = `${baseUrl}/cancel-booking?ref=${bookingNumber}&token=${cancellationToken}`;

  try {
    await deliverMail({
      to: email,
      subject: `Booking Confirmed — ${bookingNumber} | R Sports & Cafe`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; background: #1B1B1B; color: #F7F5EF; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 28px;">
            <h1 style="font-size: 22px; font-weight: 700; letter-spacing: 0.08em; margin: 0; color: #D4AF37;">R SPORTS & CAFE</h1>
          </div>

          <p style="font-size: 16px; line-height: 1.6; margin: 0 0 20px;">Hi ${name},</p>
          <p style="font-size: 16px; line-height: 1.6; margin: 0 0 24px;">Your table reservation is confirmed! Here are your booking details:</p>

          <div style="background: rgba(212,175,55,0.08); border: 1px solid rgba(212,175,55,0.2); border-radius: 10px; padding: 20px; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
              <tr>
                <td style="padding: 6px 0; color: rgba(247,245,239,0.5);">Reference ID</td>
                <td style="padding: 6px 0; text-align: right; font-weight: 600; color: #D4AF37;">${bookingNumber}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: rgba(247,245,239,0.5);">Date</td>
                <td style="padding: 6px 0; text-align: right; font-weight: 500;">${date}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: rgba(247,245,239,0.5);">Time</td>
                <td style="padding: 6px 0; text-align: right; font-weight: 500;">${time}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: rgba(247,245,239,0.5);">Guests</td>
                <td style="padding: 6px 0; text-align: right; font-weight: 500;">${guests} Persons</td>
              </tr>
              ${tableName ? `
              <tr>
                <td style="padding: 6px 0; color: rgba(247,245,239,0.5);">Reserved Table</td>
                <td style="padding: 6px 0; text-align: right; font-weight: 600; color: #F7F5EF;">Table ${tableName} ${areaName ? `(${areaName})` : ''}</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: rgba(247,245,239,0.6); margin: 0 0 24px;">
            Need to cancel or reschedule? You can cancel your reservation anytime using the link below:
          </p>

          <div style="text-align: center; margin-bottom: 28px;">
            <a href="${cancelUrl}" style="display: inline-block; padding: 14px 32px; background: transparent; border: 1px solid rgba(212,175,55,0.4); color: #D4AF37; font-size: 13px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; text-decoration: none; border-radius: 8px;">
              Cancel This Booking
            </a>
          </div>

          <hr style="border: none; border-top: 1px solid rgba(247,245,239,0.1); margin: 24px 0;" />

          <p style="font-size: 12px; line-height: 1.6; color: rgba(247,245,239,0.4); text-align: center; margin: 0;">
            R Sports & Cafe · Annammal College Opposite, Thiruchendur Road, Thoothukudi 628003<br />
            Phone: +91 73585 85151
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('sendBookingConfirmation failed:', err.message);
  }
}

/**
 * 2. Send Table Reservation Notification to Admin
 */
async function sendAdminBookingNotification({ name, phone, email, bookingNumber, date, time, guests, specialRequest }) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  const adminDashboardUrl = process.env.ADMIN_SITE_URL || 'https://rsportscafe.com/admin';

  try {
    await deliverMail({
      to: adminEmail,
      replyTo: email || undefined,
      subject: `🚨 New Table Booking — #${bookingNumber} (${name}, ${guests} Guests)`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px 24px; background: #ffffff; color: #111111; border-radius: 12px; border: 1px solid #eaeaea; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
          <div style="border-bottom: 2px solid #D4AF37; padding-bottom: 12px; margin-bottom: 20px;">
            <h2 style="margin: 0; color: #111111; font-size: 20px;">🚨 New Table Reservation</h2>
            <p style="margin: 4px 0 0; color: #666; font-size: 13px;">Received via R Sports & Cafe website</p>
          </div>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666; width: 40%;"><strong>Booking Reference:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #D4AF37; font-size: 15px;">#${bookingNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Customer Name:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: 600;">${name}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Mobile Phone:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
                <a href="tel:${phone}" style="color: #0284c7; text-decoration: none; font-weight: bold; margin-right: 12px;">📞 ${phone}</a>
                <a href="https://wa.me/91${(phone || '').replace(/\D/g, '')}" style="color: #16a34a; text-decoration: none; font-weight: 600;" target="_blank">💬 WhatsApp</a>
              </td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Email Address:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;"><a href="mailto:${email}" style="color: #0284c7; text-decoration: none;">${email || 'N/A'}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Date:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: 500;">${date}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Time Slot:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: 600;">${time}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Guests Count:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold;">${guests} Persons</td>
            </tr>
            ${specialRequest ? `
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Special Request:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #b45309; font-style: italic;">${specialRequest}</td>
            </tr>
            ` : ''}
          </table>

          <div style="text-align: center; margin-top: 25px;">
            <a href="${adminDashboardUrl}" style="display: inline-block; padding: 12px 28px; background: #111111; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 13px; letter-spacing: 0.05em;">
              Open Admin Dashboard
            </a>
          </div>

          <p style="font-size: 11px; color: #999; text-align: center; margin-top: 25px; margin-bottom: 0;">
            Sent automatically by R Sports & Cafe Reservation Engine
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('sendAdminBookingNotification failed:', err.message);
  }
}

/**
 * 3. Send General Enquiry Notification to Admin (Homepage / Contact form)
 */
async function sendAdminEnquiryNotification({ name, email, phone, service, date, time, id }) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  const adminDashboardUrl = process.env.ADMIN_SITE_URL || 'https://rsportscafe.com/admin';

  try {
    await deliverMail({
      to: adminEmail,
      replyTo: email || undefined,
      subject: `🚨 New Enquiry: [${service}] — ${name}`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px 24px; background: #ffffff; color: #111111; border-radius: 12px; border: 1px solid #eaeaea; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
          <div style="border-bottom: 2px solid #D4AF37; padding-bottom: 12px; margin-bottom: 20px;">
            <h2 style="margin: 0; color: #111111; font-size: 20px;">🚨 New Customer Enquiry</h2>
            <p style="margin: 4px 0 0; color: #666; font-size: 13px;">Received via R Sports & Cafe website</p>
          </div>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666; width: 40%;"><strong>Service Requested:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #D4AF37; font-size: 15px;">${service}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Customer Name:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: 600;">${name}</td>
            </tr>
            ${phone ? `
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Mobile Phone:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
                <a href="tel:${phone}" style="color: #0284c7; text-decoration: none; font-weight: bold; margin-right: 12px;">📞 ${phone}</a>
                <a href="https://wa.me/91${phone.replace(/\D/g, '')}" style="color: #16a34a; text-decoration: none; font-weight: 600;" target="_blank">💬 WhatsApp</a>
              </td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Email Address:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;"><a href="mailto:${email}" style="color: #0284c7; text-decoration: none;">${email}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Preferred Date:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">${date || 'Flexible / TBD'}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #666;"><strong>Preferred Time:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">${time || 'Flexible / TBD'}</td>
            </tr>
          </table>

          <div style="text-align: center; margin-top: 25px;">
            <a href="${adminDashboardUrl}" style="display: inline-block; padding: 12px 28px; background: #111111; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 13px; letter-spacing: 0.05em;">
              Open Admin Dashboard
            </a>
          </div>

          <p style="font-size: 11px; color: #999; text-align: center; margin-top: 25px; margin-bottom: 0;">
            Sent automatically by R Sports & Cafe System
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('sendAdminEnquiryNotification failed:', err.message);
  }
}

/**
 * 4. Send Confirmation to Customer for General Enquiry
 */
async function sendCustomerEnquiryConfirmation({ name, email, service, date, time }) {
  if (!email) return;

  try {
    await deliverMail({
      to: email,
      subject: `Enquiry Received: ${service} | R Sports & Cafe`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; background: #1B1B1B; color: #F7F5EF; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="font-size: 22px; font-weight: 700; letter-spacing: 0.08em; margin: 0; color: #D4AF37;">R SPORTS & CAFE</h1>
          </div>

          <p style="font-size: 16px; line-height: 1.6; margin: 0 0 16px;">Hi ${name},</p>
          <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px; color: rgba(247,245,239,0.85);">
            Thank you for reaching out to R Sports & Cafe! We have received your enquiry for <strong>${service}</strong>.
          </p>

          <div style="background: rgba(212,175,55,0.08); border: 1px solid rgba(212,175,55,0.2); border-radius: 10px; padding: 18px; margin-bottom: 24px; font-size: 14px;">
            <p style="margin: 4px 0;"><strong>Service:</strong> ${service}</p>
            ${date ? `<p style="margin: 4px 0;"><strong>Date:</strong> ${date}</p>` : ''}
            ${time ? `<p style="margin: 4px 0;"><strong>Time:</strong> ${time}</p>` : ''}
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: rgba(247,245,239,0.7); margin: 0 0 24px;">
            Our concierge team will review availability and contact you shortly to confirm your booking.
          </p>

          <div style="background: rgba(255,255,255,0.04); border-radius: 8px; padding: 16px; margin-bottom: 24px; font-size: 13px; line-height: 1.6;">
            <strong>Need instant assistance?</strong><br />
            🏏 Turf Booking: <a href="tel:+917845457171" style="color: #D4AF37; text-decoration: none;">+91 78454 57171</a><br />
            ☕ Food Order & Table: <a href="tel:+917358585151" style="color: #D4AF37; text-decoration: none;">+91 73585 85151</a>
          </div>

          <hr style="border: none; border-top: 1px solid rgba(247,245,239,0.1); margin: 20px 0;" />

          <p style="font-size: 11px; color: rgba(247,245,239,0.4); text-align: center; margin: 0;">
            R Sports & Cafe · Annammal College Opposite, Thiruchendur Road, Thoothukudi 628003
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('sendCustomerEnquiryConfirmation failed:', err.message);
  }
}

/**
 * 5. Test SMTP connection & deliver a diagnostic test email
 */
async function testEmailConnection(targetEmail) {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!user || !pass) {
    return {
      success: false,
      error: 'SMTP_USER or SMTP_PASS is missing in environment variables (.env)',
      config: { user: user ? `${user.slice(0, 3)}***` : 'NOT_SET', pass: pass ? 'SET' : 'NOT_SET' }
    };
  }

  try {
    const testResult = await deliverMail({
      to: targetEmail,
      subject: '✅ R Sports & Cafe Email System Test',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; background: #1B1B1B; color: #F7F5EF; border-radius: 10px; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #D4AF37; margin-top: 0;">Email System Operational!</h2>
          <p>Your Gmail App Password and Nodemailer configuration are verified and active.</p>
          <div style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 6px; font-size: 13px;">
            <p style="margin: 4px 0;"><strong>Sender:</strong> ${user}</p>
            <p style="margin: 4px 0;"><strong>Recipient:</strong> ${targetEmail}</p>
            <p style="margin: 4px 0;"><strong>Time:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
          </div>
        </div>
      `,
    });

    return {
      success: true,
      message: `Test email sent successfully to ${targetEmail} via Port ${testResult.port}!`,
      details: { messageId: testResult.info.messageId, port: testResult.port }
    };
  } catch (err) {
    return {
      success: false,
      error: err.message,
      code: err.code,
      response: err.response,
      config: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        user: user ? `${user.slice(0, 3)}***@gmail.com` : 'NOT_SET',
        passLength: pass ? pass.length : 0,
      }
    };
  }
}

module.exports = {
  deliverMail,
  sendBookingConfirmation,
  sendAdminBookingNotification,
  sendAdminEnquiryNotification,
  sendCustomerEnquiryConfirmation,
  testEmailConnection,
};
