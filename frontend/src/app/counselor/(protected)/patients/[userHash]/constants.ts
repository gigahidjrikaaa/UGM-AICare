import { FiClock, FiMapPin, FiVideo } from 'react-icons/fi';

export const severityColors: Record<string, string> = {
  critical: 'bg-red-500/20 text-red-300 border-red-500/30',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  med: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  low: 'bg-green-500/20 text-green-300 border-green-500/30',
};

export const caseStatusColors: Record<string, string> = {
  new: 'bg-purple-500/20 text-purple-300',
  in_progress: 'bg-blue-500/20 text-blue-300',
  waiting: 'bg-yellow-500/20 text-yellow-300',
  resolved: 'bg-emerald-500/20 text-emerald-300',
  closed: 'bg-gray-500/20 text-gray-300',
};

export const patientStatusColors: Record<string, string> = {
  active: 'bg-green-500/20 text-green-300 border-green-500/30',
  inactive: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  discharged: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
};

export const planStatusColors: Record<string, string> = {
  active: 'bg-green-500/20 text-green-300 border-green-500/30',
  completed: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  archived: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  expired: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
};

export const aptStatusColors: Record<string, string> = {
  scheduled: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  completed: 'bg-green-500/20 text-green-300 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
  no_show: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
};

export const aptTypeIcons = {
  in_person: FiMapPin,
  video_call: FiVideo,
  phone_call: FiClock,
};

export const formatDate = (ds: string | null | undefined): string => {
  if (!ds) return 'N/A';
  return new Date(ds).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (ds: string | null | undefined): string => {
  if (!ds) return 'N/A';
  return new Date(ds).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
