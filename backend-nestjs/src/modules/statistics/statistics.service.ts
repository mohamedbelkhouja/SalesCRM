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

    const [summary, periodData, regionData, commercialData, serviceData] =
      await Promise.all([
        this.calculateConversionSummary(filters, commercialId),
        this.calculatePeriodStats(filters, commercialId),
        this.calculateRegionStats(filters, commercialId),
        this.calculateCommercialStats(filters, commercialId),
        this.calculateServiceStats(filters, commercialId),
      ]);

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

    const [totalContacts, totalAppointments, validatedSales] = await Promise.all([
      this.prisma.contacts.count({ where: contactWhere }),
      this.prisma.rendez_vous.count({ where: rdvWhere }),
      this.prisma.rendez_vous.count({
        where: {
          ...rdvWhere,
          etat: 'Réalisé',
          resultat: 'Validé',
        },
      }),
    ]);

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

    const [contactGroups, rdvGroups] = await Promise.all([
      this.prisma.contacts.groupBy({
        by: ['date_contact'],
        where: contactWhere,
        _count: { _all: true },
        orderBy: { date_contact: 'asc' },
      }),
      this.prisma.rendez_vous.groupBy({
        by: ['date_rdv'],
        where: rdvWhere,
        _count: { _all: true },
        orderBy: { date_rdv: 'asc' },
      }),
    ]);

    const contactsGrouped: Record<string, number> = {};
    for (const c of contactGroups) {
      const key = formatDateKey(c.date_contact);
      contactsGrouped[key] = (contactsGrouped[key] || 0) + c._count._all;
    }

    const rdvsGrouped: Record<string, number> = {};
    for (const r of rdvGroups) {
      const key = formatDateKey(r.date_rdv);
      rdvsGrouped[key] = (rdvsGrouped[key] || 0) + r._count._all;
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

    const groupedByClient = await this.prisma.rendez_vous.groupBy({
      by: ['client_id'],
      where: rdvWhere,
      _count: { _all: true },
    });

    if (groupedByClient.length === 0) {
      return [];
    }

    const clients = await this.prisma.clients.findMany({
      where: { id: { in: groupedByClient.map((g) => g.client_id) } },
      select: { id: true, region: true },
    });

    const regionByClientId = new Map<string, string>();
    for (const client of clients) {
      if (client.region) {
        regionByClientId.set(client.id.toString(), client.region);
      }
    }

    const regionCounts: Record<string, number> = {};
    for (const g of groupedByClient) {
      const region = regionByClientId.get(g.client_id.toString());
      if (region) {
        regionCounts[region] = (regionCounts[region] || 0) + g._count._all;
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

    const cWhere: any = {};
    if (commercialId !== null) {
      cWhere.commercial_id = BigInt(commercialId);
    }
    if (filters.start_date || filters.end_date) {
      cWhere.date_contact = {};
      if (filters.start_date) cWhere.date_contact.gte = new Date(filters.start_date);
      if (filters.end_date) cWhere.date_contact.lte = new Date(filters.end_date);
    }
    if (filters.service_id) {
      cWhere.service_id = BigInt(filters.service_id);
    }

    const rWhere: any = {};
    if (commercialId !== null) {
      rWhere.commercial_id = BigInt(commercialId);
    }
    if (filters.start_date || filters.end_date) {
      rWhere.date_rdv = {};
      if (filters.start_date) rWhere.date_rdv.gte = new Date(filters.start_date);
      if (filters.end_date) rWhere.date_rdv.lte = new Date(filters.end_date);
    }
    if (filters.service_id) {
      rWhere.service_id = BigInt(filters.service_id);
    }

    const [commerciaux, contactGroups, rdvGroups, validatedGroups] = await Promise.all([
      this.prisma.users.findMany({
        where: userWhere,
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.contacts.groupBy({
        by: ['commercial_id'],
        where: cWhere,
        _count: { _all: true },
      }),
      this.prisma.rendez_vous.groupBy({
        by: ['commercial_id'],
        where: rWhere,
        _count: { _all: true },
      }),
      this.prisma.rendez_vous.groupBy({
        by: ['commercial_id'],
        where: {
          ...rWhere,
          etat: 'Réalisé',
          resultat: 'Validé',
        },
        _count: { _all: true },
      }),
    ]);

    const contactsByComm = new Map(
      contactGroups.map((g) => [g.commercial_id.toString(), g._count._all]),
    );
    const rdvsByComm = new Map(
      rdvGroups.map((g) => [g.commercial_id.toString(), g._count._all]),
    );
    const validatedByComm = new Map(
      validatedGroups.map((g) => [g.commercial_id.toString(), g._count._all]),
    );

    return commerciaux.map((comm) => {
      const key = comm.id.toString();
      return {
        name: comm.name,
        contacts: contactsByComm.get(key) || 0,
        appointments: rdvsByComm.get(key) || 0,
        validated: validatedByComm.get(key) || 0,
      };
    });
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

    const [groupedAll, groupedValidated, servicesList] = await Promise.all([
      this.prisma.rendez_vous.groupBy({
        by: ['service_id'],
        where: rdvWhere,
        _count: { _all: true },
      }),
      this.prisma.rendez_vous.groupBy({
        by: ['service_id'],
        where: {
          ...rdvWhere,
          etat: 'Réalisé',
          resultat: 'Validé',
        },
        _count: { _all: true },
      }),
      this.prisma.services.findMany({
        select: { id: true, name: true },
      }),
    ]);

    const serviceNameById = new Map(
      servicesList.map((s) => [s.id.toString(), s.name]),
    );
    const validatedByService = new Map(
      groupedValidated.map((g) => [g.service_id.toString(), g._count._all]),
    );

    const result: { name: string; appointments: number; sales: number }[] = [];
    for (const g of groupedAll) {
      const key = g.service_id.toString();
      const name = serviceNameById.get(key);
      if (!name) continue;
      result.push({
        name,
        appointments: g._count._all,
        sales: validatedByService.get(key) || 0,
      });
    }

    result.sort((a, b) => b.sales - a.sales);

    return result;
  }
}
