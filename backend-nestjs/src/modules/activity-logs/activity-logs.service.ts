import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { sanitizeUser } from '../../common/utils/sanitize-user.util';

@Injectable()
export class ActivityLogService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    userId?: number | bigint | null;
    action: string;
    tableName: string;
    recordId?: number | bigint | null;
    details?: any;
  }) {
    const now = new Date();
    const detailsStr =
      params.details !== undefined && params.details !== null
        ? typeof params.details === 'string'
          ? params.details
          : JSON.stringify(params.details)
        : null;

    return this.prisma.activity_logs.create({
      data: {
        user_id: params.userId ? BigInt(params.userId) : null,
        action: params.action,
        table_name: params.tableName,
        record_id: params.recordId ? BigInt(params.recordId) : null,
        details: detailsStr,
        created_at: now,
        updated_at: now,
      },
    });
  }

  async findAllPaginated(page = 1, perPage = 50, baseUrl = 'http://127.0.0.1:8000/api/activity-logs') {
    const pageNum = Math.max(1, Number(page) || 1);
    const skip = (pageNum - 1) * perPage;

    const [total, items] = await Promise.all([
      this.prisma.activity_logs.count(),
      this.prisma.activity_logs.findMany({
        skip,
        take: perPage,
        include: { users: true },
        orderBy: { created_at: 'desc' },
      }),
    ]);

    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const from = total > 0 ? skip + 1 : null;
    const to = total > 0 ? Math.min(skip + items.length, total) : null;

    const formattedData = items.map((item) => {
      let parsedDetails = null;
      if (item.details) {
        try {
          parsedDetails = JSON.parse(item.details);
        } catch {
          parsedDetails = item.details;
        }
      }
      const { users, ...rest } = item;
      return {
        ...rest,
        details: parsedDetails,
        user: users ? sanitizeUser(users) : null,
      };
    });

    const links = [
      {
        url: pageNum > 1 ? `${baseUrl}?page=${pageNum - 1}` : null,
        label: '&laquo; Previous',
        page: pageNum > 1 ? pageNum - 1 : null,
        active: false,
      },
      ...Array.from({ length: lastPage }, (_, i) => ({
        url: `${baseUrl}?page=${i + 1}`,
        label: `${i + 1}`,
        page: i + 1,
        active: i + 1 === pageNum,
      })),
      {
        url: pageNum < lastPage ? `${baseUrl}?page=${pageNum + 1}` : null,
        label: 'Next &raquo;',
        page: pageNum < lastPage ? pageNum + 1 : null,
        active: false,
      },
    ];

    return {
      current_page: pageNum,
      data: formattedData,
      first_page_url: `${baseUrl}?page=1`,
      from,
      last_page: lastPage,
      last_page_url: `${baseUrl}?page=${lastPage}`,
      links,
      next_page_url: pageNum < lastPage ? `${baseUrl}?page=${pageNum + 1}` : null,
      path: baseUrl,
      per_page: perPage,
      prev_page_url: pageNum > 1 ? `${baseUrl}?page=${pageNum - 1}` : null,
      to,
      total,
    };
  }
}

