'use client';

import React from 'react';
import { motion } from 'framer-motion';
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
      return <CheckCircle className={`${className} text-green-500`} />;
    case 'warning':
      return <AlertTriangle className={`${className} text-yellow-500`} />;
    case 'critical':
      return <XCircle className={`${className} text-red-500`} />;
    default:
      return <Activity className={`${className} text-white/40`} />;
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="rounded-lg bg-blue-50 p-2 text-blue-600">{icon}</div>
          <div>
            <h3 className="text-sm font-medium text-white/70">{title}</h3>
            <p className="text-2xl font-bold text-white">{value}</p>
            {subtitle && <p className="text-sm text-white/40">{subtitle}</p>}
          </div>
        </div>
        <div className="flex flex-col items-end space-y-1">
          {status && <StatusIndicator status={status} className="h-5 w-5" />}
          {trend && (
            <div className="flex items-center space-x-1">
              {trend === 'up' && <TrendingUp className="h-4 w-4 text-green-500" />}
              {trend === 'down' && <TrendingDown className="h-4 w-4 text-red-500" />}
              {trend === 'stable' && <BarChart3 className="h-4 w-4 text-blue-500" />}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

export const AlertsList: React.FC<{
  alerts: Array<{ level: string; message: string; recommendation?: string }>;
  title: string;
}> = ({ alerts, title }) => (
  <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
    <h3 className="mb-4 flex items-center text-lg font-semibold text-white">
      <AlertTriangle className="mr-2 h-5 w-5 text-yellow-500" />
      {title}
    </h3>
    {alerts.length === 0 ? (
      <p className="py-4 text-center text-white/40">No active alerts</p>
    ) : (
      <div className="space-y-3">
        {alerts.map((alert, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`rounded-lg border-l-4 p-3 ${
              alert.level === 'critical'
                ? 'border-red-400 bg-red-50'
                : alert.level === 'warning'
                  ? 'border-yellow-400 bg-yellow-50'
                  : 'border-blue-400 bg-blue-50'
            }`}
          >
            <p className="font-medium text-white">{alert.message}</p>
            {alert.recommendation && (
              <p className="mt-1 text-sm text-white/70">{alert.recommendation}</p>
            )}
          </motion.div>
        ))}
      </div>
    )}
  </div>
);
