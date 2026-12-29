'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';

export const StatusIndicator: React.FC<{ status: string; className?: string }> = ({
  status,
  className = 'w-6 h-6',
}) => {
  switch (status) {
    case 'healthy':
      return <CheckCircle className={`${className} text-[#6EC4A7]`} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={`${className} text-[#FFCA40]`} aria-hidden="true" />;
    case 'critical':
      return <XCircle className={`${className} text-[#E88D72]`} aria-hidden="true" />;
    default:
      return <Activity className={`${className} text-slate-400`} aria-hidden="true" />;
  }
};

export const MetricCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  status?: string;
  trend?: 'up' | 'down' | 'stable';
}> = React.memo(function MetricCard({ title, value, subtitle, icon, status, trend }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.65)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="rounded-xl border border-[#8BB8E8]/28 bg-[#8BB8E8]/12 p-2.5 text-[#8BB8E8]">
            {icon}
          </div>
          <div>
            <h3 className="text-xs font-medium text-slate-400">{title}</h3>
            <p className="text-xl sm:text-2xl font-semibold tabular-nums text-[#F8FAFC]">{value}</p>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
        </div>
        <div className="flex flex-col items-end space-y-1">
          {status && <StatusIndicator status={status} className="h-5 w-5" />}
          {trend && (
            <div className="flex items-center space-x-1">
              {trend === 'up' && <TrendingUp className="h-4 w-4 text-[#6EC4A7]" aria-hidden="true" />}
              {trend === 'down' && <TrendingDown className="h-4 w-4 text-[#E88D72]" aria-hidden="true" />}
              {trend === 'stable' && <BarChart3 className="h-4 w-4 text-[#8BB8E8]" aria-hidden="true" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export const AlertsList: React.FC<{
  alerts: Array<{ level: string; message: string; recommendation?: string }>;
  title: string;
}> = ({ alerts, title }) => (
  <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5 sm:p-6">
    <h3 className="mb-4 flex items-center text-base font-semibold text-[#F8FAFC]">
      <AlertTriangle className="mr-2 h-4 w-4 text-[#FFCA40]" aria-hidden="true" />
      {title}
    </h3>
    {alerts.length === 0 ? (
      <p className="py-4 text-center text-sm text-slate-400">No active alerts</p>
    ) : (
      <div className="space-y-2.5">
        {alerts.map((alert, index) => (
          <div
            key={index}
            className={`rounded-xl border border-l-4 p-3.5 ${
              alert.level === 'critical'
                ? 'border-[#E88D72]/30 border-l-[#E88D72] bg-[#E88D72]/12'
                : alert.level === 'warning'
                  ? 'border-[#FFCA40]/30 border-l-[#FFCA40] bg-[#FFCA40]/12'
                  : 'border-[#8BB8E8]/28 border-l-[#8BB8E8] bg-[#8BB8E8]/12'
            }`}
          >
            <p className="text-sm font-medium text-[#F8FAFC]">{alert.message}</p>
            {alert.recommendation && (
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">{alert.recommendation}</p>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);
