/**
 * Admin Cases Management Page
 * Comprehensive case management with filtering, sorting, pagination, and workflows
 * Compact stats bar, quick filter chips, and conditional alert banner
 */

'use client';

import { AdminPageHeader } from '@/components/ui/admin/kit';
import { CareQueueNav } from '@/components/ui/admin/AdminSectionNav';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { listCases } from '@/services/adminCaseApi';
import type { CaseListResponse, CaseFilters } from '@/types/admin/cases';
import CaseListTable from '@/components/admin/cases/CaseListTable';
import CaseDetailModal from '@/components/admin/cases/CaseDetailModal';
import CaseStatusWorkflow from '@/components/admin/cases/CaseStatusWorkflow';
import CaseAssignment from '@/components/admin/cases/CaseAssignment';
import toast from 'react-hot-toast';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  FiAlertCircle, FiClock, FiUsers, FiCheckCircle,
  FiAlertTriangle, FiShield, FiFilter,
} from 'react-icons/fi';
import { useSSEEventHandler } from '@/contexts/AdminSSEContext';

// Quick filter chip presets
type QuickFilter = 'all' | 'critical_high' | 'unassigned' | 'sla_risk' | 'new';
const QUICK_FILTERS: { key: QuickFilter; labelKey: string; icon: React.ReactNode }[] = [
  { key: 'all', labelKey: 'admin.cases.filter_all', icon: <FiFilter size={14} /> },
  { key: 'critical_high', labelKey: 'admin.cases.filter_critical_high', icon: <FiAlertCircle size={14} /> },
  { key: 'unassigned', labelKey: 'admin.cases.filter_unassigned', icon: <FiUsers size={14} /> },
  { key: 'sla_risk', labelKey: 'admin.cases.filter_sla_risk', icon: <FiClock size={14} /> },
  { key: 'new', labelKey: 'admin.cases.filter_new', icon: <FiAlertTriangle size={14} /> },
];

function chipToFilters(chip: QuickFilter, base: CaseFilters): CaseFilters {
  const next: CaseFilters = { page: 1, page_size: base.page_size, sort_by: base.sort_by, sort_order: base.sort_order };
  switch (chip) {
    case 'critical_high': next.severity = undefined; break; // we'll handle below
    case 'unassigned': next.unassigned = true; break;
    case 'sla_risk': next.sla_breached = true; break;
    case 'new': next.status = 'new'; break;
    default: break;
  }
  return next;
}

