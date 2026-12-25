import type { CaseItem, Patient } from './types';

export const statusColors: Record<string, string> = {
  active: 'bg-green-500/20 text-green-300 border-green-500/30',
  inactive: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  discharged: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
};

export const severityColors: Record<string, string> = {
  critical: 'bg-red-500/20 text-red-300',
  high: 'bg-orange-500/20 text-orange-300',
  med: 'bg-yellow-500/20 text-yellow-300',
  low: 'bg-green-500/20 text-green-300',
};

const severityRank: Record<string, number> = {
  critical: 4,
  high: 3,
  med: 2,
  low: 1,
};

export function derivePatients(cases: CaseItem[]): Patient[] {
  const grouped = new Map<string, CaseItem[]>();
  for (const c of cases) {
    const key = c.user_hash;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(c);
  }

  const patients: Patient[] = [];
  for (const [userHash, userCases] of grouped) {
    const sorted = [...userCases].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    const activeCases = userCases.filter(
      (c) => c.status === 'new' || c.status === 'in_progress' || c.status === 'waiting',
    );
    const closedCases = userCases.filter((c) => c.status === 'closed' || c.status === 'resolved');

    const latestCase = userCases.reduce((latest, c) =>
      new Date(c.updated_at) > new Date(latest.updated_at) ? c : latest,
    );

    const relevantCases = activeCases.length > 0 ? activeCases : userCases;
    const highestSeverity = relevantCases.reduce(
      (max, c) =>
        (severityRank[c.severity] || 0) > (severityRank[max] || 0) ? c.severity : max,
      'low' as CaseItem['severity'],
    );

    let status: Patient['status'] = 'active';
    if (activeCases.length === 0 && closedCases.length > 0) {
      status = 'discharged';
    } else if (activeCases.length === 0) {
      status = 'inactive';
    }

    patients.push({
      user_hash: userHash,
      user_email: latestCase.user_email,
      user_phone: latestCase.user_phone,
      telegram_username: latestCase.telegram_username,
      first_case_date: sorted[0].created_at,
      last_case_date: latestCase.updated_at,
      total_cases: userCases.length,
      active_cases: activeCases.length,
      closed_cases: closedCases.length,
      highest_severity: highestSeverity,
      status,
    });
  }

  patients.sort((a, b) => {
    const statusOrder = { active: 0, inactive: 1, discharged: 2 };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    return new Date(b.last_case_date).getTime() - new Date(a.last_case_date).getTime();
  });

  return patients;
}

export const formatPatientDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
