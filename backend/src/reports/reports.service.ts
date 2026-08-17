import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReportQueryDto } from './dto/report-query.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Sales Report - deals grouped by month within date range.
   */
  async salesReport(query: ReportQueryDto) {
    const { where, params } = this.buildDealFilters(query);

    const result = await this.dataSource.query(
      `
      SELECT
        TO_CHAR(d."createdAt", 'YYYY-MM') as period,
        COUNT(*) as total_deals,
        COUNT(*) FILTER (WHERE d.status = 'WON') as won_deals,
        COUNT(*) FILTER (WHERE d.status = 'LOST') as lost_deals,
        COUNT(*) FILTER (WHERE d.status = 'OPEN') as open_deals,
        COALESCE(SUM(d.value) FILTER (WHERE d.status = 'WON'), 0) as won_revenue,
        COALESCE(SUM(d.value), 0) as total_value
      FROM deals d
      WHERE d."deletedAt" IS NULL ${where}
      GROUP BY TO_CHAR(d."createdAt", 'YYYY-MM')
      ORDER BY period ASC
      `,
      params,
    );

    return {
      report: 'sales',
      filters: query,
      data: result.map((row: any) => ({
        period: row.period,
        totalDeals: Number(row.total_deals),
        wonDeals: Number(row.won_deals),
        lostDeals: Number(row.lost_deals),
        openDeals: Number(row.open_deals),
        wonRevenue: Number(row.won_revenue),
        totalValue: Number(row.total_value),
      })),
    };
  }

  /**
   * Lead Report - leads grouped by source and status.
   */
  async leadReport(query: ReportQueryDto) {
    const { where, params } = this.buildLeadFilters(query);

    const result = await this.dataSource.query(
      `
      SELECT
        ls.name as source_name,
        l.status,
        COUNT(*) as count
      FROM leads l
      LEFT JOIN lead_sources ls ON ls.id = l."sourceId"
      WHERE l."deletedAt" IS NULL ${where}
      GROUP BY ls.name, l.status
      ORDER BY ls.name ASC, l.status ASC
      `,
      params,
    );

    return {
      report: 'leads',
      filters: query,
      data: result.map((row: any) => ({
        source: row.source_name || 'Unknown',
        status: row.status,
        count: Number(row.count),
      })),
    };
  }

  /**
   * Conversion Report - lead to deal conversion rates.
   */
  async conversionReport(query: ReportQueryDto) {
    const { where, params } = this.buildLeadFilters(query);

    const result = await this.dataSource.query(
      `
      SELECT
        TO_CHAR(l."createdAt", 'YYYY-MM') as period,
        COUNT(*) as total_leads,
        COUNT(*) FILTER (WHERE l.status = 'CONVERTED') as converted,
        COUNT(*) FILTER (WHERE l.status = 'QUALIFIED') as qualified,
        COUNT(*) FILTER (WHERE l.status = 'LOST') as lost
      FROM leads l
      WHERE l."deletedAt" IS NULL ${where}
      GROUP BY TO_CHAR(l."createdAt", 'YYYY-MM')
      ORDER BY period ASC
      `,
      params,
    );

    return {
      report: 'conversion',
      filters: query,
      data: result.map((row: any) => {
        const total = Number(row.total_leads);
        const converted = Number(row.converted);
        const rate = total > 0 ? Math.round((converted / total) * 10000) / 100 : 0;
        return {
          period: row.period,
          totalLeads: total,
          converted,
          qualified: Number(row.qualified),
          lost: Number(row.lost),
          conversionRate: rate,
        };
      }),
    };
  }

  /**
   * Revenue Report - revenue by period and salesperson.
   */
  async revenueReport(query: ReportQueryDto) {
    const { where, params } = this.buildDealFilters(query);

    const result = await this.dataSource.query(
      `
      SELECT
        TO_CHAR(d."wonAt", 'YYYY-MM') as period,
        u.id as owner_id,
        u."firstName" as first_name,
        u."lastName" as last_name,
        COALESCE(SUM(d.value), 0) as revenue,
        COUNT(*) as deal_count
      FROM deals d
      LEFT JOIN users u ON u.id = d."ownerId"
      WHERE d."deletedAt" IS NULL AND d.status = 'WON' AND d."wonAt" IS NOT NULL ${where}
      GROUP BY TO_CHAR(d."wonAt", 'YYYY-MM'), u.id, u."firstName", u."lastName"
      ORDER BY period ASC, revenue DESC
      `,
      params,
    );

    return {
      report: 'revenue',
      filters: query,
      data: result.map((row: any) => ({
        period: row.period,
        ownerId: row.owner_id,
        ownerName: `${row.first_name} ${row.last_name}`,
        revenue: Number(row.revenue),
        dealCount: Number(row.deal_count),
      })),
    };
  }

  /**
   * Pipeline Report - current deals per stage.
   */
  async pipelineReport(query: ReportQueryDto) {
    const params: any[] = [];
    let stageFilter = '';
    let paramIdx = 1;

    if (query.stageId) {
      stageFilter = ` AND d."stageId" = $${paramIdx}`;
      params.push(query.stageId);
      paramIdx++;
    }
    if (query.ownerId) {
      stageFilter += ` AND d."ownerId" = $${paramIdx}`;
      params.push(query.ownerId);
      paramIdx++;
    }

    const result = await this.dataSource.query(
      `
      SELECT
        ps.name as stage_name,
        ps."order" as stage_order,
        ps.color,
        COUNT(d.id) as deal_count,
        COALESCE(SUM(d.value), 0) as total_value,
        COALESCE(AVG(d.value), 0) as avg_value
      FROM pipeline_stages ps
      LEFT JOIN deals d ON d."stageId" = ps.id AND d."deletedAt" IS NULL AND d.status = 'OPEN' ${stageFilter}
      WHERE ps."pipelineId" = (SELECT id FROM pipelines WHERE "isDefault" = true LIMIT 1)
      GROUP BY ps.name, ps."order", ps.color
      ORDER BY ps."order" ASC
      `,
      params,
    );

    return {
      report: 'pipeline',
      filters: query,
      data: result.map((row: any) => ({
        stageName: row.stage_name,
        stageOrder: Number(row.stage_order),
        color: row.color,
        dealCount: Number(row.deal_count),
        totalValue: Number(row.total_value),
        avgValue: Math.round(Number(row.avg_value) * 100) / 100,
      })),
    };
  }

  /**
   * Salesperson Performance Report.
   */
  async salespersonReport(query: ReportQueryDto) {
    const { where: dealWhere, params: dealParams } = this.buildDealFilters(query);

    const result = await this.dataSource.query(
      `
      SELECT
        u.id as user_id,
        u."firstName" as first_name,
        u."lastName" as last_name,
        (SELECT COUNT(*) FROM leads l WHERE l."ownerId" = u.id AND l."deletedAt" IS NULL) as total_leads,
        (SELECT COUNT(*) FROM deals d WHERE d."ownerId" = u.id AND d."deletedAt" IS NULL ${dealWhere}) as total_deals,
        (SELECT COUNT(*) FROM deals d WHERE d."ownerId" = u.id AND d.status = 'WON' AND d."deletedAt" IS NULL ${dealWhere}) as won_deals,
        (SELECT COALESCE(SUM(d.value), 0) FROM deals d WHERE d."ownerId" = u.id AND d.status = 'WON' AND d."deletedAt" IS NULL ${dealWhere}) as revenue,
        (SELECT COUNT(*) FROM quotations q WHERE q."createdBy" = u.id) as total_quotations,
        (SELECT COUNT(*) FROM quotations q WHERE q."createdBy" = u.id AND q.status = 'ACCEPTED') as accepted_quotations
      FROM users u
      WHERE u."deletedAt" IS NULL AND u.status = 'ACTIVE'
      ${query.ownerId ? `AND u.id = $${dealParams.length + 1}` : ''}
      ORDER BY revenue DESC
      `,
      query.ownerId ? [...dealParams, query.ownerId] : dealParams,
    );

    return {
      report: 'salesperson',
      filters: query,
      data: result.map((row: any, index: number) => ({
        rank: index + 1,
        userId: row.user_id,
        name: `${row.first_name} ${row.last_name}`,
        totalLeads: Number(row.total_leads),
        totalDeals: Number(row.total_deals),
        wonDeals: Number(row.won_deals),
        revenue: Number(row.revenue),
        totalQuotations: Number(row.total_quotations),
        acceptedQuotations: Number(row.accepted_quotations),
      })),
    };
  }

  /**
   * Quotation Report - quotations by status and period.
   */
  async quotationReport(query: ReportQueryDto) {
    const params: any[] = [];
    let where = '';
    let paramIdx = 1;

    if (query.dateFrom) {
      where += ` AND q."createdAt" >= $${paramIdx}`;
      params.push(query.dateFrom);
      paramIdx++;
    }
    if (query.dateTo) {
      where += ` AND q."createdAt" <= $${paramIdx}::date + interval '1 day'`;
      params.push(query.dateTo);
      paramIdx++;
    }
    if (query.ownerId) {
      where += ` AND q."createdBy" = $${paramIdx}`;
      params.push(query.ownerId);
      paramIdx++;
    }
    if (query.customerId) {
      where += ` AND q."customerId" = $${paramIdx}`;
      params.push(query.customerId);
      paramIdx++;
    }

    const result = await this.dataSource.query(
      `
      SELECT
        q.status,
        COUNT(*) as count,
        COALESCE(SUM(q.total), 0) as total_value
      FROM quotations q
      WHERE 1=1 ${where}
      GROUP BY q.status
      ORDER BY q.status ASC
      `,
      params,
    );

    return {
      report: 'quotation',
      filters: query,
      data: result.map((row: any) => ({
        status: row.status,
        count: Number(row.count),
        totalValue: Number(row.total_value),
      })),
    };
  }

  // ---- Filter Helpers ----

  private buildDealFilters(query: ReportQueryDto): { where: string; params: any[] } {
    const params: any[] = [];
    let where = '';
    let paramIdx = 1;

    if (query.dateFrom) {
      where += ` AND d."createdAt" >= $${paramIdx}`;
      params.push(query.dateFrom);
      paramIdx++;
    }
    if (query.dateTo) {
      where += ` AND d."createdAt" <= $${paramIdx}::date + interval '1 day'`;
      params.push(query.dateTo);
      paramIdx++;
    }
    if (query.ownerId) {
      where += ` AND d."ownerId" = $${paramIdx}`;
      params.push(query.ownerId);
      paramIdx++;
    }
    if (query.customerId) {
      where += ` AND d."customerId" = $${paramIdx}`;
      params.push(query.customerId);
      paramIdx++;
    }
    if (query.stageId) {
      where += ` AND d."stageId" = $${paramIdx}`;
      params.push(query.stageId);
      paramIdx++;
    }

    return { where, params };
  }

  private buildLeadFilters(query: ReportQueryDto): { where: string; params: any[] } {
    const params: any[] = [];
    let where = '';
    let paramIdx = 1;

    if (query.dateFrom) {
      where += ` AND l."createdAt" >= $${paramIdx}`;
      params.push(query.dateFrom);
      paramIdx++;
    }
    if (query.dateTo) {
      where += ` AND l."createdAt" <= $${paramIdx}::date + interval '1 day'`;
      params.push(query.dateTo);
      paramIdx++;
    }
    if (query.ownerId) {
      where += ` AND l."ownerId" = $${paramIdx}`;
      params.push(query.ownerId);
      paramIdx++;
    }
    if (query.sourceId) {
      where += ` AND l."sourceId" = $${paramIdx}`;
      params.push(query.sourceId);
      paramIdx++;
    }
    if (query.customerId) {
      where += ` AND l."customerId" = $${paramIdx}`;
      params.push(query.customerId);
      paramIdx++;
    }

    return { where, params };
  }
}
