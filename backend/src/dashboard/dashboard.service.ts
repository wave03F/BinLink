import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Main dashboard statistics.
   */
  async getOverview() {
    const [customers, leads, deals, wonDeals, revenue] = await Promise.all([
      this.dataSource.query(`SELECT COUNT(*) as count FROM customers WHERE "deletedAt" IS NULL`),
      this.dataSource.query(`SELECT COUNT(*) as count FROM leads WHERE "deletedAt" IS NULL`),
      this.dataSource.query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'OPEN') as open_deals,
          COUNT(*) FILTER (WHERE status = 'WON') as won_deals,
          COUNT(*) FILTER (WHERE status = 'LOST') as lost_deals,
          COUNT(*) as total_deals
        FROM deals WHERE "deletedAt" IS NULL
      `),
      this.dataSource.query(`
        SELECT COALESCE(SUM(value), 0) as won_revenue
        FROM deals WHERE status = 'WON' AND "deletedAt" IS NULL
      `),
      this.dataSource.query(`
        SELECT COALESCE(SUM(value), 0) as pipeline_value
        FROM deals WHERE status = 'OPEN' AND "deletedAt" IS NULL
      `),
    ]);

    const totalDeals = Number(deals[0]?.total_deals || 0);
    const wonCount = Number(deals[0]?.won_deals || 0);
    const lostCount = Number(deals[0]?.lost_deals || 0);
    const closedDeals = wonCount + lostCount;
    const conversionRate = closedDeals > 0 ? Math.round((wonCount / closedDeals) * 10000) / 100 : 0;
    const wonRevenue = Number(wonDeals[0]?.won_revenue || 0);
    const averageDealSize = wonCount > 0 ? Math.round((wonRevenue / wonCount) * 100) / 100 : 0;

    return {
      totalCustomers: Number(customers[0]?.count || 0),
      totalLeads: Number(leads[0]?.count || 0),
      totalDeals,
      openDeals: Number(deals[0]?.open_deals || 0),
      wonDeals: wonCount,
      lostDeals: lostCount,
      pipelineValue: Number(revenue[0]?.pipeline_value || 0),
      wonRevenue,
      conversionRate,
      averageDealSize,
    };
  }

  /**
   * Pipeline overview - deals grouped by stage with counts and values.
   */
  async getPipelineOverview(pipelineId?: string) {
    const params: any[] = [];

    if (pipelineId) {
      params.push(pipelineId);
    }

    const result = await this.dataSource.query(
      `
      SELECT
        ps.id as stage_id,
        ps.name as stage_name,
        ps."order" as stage_order,
        ps.color as stage_color,
        ps.probability as stage_probability,
        ps."isWon" as is_won,
        ps."isLost" as is_lost,
        COUNT(d.id) as deal_count,
        COALESCE(SUM(d.value), 0) as total_value
      FROM pipeline_stages ps
      LEFT JOIN deals d ON d."stageId" = ps.id AND d."deletedAt" IS NULL AND d.status = 'OPEN'
      WHERE ps."pipelineId" = ${pipelineId ? '$1' : '(SELECT id FROM pipelines WHERE "isDefault" = true LIMIT 1)'}
      GROUP BY ps.id, ps.name, ps."order", ps.color, ps.probability, ps."isWon", ps."isLost"
      ORDER BY ps."order" ASC
      `,
      params,
    );

    return {
      stages: result.map((row: any) => ({
        id: row.stage_id,
        name: row.stage_name,
        order: Number(row.stage_order),
        color: row.stage_color,
        probability: Number(row.stage_probability),
        isWon: row.is_won,
        isLost: row.is_lost,
        dealCount: Number(row.deal_count),
        totalValue: Number(row.total_value),
      })),
    };
  }

  /**
   * Sales performance - per salesperson stats.
   */
  async getSalesPerformance() {
    const result = await this.dataSource.query(`
      SELECT
        u.id as user_id,
        u."firstName" as first_name,
        u."lastName" as last_name,
        u.email,
        (SELECT COUNT(*) FROM leads l WHERE l."ownerId" = u.id AND l."deletedAt" IS NULL) as total_leads,
        (SELECT COUNT(*) FROM leads l WHERE l."ownerId" = u.id AND l.status = 'QUALIFIED' AND l."deletedAt" IS NULL) as qualified_leads,
        (SELECT COUNT(*) FROM deals d WHERE d."ownerId" = u.id AND d."deletedAt" IS NULL) as total_deals,
        (SELECT COUNT(*) FROM deals d WHERE d."ownerId" = u.id AND d.status = 'WON' AND d."deletedAt" IS NULL) as won_deals,
        (SELECT COUNT(*) FROM deals d WHERE d."ownerId" = u.id AND d.status = 'LOST' AND d."deletedAt" IS NULL) as lost_deals,
        (SELECT COALESCE(SUM(d.value), 0) FROM deals d WHERE d."ownerId" = u.id AND d.status = 'WON' AND d."deletedAt" IS NULL) as revenue
      FROM users u
      WHERE u."deletedAt" IS NULL AND u.status = 'ACTIVE'
      ORDER BY revenue DESC
    `);

    return {
      salespeople: result.map((row: any, index: number) => {
        const won = Number(row.won_deals);
        const lost = Number(row.lost_deals);
        const closed = won + lost;
        const conversionRate = closed > 0 ? Math.round((won / closed) * 10000) / 100 : 0;

        return {
          rank: index + 1,
          userId: row.user_id,
          firstName: row.first_name,
          lastName: row.last_name,
          email: row.email,
          totalLeads: Number(row.total_leads),
          qualifiedLeads: Number(row.qualified_leads),
          totalDeals: Number(row.total_deals),
          wonDeals: won,
          lostDeals: lost,
          revenue: Number(row.revenue),
          conversionRate,
        };
      }),
    };
  }

  /**
   * Recent activities for the dashboard feed.
   */
  async getRecentActivities(limit = 10) {
    const result = await this.dataSource.query(
      `
      SELECT
        a.id, a.type, a.title,
        a."relatedType" as related_type,
        a."relatedId" as related_id,
        a."createdAt" as created_at,
        a."createdBy" as created_by,
        u."firstName" as first_name,
        u."lastName" as last_name
      FROM activities a
      LEFT JOIN users u ON u.id = a."createdBy"
      ORDER BY a."createdAt" DESC
      LIMIT $1
      `,
      [limit],
    );

    return {
      activities: result.map((row: any) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        relatedType: row.related_type,
        relatedId: row.related_id,
        createdAt: row.created_at,
        createdBy: {
          id: row.created_by,
          firstName: row.first_name,
          lastName: row.last_name,
        },
      })),
    };
  }
}
