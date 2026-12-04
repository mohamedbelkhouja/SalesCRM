import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from '../mail/mail.service';
import { formatHeure } from '../rendez-vous/rendez-vous.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    this.logger.log('Exécution automatique crm:check-schedules...');
    await this.checkSchedules();
  }

  async checkSchedules(): Promise<{ appointmentAlerts: number; reminderAlerts: number }> {
    const now = new Date();
    let appointmentAlerts = 0;
    let reminderAlerts = 0;

    // 1. Process Upcoming Appointments (within next 60 minutes)
    const todayStr = now.toISOString().split('T')[0];
    const todayStart = new Date(`${todayStr}T00:00:00.000Z`);
    const todayEnd = new Date(`${todayStr}T23:59:59.999Z`);

    const plannedRdvs = await this.prisma.rendez_vous.findMany({
      where: {
        etat: 'Planifié',
        date_rdv: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      include: {
        clients: true,
        services: true,
        users: true,
      },
    });

    const nowHours = now.getHours();
    const nowMinutes = now.getMinutes();
    const nowSeconds = now.getSeconds();
    const nowTotalSeconds = nowHours * 3600 + nowMinutes * 60 + nowSeconds;
    const thresholdTotalSeconds = nowTotalSeconds + 60 * 60; // next 60 minutes

    for (const rdv of plannedRdvs) {
      const rdvDate = new Date(rdv.heure);
      const rdvSeconds =
        rdvDate.getUTCHours() * 3600 +
        rdvDate.getUTCMinutes() * 60 +
        rdvDate.getUTCSeconds();

      if (rdvSeconds >= nowTotalSeconds && rdvSeconds <= thresholdTotalSeconds) {
        const uniqueKey = `Rendez-vous ID: ${rdv.id}`;

        const existingNotif = await this.prisma.notifications.findFirst({
          where: {
            user_id: rdv.commercial_id,
            titre: 'Rendez-vous commercial imminent',
            message: {
              contains: uniqueKey,
            },
          },
        });

        if (!existingNotif && rdv.users) {
          const commercial = rdv.users;
          const titre = 'Rendez-vous commercial imminent';
          const clientName = rdv.clients
            ? `${rdv.clients.nom} ${rdv.clients.prenom}`
            : 'Client Inconnu';
          const entreprise = rdv.clients?.entreprise || 'Particulier';
          const serviceName = rdv.services?.name || 'Service';
          const rdvDateStr = rdv.date_rdv.toISOString().split('T')[0];
          const [y, m, d] = rdvDateStr.split('-');
          const dateStr = `${d}/${m}/${y}`;
          const heureStr = formatHeure(rdv.heure);
          const remarqueStr = rdv.remarque || 'Aucune';

          const plainMessage = `Bonjour ${commercial.name},\n\nUn rendez-vous d'affaires imminent requiert votre attention (${uniqueKey}) :\n\nClient : ${clientName} (${entreprise})\nService : ${serviceName}\nDate : ${dateStr}\nHeure : ${heureStr}\nRemarque : ${remarqueStr}`;

          const htmlMessage = `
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
                      <h2>Rappel de Rendez-vous Commercial (Proche)</h2>
                      <p class='greeting'>Bonjour <strong>${commercial.name}</strong>,</p>
                      <p>Un rendez-vous d'affaires imminent requiert votre attention (${uniqueKey}) :</p>
                      
                      <div class='details-box'>
                          <div class='detail-row'>
                              <span class='detail-label'>Client</span>
                              <span class='detail-value'>${clientName} (${entreprise})</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Service</span>
                              <span class='detail-value'>${serviceName}</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Date</span>
                              <span class='detail-value'>${dateStr}</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Heure</span>
                              <span class='detail-value'>${heureStr}</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Remarque</span>
                              <span class='detail-value'>${remarqueStr}</span>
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

          await this.prisma.notifications.create({
            data: {
              user_id: rdv.commercial_id,
              titre,
              message: plainMessage,
              lu: false,
              created_at: now,
              updated_at: now,
            },
          });

          await this.mailService.sendMail(commercial.email, titre, htmlMessage);
          appointmentAlerts++;
        }
      }
    }

    // 2. Process Due Reminders (etat === 'En attente' and date_rappel <= now)
    const dueRappels = await this.prisma.rappels.findMany({
      where: {
        etat: 'En attente',
        date_rappel: {
          lte: now,
        },
      },
      include: {
        clients: {
          include: { users: true },
        },
        contacts: {
          include: { users: true, clients: true },
        },
        services: true,
      },
    });

    for (const rappel of dueRappels) {
      const rappelDate = new Date(rappel.date_rappel);
      const rDay = String(rappelDate.getUTCDate()).padStart(2, '0');
      const rMonth = String(rappelDate.getUTCMonth() + 1).padStart(2, '0');
      const rYear = rappelDate.getUTCFullYear();
      const rHours = String(rappelDate.getUTCHours()).padStart(2, '0');
      const rMinutes = String(rappelDate.getUTCMinutes()).padStart(2, '0');
      const dateStr = `${rDay}/${rMonth}/${rYear} ${rHours}:${rMinutes}`;

      const uniqueKey = `Date de rappel : ${dateStr}`;

      const commercialId = rappel.contacts
        ? rappel.contacts.commercial_id
        : rappel.clients
          ? rappel.clients.commercial_id
          : null;

      if (!commercialId) continue;

      const existingNotif = await this.prisma.notifications.findFirst({
        where: {
          user_id: commercialId,
          titre: 'Échéance de rappel commercial',
          message: {
            contains: uniqueKey,
          },
        },
      });

      if (!existingNotif) {
        const commercial = rappel.contacts?.users || rappel.clients?.users;
        if (commercial) {
          const titre = 'Échéance de rappel commercial';
          const client = rappel.clients || rappel.contacts?.clients;
          const clientName = client ? `${client.nom} ${client.prenom}` : 'Client Inconnu';
          const clientEntreprise = client?.entreprise || 'N/A';

          const plainMessage = `Bonjour ${commercial.name},\n\nUn rappel commercial arrivé à échéance requiert votre attention (Rappel ID: ${rappel.id}) :\n\nClient : ${clientName} (${clientEntreprise})\n${uniqueKey}\n\nVeuillez vous connecter à la plateforme pour traiter ce rappel et planifier un éventuel rendez-vous.`;

          const htmlMessage = `
          <html>
          <head>
              <meta charset='utf-8'>
              <style>
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
                  .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
                  .header { background-color: #d97706; padding: 24px; text-align: center; }
                  .logo { font-size: 24px; font-weight: bold; color: #ffffff; letter-spacing: 0.5px; }
                  .logo span { color: #fef3c7; }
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
                      <h2>Rappel Commercial arrivé à Échéance</h2>
                      <p class='greeting'>Bonjour <strong>${commercial.name}</strong>,</p>
                      <p>Un rappel commercial arrivé à échéance requiert votre attention (Rappel ID: ${rappel.id}) :</p>
                      
                      <div class='details-box'>
                          <div class='detail-row'>
                              <span class='detail-label'>Client</span>
                              <span class='detail-value'>${clientName} (${clientEntreprise})</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Échéance</span>
                              <span class='detail-value'>${dateStr}</span>
                          </div>
                          <div class='detail-row'>
                              <span class='detail-label'>Service</span>
                              <span class='detail-value'>${rappel.services?.name || 'N/A'}</span>
                          </div>
                      </div>
                      <p>Veuillez vous connecter à la plateforme pour traiter ce rappel et planifier un éventuel rendez-vous.</p>
                  </div>
                  <div class='footer'>
                      Ce message a été généré automatiquement par l'application SalesCRM.
                  </div>
              </div>
          </body>
          </html>
          `;

          await this.prisma.notifications.create({
            data: {
              user_id: commercialId,
              titre,
              message: plainMessage,
              lu: false,
              created_at: now,
              updated_at: now,
            },
          });

          await this.mailService.sendMail(commercial.email, titre, htmlMessage);
          reminderAlerts++;
        }
      }
    }

    this.logger.log(
      `crm:check-schedules terminé: ${appointmentAlerts} RDV, ${reminderAlerts} rappels traités.`,
    );
    return { appointmentAlerts, reminderAlerts };
  }
}
