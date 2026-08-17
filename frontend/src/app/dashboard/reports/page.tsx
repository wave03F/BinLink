'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, Users, FileText } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { LoadingState } from '@/components/shared/loading-state';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';

const reportTypes = [
  { key: 'sales', label: 'Sales', icon: TrendingUp },
  { key: 'leads', label: 'Leads', icon: Users },
  { key: 'pipeline', label: 'Pipeline', icon: BarChart3 },
  { key: 'quotations', label: 'Quotations', icon: FileText },
];

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState('sales');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['reports', activeReport],
    queryFn: async () => {
      const res = await api.get(`/reports/${activeReport}`);
      return res.data.data || res.data;
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-0.5">Analyze your sales data</p>
      </div>

      {/* Report Type Tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1 w-fit">
        {reportTypes.map((rt) => (
          <button
            key={rt.key}
            onClick={() => setActiveReport(rt.key)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeReport === rt.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <rt.icon className="h-3.5 w-3.5" />
            {rt.label}
          </button>
        ))}
      </div>

      {/* Report Content */}
      <div className="rounded-xl border border-gray-100 bg-white p-6">
        {isLoading ? (
          <LoadingState />
        ) : isError ? (
          <ErrorState message="Failed to load report data" onRetry={() => refetch()} />
        ) : !data?.data || data.data.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No data available"
            description="Data will appear once you have records"
          />
        ) : (
          <ReportTable data={data.data} reportType={activeReport} />
        )}
      </div>
    </div>
  );
}

function ReportTable({ data, reportType }: { data: any[]; reportType: string }) {
  if (reportType === 'sales') {
    return (
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Total Deals</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Won</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Lost</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {data.map((row: any, i: number) => (
            <tr key={i}>
              <td className="py-3 text-sm font-medium text-gray-900">{row.period}</td>
              <td className="py-3 text-sm text-gray-600">{row.totalDeals}</td>
              <td className="py-3 text-sm text-emerald-600">{row.wonDeals}</td>
              <td className="py-3 text-sm text-red-600">{row.lostDeals}</td>
              <td className="py-3 text-sm font-medium text-gray-900">{formatCurrency(row.wonRevenue || 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (reportType === 'leads') {
    return (
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">New Leads</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Qualified</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Converted</th>
            <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">Lost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {data.map((row: any, i: number) => (
            <tr key={i}>
              <td className="py-3 text-sm font-medium text-gray-900">{row.period}</td>
              <td className="py-3 text-sm text-gray-600">{row.newLeads ?? row.total ?? '—'}</td>
              <td className="py-3 text-sm text-blue-600">{row.qualified ?? '—'}</td>
              <td className="py-3 text-sm text-emerald-600">{row.converted ?? '—'}</td>
              <td className="py-3 text-sm text-red-600">{row.lost ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // Generic table for pipeline and quotations
  if (Array.isArray(data) && data.length > 0) {
    const keys = Object.keys(data[0]).filter((k) => typeof data[0][k] !== 'object');
    return (
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              {keys.map((key) => (
                <th key={key} className="pb-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.map((row: any, i: number) => (
              <tr key={i}>
                {keys.map((key) => (
                  <td key={key} className="py-3 text-sm text-gray-600">
                    {typeof row[key] === 'number' && key.toLowerCase().includes('value')
                      ? formatCurrency(row[key])
                      : String(row[key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <EmptyState icon={BarChart3} title="No data" description="No report data available for this category" />
  );
}
