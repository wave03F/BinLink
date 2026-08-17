'use client';

import { motion } from 'framer-motion';
import { Users, Target, Handshake, DollarSign, ArrowUpRight, TrendingDown } from 'lucide-react';
import { useDashboardOverview, usePipelineOverview } from '@/hooks/use-dashboard';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { formatCurrency } from '@/lib/utils';
import { PageTransition, StaggerList, StaggerItem, AnimatedCard, AnimatedNumber, staggerContainer, staggerItem } from '@/components/shared/animations';

export default function DashboardPage() {
  const { data: overview, isLoading, isError, refetch } = useDashboardOverview();
  const { data: pipeline } = usePipelineOverview();

  if (isLoading) return <LoadingState className="min-h-[50vh]" />;
  if (isError) return <ErrorState message="Failed to load dashboard" onRetry={() => refetch()} />;

  const stats = [
    { label: 'Total Customers', value: overview?.totalCustomers || 0, icon: Users, color: 'blue' },
    { label: 'Active Leads', value: overview?.totalLeads || 0, icon: Target, color: 'purple' },
    { label: 'Open Deals', value: overview?.openDeals || 0, icon: Handshake, color: 'amber' },
    { label: 'Won Revenue', value: formatCurrency(overview?.wonRevenue || 0), icon: DollarSign, color: 'green' },
  ];

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Overview of your sales performance</p>
        </motion.div>

        {/* Stats Cards with stagger */}
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {stats.map((stat, i) => (
            <AnimatedCard key={stat.label} className="rounded-xl border border-gray-100 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-gray-500">{stat.label}</span>
                <motion.div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${colorMap[stat.color]}`}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.2 + i * 0.1, type: 'spring', stiffness: 200 }}
                >
                  <stat.icon className="h-4 w-4" />
                </motion.div>
              </div>
              <AnimatedNumber value={stat.value} className="mt-2 text-2xl font-semibold text-gray-900 block" />
            </AnimatedCard>
          ))}
        </motion.div>

        {/* Metric Cards */}
        <motion.div
          className="grid gap-4 sm:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <MetricCard
            label="Conversion Rate"
            value={`${overview?.conversionRate || 0}%`}
            subtitle="Won / (Won + Lost)"
            trend={(overview?.conversionRate || 0) > 50 ? 'up' : 'down'}
          />
          <MetricCard
            label="Avg Deal Size"
            value={formatCurrency(overview?.averageDealSize || 0)}
            subtitle="Average won deal value"
            trend="up"
          />
          <MetricCard
            label="Pipeline Value"
            value={formatCurrency(overview?.pipelineValue || 0)}
            subtitle={`${overview?.openDeals || 0} open deals`}
            trend="up"
          />
        </motion.div>

        {/* Pipeline Overview */}
        <motion.div
          className="rounded-xl border border-gray-100 bg-white p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
        >
          <h2 className="text-[15px] font-semibold text-gray-900 mb-4">Pipeline Overview</h2>
          {pipeline?.stages && pipeline.stages.length > 0 ? (
            <motion.div
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              {pipeline.stages.map((stage: any) => (
                <motion.div
                  key={stage.id || stage.name}
                  variants={staggerItem}
                  whileHover={{ scale: 1.03 }}
                  className="rounded-lg border border-gray-100 p-3 transition-colors hover:border-gray-200"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <motion.div
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: stage.color || '#6B7280' }}
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                    />
                    <span className="text-xs font-medium text-gray-600">{stage.name || stage.stageName}</span>
                  </div>
                  <p className="text-lg font-semibold text-gray-900">{stage.dealCount || 0}</p>
                  <p className="text-xs text-gray-500">{formatCurrency(stage.totalValue || 0)}</p>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <p className="text-sm text-gray-400">No pipeline data available</p>
          )}
        </motion.div>
      </div>
    </PageTransition>
  );
}

function MetricCard({ label, value, subtitle, trend }: { label: string; value: string; subtitle: string; trend: 'up' | 'down' }) {
  return (
    <AnimatedCard className="rounded-xl border border-gray-100 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-gray-500">{label}</span>
        <motion.div
          animate={trend === 'up' ? { y: [0, -2, 0] } : { y: [0, 2, 0] }}
          transition={{ repeat: Infinity, repeatDelay: 3, duration: 1 }}
        >
          {trend === 'up' ? (
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-400" />
          )}
        </motion.div>
      </div>
      <AnimatedNumber value={value} className="mt-2 text-2xl font-semibold text-gray-900 block" />
      <p className="mt-0.5 text-xs text-gray-400">{subtitle}</p>
    </AnimatedCard>
  );
}
