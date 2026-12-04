import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatPeriodDate(dateStr: string): string {
  const parts = dateStr.split('-');
  const m = parseInt(parts[1], 10) - 1;
  const d = parts[2];
  return `${d} ${MONTHS[m]}`;
}

function formatDateKey(d: Date): string {
  return d.toISOString().split('T')[0];
}

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardStats(filters: any, user: any) {
    const commercialId =
      user.role === 'commercial'
        ? Number(user.id)
        : filters.commercial_id
          ? Number(filters.commercial_id)
          : null;

    const summary = await this.calculateConversionSummary(filters, commercialId);
    const periodData = await this.calculatePeriodStats(filters, commercialId);
    const regionData = await this.calculateRegionStats(filters, commercialId);
    const commercialData = await this.calculateCommercialStats(filters, commercialId);
    const serviceData = await this.calculateServiceStats(filters, commercialId);

    return {
      summary,
      period_data: periodData,
      region_data: regionData,
      commercial_data: commercialData,
      service_data: serviceData,
    };
  }

  private buildContactWhere(filters: any, commercialId: number | null) {
    const where: any = {};
    if (commercialId !== null) {
      where.commercial_id = BigInt(commercialId);
    }
    if (filters.region) {
      where.clients = { region: filters.region };
    }
    if (filters.service_id) {
      where.service_id = BigInt(filters.service_id);
    }
    if (filters.type_contact) {
      where.type_contact = filters.type_contact;
    }
    if (filters.avis) {
      where.avis = filters.avis;
    }
    if (filters.start_date || filters.end_date) {
      where.date_contact = {};
      if (filters.start_date) {
        where.date_contact.gte = new Date(filters.start_date);
      }
      if (filters.end_date) {
        where.date_contact.lte = new Date(filters.end_date);
      }
    }
    return where;
  }

  private buildRdvWhere(filters: any, commercialId: number | null) {
    const where: any = {};
    if (commercialId !== null) {
      where.commercial_id = BigInt(commercialId);
    }
    if (filters.region) {
      where.clients = { region: filters.region };
    }
    if (filters.service_id) {
      where.service_id = BigInt(filters.service_id);
    }
    if (filters.etat) {
      where.etat = filters.etat;
    }
    if (filters.start_date || filters.end_date) {
      where.date_rdv = {};
      if (filters.start_date) {
        where.date_rdv.gte = new Date(filters.start_date);
      }
      if (filters.end_date) {
        where.date_rdv.lte = new Date(filters.end_date);
      }
    }
    return where;
  }

  private async calculateConversionSummary(filters: any, commercialId: number | null) {
    const contactWhere = this.buildContactWhere(filters, commercialId);
    const rdvWhere = this.buildRdvWhere(filters, commercialId);

    const totalContacts = await this.prisma.contacts.count({ where: contactWhere });
    const totalAppointments = await this.prisma.rendez_vous.count({ where: rdvWhere });

    const validatedSales = await this.prisma.rendez_vous.count({
      where: {
        ...rdvWhere,
        etat: 'Réalisé',
        resultat: 'Validé',
      },
    });

    const conversionRate =
      totalAppointments > 0
        ? Math.round(((validatedSales / totalAppointments) * 100) * 100) / 100
        : 0;

    return {
      total_contacts: totalContacts,
      total_appointments: totalAppointments,
      validated_sales: validatedSales,
      conversion_rate: conversionRate,
    };
  }

  private async calculatePeriodStats(filters: any, commercialId: number | null) {
    const contactWhere = this.buildContactWhere(filters, commercialId);
    const rdvWhere = this.buildRdvWhere(filters, commercialId);

    const [contacts, rdvs] = await Promise.all([
      this.prisma.contacts.findMany({
        where: contactWhere,
        select: { date_contact: true },
        orderBy: { date_contact: 'asc' },
      }),
      this.prisma.rendez_vous.findMany({
        where: rdvWhere,
        select: { date_rdv: true },
        orderBy: { date_rdv: 'asc' },
      }),
    ]);

    const contactsGrouped: Record<string, number> = {};
    for (const c of contacts) {
      const key = formatDateKey(c.date_contact);
      contactsGrouped[key] = (contactsGrouped[key] || 0) + 1;
    }

    const rdvsGrouped: Record<string, number> = {};
    for (const r of rdvs) {
      const key = formatDateKey(r.date_rdv);
      rdvsGrouped[key] = (rdvsGrouped[key] || 0) + 1;
    }

    const allDates = Array.from(
      new Set([...Object.keys(contactsGrouped), ...Object.keys(rdvsGrouped)]),
    ).sort();

    let timeline = allDates.map((date) => ({
      period: formatPeriodDate(date),
      contacts: contactsGrouped[date] || 0,
      appointments: rdvsGrouped[date] || 0,
    }));

    if (!filters.start_date && !filters.end_date && timeline.length > 15) {
      timeline = timeline.slice(-15);
    }

    return timeline;
  }

  private async calculateRegionStats(filters: any, commercialId: number | null) {
    const rdvWhere: any = {};
    if (commercialId !== null) {
      rdvWhere.commercial_id = BigInt(commercialId);
    } else if (filters.commercial_id) {
      rdvWhere.commercial_id = BigInt(filters.commercial_id);
    }

    if (filters.service_id) {
      rdvWhere.service_id = BigInt(filters.service_id);
    }
    if (filters.etat) {
      rdvWhere.etat = filters.etat;
    }
    if (filters.start_date || filters.end_date) {
      rdvWhere.date_rdv = {};
      if (filters.start_date) {
        rdvWhere.date_rdv.gte = new Date(filters.start_date);
      }
      if (filters.end_date) {
        rdvWhere.date_rdv.lte = new Date(filters.end_date);
      }
    }

    const rdvs = await this.prisma.rendez_vous.findMany({
      where: rdvWhere,
      include: { clients: true },
    });

    const regionCounts: Record<string, number> = {};
    for (const rdv of rdvs) {
      const region = rdv.clients?.region;
      if (region) {
        regionCounts[region] = (regionCounts[region] || 0) + 1;
      }
    }

    return Object.entries(regionCounts).map(([name, value]) => ({
      name,
      value,
    }));
  }

  private async calculateCommercialStats(filters: any, commercialId: number | null) {
    const userWhere: any = { role: 'commercial' };
    if (commercialId !== null) {
      userWhere.id = BigInt(commercialId);
    }

    const commerciaux = await this.prisma.users.findMany({
      where: userWhere,
      orderBy: { name: 'asc' },
    });

    const perfData: any[] = [];

    for (const comm of commerciaux) {
      const cWhere: any = { commercial_id: comm.id };
      if (filters.start_date || filters.end_date) {
        cWhere.date_contact = {};
        if (filters.start_date) cWhere.date_contact.gte = new Date(filters.start_date);
        if (filters.end_date) cWhere.date_contact.lte = new Date(filters.end_date);
      }
      if (filters.service_id) {
        cWhere.service_id = BigInt(filters.service_id);
      }
      const contactsCount = await this.prisma.contacts.count({ where: cWhere });

      const rWhere: any = { commercial_id: comm.id };
      if (filters.start_date || filters.end_date) {
        rWhere.date_rdv = {};
        if (filters.start_date) rWhere.date_rdv.gte = new Date(filters.start_date);
        if (filters.end_date) rWhere.date_rdv.lte = new Date(filters.end_date);
      }
      if (filters.service_id) {
        rWhere.service_id = BigInt(filters.service_id);
      }

      const rdvCount = await this.prisma.rendez_vous.count({ where: rWhere });
      const validatedCount = await this.prisma.rendez_vous.count({
        where: {
          ...rWhere,
          etat: 'Réalisé',
          resultat: 'Validé',
        },
      });

      perfData.push({
        name: comm.name,
        contacts: contactsCount,
        appointments: rdvCount,
        validated: validatedCount,
      });
    }

    return perfData;
  }

  private async calculateServiceStats(filters: any, commercialId: number | null) {
    const rdvWhere: any = {};
    if (commercialId !== null) {
      rdvWhere.commercial_id = BigInt(commercialId);
    } else if (filters.commercial_id) {
      rdvWhere.commercial_id = BigInt(filters.commercial_id);
    }

    if (filters.region) {
      rdvWhere.clients = { region: filters.region };
    }

    if (filters.start_date || filters.end_date) {
      rdvWhere.date_rdv = {};
      if (filters.start_date) {
        rdvWhere.date_rdv.gte = new Date(filters.start_date);
      }
      if (filters.end_date) {
        rdvWhere.date_rdv.lte = new Date(filters.end_date);
      }
    }

    const rdvs = await this.prisma.rendez_vous.findMany({
      where: rdvWhere,
      include: { services: true },
    });

    const serviceStats: Record<string, { appointments: number; sales: number }> = {};

    for (const rdv of rdvs) {
      const serviceName = rdv.services?.name;
      if (!serviceName) continue;

      if (!serviceStats[serviceName]) {
        serviceStats[serviceName] = { appointments: 0, sales: 0 };
      }

      serviceStats[serviceName].appointments++;
      if (rdv.etat === 'Réalisé' && rdv.resultat === 'Validé') {
        serviceStats[serviceName].sales++;
      }
    }

    const result = Object.entries(serviceStats).map(([name, data]) => ({
      name,
      appointments: data.appointments,
      sales: data.sales,
    }));

    result.sort((a, b) => b.sales - a.sales);

    return result;
  }
}
