import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    const host = process.env.MAIL_HOST;
    const port = Number(process.env.MAIL_PORT) || 587;
    const user = process.env.MAIL_USERNAME;
    const pass = process.env.MAIL_PASSWORD;

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 6000,
      });
    } else if (
      !process.env.RESEND_API_KEY &&
      !process.env.BREVO_API_KEY &&
      !process.env.MAIL_WEBHOOK_URL
    ) {
      this.logger.warn(
        'No email transport configured (RESEND_API_KEY, BREVO_API_KEY, MAIL_WEBHOOK_URL, or SMTP). Emails will not be sent.',
      );
    }
  }

  async sendCommercialWelcomeEmail(
    user: { name: string; email: string },
    temporaryPassword: string,
  ): Promise<boolean> {
    const rawFrontendUrl = (process.env.FRONTEND_URL || 'https://sales-crm-eight.vercel.app').replace(/\/$/, '');
    const frontendUrl =
      rawFrontendUrl === 'https://sales-crm.vercel.app'
        ? 'https://sales-crm-eight.vercel.app'
        : rawFrontendUrl;
    const loginUrl = `${frontendUrl}/login`;
    const appName = 'SalesCRM';

    const html = `
    <html>
    <head>
        <meta charset='utf-8'>
        <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: #f4f4f4; }
            .container { max-width: 500px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 8px; }
            h2 { color: #333; margin-top: 0; }
            .info { background: #f9f9f9; padding: 15px; border-left: 4px solid #4f46e5; margin: 20px 0; }
            .label { font-weight: bold; }
            .password { font-size: 18px; font-weight: bold; color: #4f46e5; }
            .button { display: inline-block; padding: 12px 24px; background: #4f46e5; color: #fff !important; text-decoration: none; border-radius: 4px; margin: 20px 0; }
            .footer { margin-top: 20px; font-size: 12px; color: #777; }
        </style>
    </head>
    <body>
        <div class='container'>
            <h2>Bienvenue sur ${appName}</h2>
            <p>Bonjour <strong>${user.name}</strong>,</p>
            <p>Votre compte commercial a été créé avec succès.</p>
            
            <div class='info'>
                <p><span class='label'>Email :</span> ${user.email}</p>
                <p><span class='label'>Mot de passe :</span> <span class='password'>${temporaryPassword}</span></p>
            </div>
            
            <p>Pour vous connecter, cliquez sur le lien ci-dessous :</p>
            <p><a href='${loginUrl}' class='button'>Se connecter</a></p>
            
            <p><strong>Conseil :</strong> Nous vous recommandons de changer votre mot de passe après votre première connexion.</p>
            
            <p>Cordialement,<br>L'équipe ${appName}</p>
            
            <div class='footer'>Cet email a été généré automatiquement par l'application ${appName}.</div>
        </div>
    </body>
    </html>
    `;

    return this.sendMail(user.email, 'Votre compte commercial a été créé', html);
  }

  async sendRdvNotificationEmail(
    commercial: { name: string; email: string },
    details: {
      clientName: string;
      entreprise?: string | null;
      serviceName: string;
      dateStr: string;
      heureStr: string;
      remarque?: string | null;
    },
  ): Promise<boolean> {
    const titre = 'Rendez-vous commercial imminent';
    const html = `
    <html>
    <head>
        <meta charset='utf-8'>
        <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .header { background-color: #4f46e5; padding: 24px; text-align: center; }
            .logo { font-size: 24px; font-weight: bold; color: #ffffff; letter-spacing: 0.5px; }
            .logo span { color: #818cf8; }
            .body { padding: 32px 24px; }
            h2 { font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px; }
            .greeting { font-size: 16px; margin-bottom: 24px; color: #334155; }
            .details-box { background-color: #f1f5f9; border-radius: 12px; padding: 20px; border: 1px solid #cbd5e1; margin-bottom: 24px; }
            .detail-row { display: table; width: 100%; margin-bottom: 12px; }
            .detail-row:last-child { margin-bottom: 0; }
            .detail-label { display: table-cell; width: 35%; font-size: 13px; font-weight: bold; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
            .detail-value { display: table-cell; font-size: 14px; color: #0f172a; font-weight: 600; }
            .footer { background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <div class='logo'>Sales<span>CRM</span></div>
            </div>
            <div class='body'>
                <h2>Rappel de Rendez-vous Commercial</h2>
                <p class='greeting'>Bonjour <strong>${commercial.name}</strong>,</p>
                <p>Un rendez-vous d'affaires imminent requiert votre attention :</p>
                
                <div class='details-box'>
                    <div class='detail-row'>
                        <span class='detail-label'>Client</span>
                        <span class='detail-value'>${details.clientName} (${details.entreprise || 'Particulier'})</span>
                    </div>
                    <div class='detail-row'>
                        <span class='detail-label'>Service</span>
                        <span class='detail-value'>${details.serviceName}</span>
                    </div>
                    <div class='detail-row'>
                        <span class='detail-label'>Date</span>
                        <span class='detail-value'>${details.dateStr}</span>
                    </div>
                    <div class='detail-row'>
                        <span class='detail-label'>Heure</span>
                        <span class='detail-value'>${details.heureStr}</span>
                    </div>
                    <div class='detail-row'>
                        <span class='detail-label'>Remarque</span>
                        <span class='detail-value'>${details.remarque || 'Aucune'}</span>
                    </div>
                </div>
            </div>
            <div class='footer'>
                Ce message a été généré automatiquement par l'application SalesCRM.
            </div>
        </div>
    </body>
    </html>
    `;

    return this.sendMail(commercial.email, titre, html);
  }

  async sendMail(to: string, subject: string, html: string): Promise<boolean> {
    const fromAddress = process.env.MAIL_FROM_ADDRESS || 'onboarding@resend.dev';
    const fromName = process.env.MAIL_FROM_NAME || 'SalesCRM';

    // 1. HTTPS Webhook (e.g., free Google Apps Script Web App using your own Gmail)
    if (process.env.MAIL_WEBHOOK_URL) {
      return this.sendViaWebhook(to, subject, html, fromName);
    }

    // 2. Resend HTTPS API (works over port 443 on Render Free Tier)
    if (process.env.RESEND_API_KEY) {
      return this.sendViaResend(to, subject, html, fromName, fromAddress);
    }

    // 3. Brevo HTTPS API (works over port 443 on Render Free Tier)
    if (process.env.BREVO_API_KEY) {
      return this.sendViaBrevo(to, subject, html, fromName, fromAddress);
    }

    // 4. Fallback: Nodemailer SMTP (local dev / paid Render plans)
    if (!this.transporter) {
      this.logger.warn(`Email not sent to ${to} (No mail transport configured)`);
      return false;
    }

    try {
      await this.transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to,
        subject,
        html,
      });
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to send email via SMTP to ${to}: ${err.message}`);
      return false;
    }
  }

  private async sendViaWebhook(
    to: string,
    subject: string,
    html: string,
    fromName: string,
  ): Promise<boolean> {
    try {
      const response = await fetch(process.env.MAIL_WEBHOOK_URL!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to,
          subject,
          html,
          fromName,
          secret: process.env.MAIL_WEBHOOK_SECRET || '',
        }),
        signal: AbortSignal.timeout(8000),
      });

      const body = await response.text();
      if (!response.ok || body.includes('"ok":false')) {
        this.logger.error(`Mail webhook failed (${response.status}): ${body}`);
        return false;
      }
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to send email via webhook to ${to}: ${err.message}`);
      return false;
    }
  }

  private async sendViaResend(
    to: string,
    subject: string,
    html: string,
    fromName: string,
    fromAddress: string,
  ): Promise<boolean> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: `${fromName} <${fromAddress}>`,
          to: [to],
          subject,
          html,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(`Resend API error (${response.status}): ${errText}`);
        return false;
      }
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to send email via Resend to ${to}: ${err.message}`);
      return false;
    }
  }

  private async sendViaBrevo(
    to: string,
    subject: string,
    html: string,
    fromName: string,
    fromAddress: string,
  ): Promise<boolean> {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': process.env.BREVO_API_KEY!,
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromAddress },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(`Brevo API error (${response.status}): ${errText}`);
        return false;
      }
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to send email via Brevo to ${to}: ${err.message}`);
      return false;
    }
  }
}