export default function CasesPage() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const caseIdParam = searchParams?.get('case_id');
  const [response, setResponse] = useState<CaseListResponse>({
    cases: [],
    total: 0,
    page: 1,
    page_size: 20,
    has_next: false,
    has_prev: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CaseFilters>(() => {
    // Seed from URL so deep links land pre-filtered: AdminHeader search
    // (?search=), AlertsFeed critical link (?severity=critical), and drawer
    // user links (?search=<user_hash>).
    const search = searchParams?.get('search');
    const severity = searchParams?.get('severity');
    const status = searchParams?.get('status');
    return {
      page: 1,
      page_size: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
      ...(search ? { search } : {}),
      ...(severity && severity !== 'all' ? { severity: severity as CaseFilters['severity'] } : {}),
      ...(status && status !== 'all' ? { status: status as CaseFilters['status'] } : {}),
    };
  });
  const [activeChip, setActiveChip] = useState<QuickFilter>('all');

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);

  // Handle case_created events via centralized SSE context
  useSSEEventHandler('case_created', useCallback(() => {
    toast.success('New case created', { duration: 3000 });
    setFilters(prev => ({ ...prev }));
  }, []));

  // Handle case_updated events
  useSSEEventHandler('case_updated', useCallback(() => {
    toast('Case updated', { duration: 2000 });
    setFilters(prev => ({ ...prev }));
  }, []));

  // Handle sla_breach events
  useSSEEventHandler('sla_breach', useCallback(() => {
    toast.error('SLA breach detected', { duration: 5000 });
    setFilters(prev => ({ ...prev }));
  }, []));

  const updateCaseIdParam = useCallback((caseId: string | null) => {
    const params = new URLSearchParams(searchParams?.toString());
    if (caseId) {
      params.set('case_id', caseId);
    } else {
      params.delete('case_id');
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (caseIdParam && caseIdParam !== selectedCaseId) {
      setSelectedCaseId(caseIdParam);
      setShowDetailModal(true);
    }
  }, [caseIdParam, selectedCaseId]);

  useEffect(() => {
    const fetchCases = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await listCases(filters);
        setResponse(data);
      } catch (err) {
        console.error('Failed to fetch cases:', err);
        setError(err instanceof Error ? err.message : 'Failed to load cases');
        toast.error('Failed to load cases');
      } finally {
        setLoading(false);
      }
    };

    fetchCases();
  }, [filters]);

  const handleChipClick = (chip: QuickFilter) => {
    setActiveChip(chip);
    if (chip === 'all') {
      setFilters({ page: 1, page_size: 20, sort_by: 'created_at', sort_order: 'desc' });
    } else if (chip === 'critical_high') {
      // API doesn't support multiple severity values, so sort by severity desc to float critical/high to top
      setFilters({ page: 1, page_size: 20, sort_by: 'severity', sort_order: 'desc' });
    } else {
      setFilters(chipToFilters(chip, filters));
    }
  };

  const handleCaseClick = (caseId: string) => {
    updateCaseIdParam(caseId);
    setSelectedCaseId(caseId);
    setShowDetailModal(true);
  };

  const handleStatusUpdate = (caseId: string) => {
    setSelectedCaseId(caseId);
    setShowDetailModal(false);
    setShowStatusModal(true);
  };

  const handleAssign = (caseId: string) => {
    setSelectedCaseId(caseId);
    setShowDetailModal(false);
    setShowAssignmentModal(true);
  };

  const handleSuccess = () => {
    setFilters({ ...filters });
  };

  const selectedCase = response.cases.find((c) => c.id === selectedCaseId);

  // Page-level stats (from current page of data)
  const pageSlaBreached = useMemo(
    () => response.cases.filter((c) => c.sla_status === 'breached').length,
    [response.cases],
  );

  // Conditional alert: show if there are breached SLAs or critical unassigned on this page
  const criticalUnassigned = useMemo(
    () =>
      response.cases.filter((c) => c.severity === 'critical' && !c.assigned_to)
        .length,
    [response.cases],
  );
  const showAlert = pageSlaBreached > 0 || criticalUnassigned > 0;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.cases.title')}
        icon={<FiShield aria-hidden="true" size={22} />}
        subtitle={t('admin.cases.subtitle').replace('{count}', String(response.total))}
      />
      <CareQueueNav />

      {/* Alert Banner (conditional) */}
      {showAlert && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 flex items-center gap-3">
          <FiAlertCircle className="text-red-400 shrink-0" size={18} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {pageSlaBreached > 0 && (
              <span className="text-red-300 font-medium">
                {t('admin.cases.sla_alert').replace('{count}', String(pageSlaBreached))}
              </span>
            )}
            {criticalUnassigned > 0 && (
              <span className="text-orange-300 font-medium">
                {t('admin.cases.unassigned_alert').replace('{count}', String(criticalUnassigned))}
              </span>
            )}
          </div>
          <button
            onClick={() => handleChipClick('sla_risk')}
            className="ml-auto text-xs text-red-300 hover:text-red-200 underline underline-offset-2"
          >
            {t('admin.cases.show_sla_breaches')}
          </button>
        </div>
      )}

      {/* Quick Filter Chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {QUICK_FILTERS.map(chip => (
          <button
            key={chip.key}
            onClick={() => handleChipClick(chip.key)}
            aria-pressed={activeChip === chip.key}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              activeChip === chip.key
                ? 'bg-[#FFCA40]/20 border-[#FFCA40]/40 text-[#FFCA40]'
                : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white/80'
            }`}
          >
            {chip.icon}
            {t(chip.labelKey)}
          </button>
        ))}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-500/10 backdrop-blur-sm border border-red-500/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <FiAlertCircle className="text-red-400 flex-shrink-0" size={20} />
            <p className="text-red-300">{error}</p>
          </div>
        </div>
      )}

      {/* Cases Table */}
      <CaseListTable
        cases={response.cases}
        total={response.total}
        page={response.page}
        pageSize={response.page_size}
        hasNext={response.has_next}
        hasPrev={response.has_prev}
        filters={filters}
        onFilterChange={(f) => {
          setActiveChip('all'); // reset chip highlight when user uses table filters
          setFilters(f);
        }}
        onCaseClick={handleCaseClick}
        loading={loading}
      />

      {/* Modals */}
      {selectedCaseId && (
        <>
          <CaseDetailModal
            caseId={selectedCaseId}
            isOpen={showDetailModal}
            onClose={() => {
              setShowDetailModal(false);
              setSelectedCaseId(null);
              updateCaseIdParam(null);
            }}
            onStatusUpdate={handleStatusUpdate}
            onAssign={handleAssign}
          />

          <CaseStatusWorkflow
            caseId={selectedCaseId}
            currentStatus={selectedCase?.status || 'new'}
            isOpen={showStatusModal}
            onClose={() => {
              setShowStatusModal(false);
              setSelectedCaseId(null);
              updateCaseIdParam(null);
            }}
            onSuccess={handleSuccess}
          />

          <CaseAssignment
            caseId={selectedCaseId}
            currentAssignee={selectedCase?.assigned_to || null}
            isOpen={showAssignmentModal}
            onClose={() => {
              setShowAssignmentModal(false);
              setSelectedCaseId(null);
              updateCaseIdParam(null);
            }}
            onSuccess={handleSuccess}
          />
        </>
      )}
    </div>
  );
}
