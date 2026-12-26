'use client';

import { memo } from 'react';
import { FiCheckCircle, FiClock, FiEye, FiMapPin } from 'react-icons/fi';
import {
  aptStatusColors,
  aptTypeIcons,
  caseStatusColors,
  formatDate,
  formatDateTime,
  planStatusColors,
  severityColors,
} from '../constants';
import type { Appointment, CaseItem, CaseNote, TreatmentPlan } from '../types';

export const PatientCaseRow = memo(function PatientCaseRow({
  caseItem,
  onViewInCases,
}: {
  caseItem: CaseItem;
  onViewInCases: (caseItem: CaseItem) => void;
}) {
  return (
    <tr className="hover:bg-white/5 transition-colors">
      <td className="px-4 py-4 text-sm font-mono text-white/90">
        {caseItem.id.substring(0, 8)}...
      </td>
      <td className="px-4 py-4 text-center">
        <span
          className={`px-2 py-1 rounded text-xs font-medium border ${severityColors[caseItem.severity]}`}
        >
          {caseItem.severity.toUpperCase()}
        </span>
      </td>
      <td className="px-4 py-4 text-center">
        <span className={`px-2 py-1 rounded text-xs font-medium ${caseStatusColors[caseItem.status]}`}>
          {caseItem.status.replace('_', ' ').toUpperCase()}
        </span>
      </td>
      <td className="px-4 py-4 max-w-xs">
        <p className="text-sm text-white/80 line-clamp-2">
          {caseItem.summary_redacted || 'No summary available'}
        </p>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-xs text-white/60">
        {formatDate(caseItem.created_at)}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-right">
        <button
          onClick={() => onViewInCases(caseItem)}
          className="px-3 py-1 bg-[#FFCA40]/10 hover:bg-[#FFCA40]/20 border border-[#FFCA40]/30 rounded text-xs font-medium text-[#FFCA40] transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] flex items-center gap-1.5 ml-auto"
        >
          <FiEye className="w-3 h-3" /> View in Cases
        </button>
      </td>
    </tr>
  );
});

export const PatientNoteCard = memo(function PatientNoteCard({ note }: { note: CaseNote }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]">
      <div className="flex items-center gap-3 mb-3">
        <span className="text-xs font-mono text-white/60 bg-white/5 px-2 py-0.5 rounded border border-white/10">
          Case: {note.case_id.substring(0, 8)}...
        </span>
        <div className="flex items-center gap-1.5 text-xs text-white/50">
          <FiClock className="w-3 h-3" />
          {formatDateTime(note.created_at)}
        </div>
      </div>
      <div className="bg-[#00153A] rounded-lg p-4 border border-white/5">
        <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap">{note.note}</p>
      </div>
    </div>
  );
});

export const PatientPlanCard = memo(function PatientPlanCard({ plan }: { plan: TreatmentPlan }) {
  const progressPct =
    plan.total_steps > 0 ? Math.round((plan.completed_steps / plan.total_steps) * 100) : 0;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <h3 className="text-base font-semibold text-white">{plan.plan_title}</h3>
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium border ${planStatusColors[plan.status] || 'bg-gray-500/20 text-gray-300'}`}
            >
              {plan.status.toUpperCase()}
            </span>
          </div>
          <div className="text-xs text-white/50 flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <FiClock className="w-3 h-3" /> Created: {formatDate(plan.created_at)}
            </span>
            <span className="flex items-center gap-1.5">
              <FiClock className="w-3 h-3" /> Updated: {formatDate(plan.updated_at)}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-4 bg-black/20 p-4 rounded-xl border border-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-white/60">
            Progress ({plan.completed_steps}/{plan.total_steps} steps)
          </span>
          <span className="text-xs font-medium text-[#FFCA40]">{progressPct}%</span>
        </div>
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-[#FFCA40] to-[#FFD55C] transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ width: `${progressPct}%` }}
          ></div>
        </div>
      </div>

      {plan.plan_steps && plan.plan_steps.length > 0 && (
        <div>
          <p className="text-xs font-medium text-white/60 uppercase tracking-wider mb-3">
            Plan Steps
          </p>
          <ul className="space-y-2">
            {plan.plan_steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm">
                <FiCheckCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${step.completed ? 'text-green-400' : 'text-white/20'}`}
                />
                <div className={step.completed ? 'text-white/40 line-through' : 'text-white/80'}>
                  {step.title}
                  {step.description && !step.completed && (
                    <p className="text-xs text-white/50 mt-1">{step.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
});

export const PatientAppointmentRow = memo(function PatientAppointmentRow({
  apt,
}: {
  apt: Appointment;
}) {
  const TypeIcon = aptTypeIcons[apt.type] || FiMapPin;
  return (
    <tr className="hover:bg-white/5 transition-colors">
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="text-sm font-medium text-white">{formatDate(apt.date)}</div>
        <div className="text-xs text-white/50 mt-0.5">{apt.time}</div>
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2 text-sm text-white/80">
          <TypeIcon className="w-4 h-4 text-[#FFCA40]" />
          <span className="capitalize">{apt.type.replace('_', ' ')}</span>
        </div>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-center">
        <span
          className={`px-2 py-1 rounded text-xs font-medium border ${aptStatusColors[apt.status] || 'bg-gray-500/20 text-gray-300'}`}
        >
          {apt.status.replace('_', ' ').toUpperCase()}
        </span>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-white/70">
        {apt.duration_minutes}m
      </td>
      <td className="px-4 py-4 max-w-50">
        <p className="text-sm text-white/60 truncate">{apt.notes || '—'}</p>
      </td>
    </tr>
  );
});
