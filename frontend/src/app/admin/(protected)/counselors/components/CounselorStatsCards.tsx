'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { FiActivity, FiStar, FiUsers } from 'react-icons/fi';
import { useAdminCounselors } from '@/hooks/useCounselors';

export function CounselorStatsCards() {
  const { data } = useAdminCounselors({ page: 1, page_size: 500 });

  const stats = useMemo(() => {
    const allCounselors = data?.counselors || [];
    return [
      {
        label: 'Total counselors',
        value: data?.total || 0,
        icon: FiUsers,
        color: 'from-blue-500 to-cyan-500',
      },
      {
        label: 'Available',
        value: allCounselors.filter((p) => p.is_available).length,
        icon: FiActivity,
        color: 'from-green-500 to-emerald-500',
      },
      {
        label: 'Average Rating',
        value: allCounselors.length
          ? (
              allCounselors.reduce((acc, p) => acc + p.rating, 0) /
              allCounselors.length
            ).toFixed(1)
          : '0.0',
        icon: FiStar,
        color: 'from-yellow-500 to-orange-500',
      },
    ];
  }, [data]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6 hover:bg-white/10 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/70 text-sm mb-1">{stat.label}</p>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
            </div>
            <div
              className={`p-3 rounded-lg bg-linear-to-br ${stat.color} group-hover:scale-110 transition-transform`}
            >
              <stat.icon className="w-6 h-6 text-white" />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
