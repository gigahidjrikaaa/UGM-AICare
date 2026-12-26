'use client';

import { Fragment, useState } from 'react';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp, Clock, Users, Send, AlertCircle, CheckCircle } from 'lucide-react';
import type { CampaignExecutionHistory } from '@/types/admin/campaigns';

interface CampaignHistoryTableProps {
  executions: CampaignExecutionHistory[];
  loading?: boolean;
}

export function CampaignHistoryTable({ executions, loading }: CampaignHistoryTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/20 border-t-[#FFCA40]"></div>
      </div>
    );
  }

  if (!executions || executions.length === 0) {
    return (
      <div className="text-center py-12 text-white/55">
        <Send className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No execution history yet</p>
        <p className="text-sm mt-2 text-white/40">Execute this campaign to see logs here</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden border border-white/10 bg-white/5 backdrop-blur-md rounded-2xl">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/10">
          <thead className="bg-white/5">
            <tr>
              <th className="w-12 px-4 py-3"></th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Execution Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Targets
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Messages
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Duration
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white/60 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {executions.map((execution) => {
              const isExpanded = expandedRows.has(execution.id);
              const successRate = execution.total_targeted > 0
                ? Math.round((execution.messages_sent / execution.total_targeted) * 100)
                : 0;

              return (
                <Fragment key={execution.id}>
                  <tr
                    className="hover:bg-white/5 cursor-pointer transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    onClick={() => toggleRow(execution.id)}
                  >
                    <td className="px-4 py-4 text-center">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-white/60" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-white/60" />
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-white/50" />
                        <div>
                          <div className="text-sm font-medium text-white">
                            {format(new Date(execution.executed_at), 'MMM dd, yyyy')}
                          </div>
                          <div className="text-xs text-white/50">
                            {format(new Date(execution.executed_at), 'HH:mm:ss')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#75BFFF]" />
                        <span className="text-sm text-white">{execution.total_targeted}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-white">
                        <span className="text-emerald-400 font-medium">{execution.messages_sent}</span>
                        {execution.messages_failed > 0 && (
                          <span className="text-red-400 ml-2">
                            / {execution.messages_failed} failed
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-white/60">
                      {execution.execution_time_seconds.toFixed(2)}s
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {execution.dry_run ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-amber-500/30 text-xs font-medium bg-amber-500/15 text-amber-300">
                          <AlertCircle className="w-3 h-3" />
                          Dry Run
                        </span>
                      ) : successRate >= 90 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-emerald-500/30 text-xs font-medium bg-emerald-500/15 text-emerald-300">
                          <CheckCircle className="w-3 h-3" />
                          Success ({successRate}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-orange-500/30 text-xs font-medium bg-orange-500/15 text-orange-300">
                          <AlertCircle className="w-3 h-3" />
                          Partial ({successRate}%)
                        </span>
                      )}
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr>
                      <td colSpan={6} className="px-6 py-4 bg-[#00134A]/60">
                        <div className="space-y-4">
                          {/* Message Content */}
                          <div>
                            <h4 className="text-sm font-semibold text-white/80 mb-2">Message Sent:</h4>
                            <div className="bg-[#06183D] border border-white/10 rounded-xl p-3 text-sm text-white/90 whitespace-pre-wrap">
                              {execution.message_content}
                            </div>
                          </div>

                          {/* Targeted Users */}
                          {execution.targeted_user_ids && execution.targeted_user_ids.length > 0 && (
                            <div>
                              <h4 className="text-sm font-semibold text-white/80 mb-2">
                                Targeted Users ({execution.targeted_user_ids.length}):
                              </h4>
                              <div className="bg-[#06183D] border border-white/10 rounded-xl p-3 max-h-40 overflow-y-auto">
                                <div className="flex flex-wrap gap-2">
                                  {execution.targeted_user_ids.map((userId) => (
                                    <span
                                      key={userId}
                                      className="px-2 py-1 bg-[#75BFFF]/15 border border-[#75BFFF]/25 text-[#75BFFF] text-xs rounded-lg"
                                    >
                                      User {userId}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Error Message */}
                          {execution.error_message && (
                            <div>
                              <h4 className="text-sm font-semibold text-red-300 mb-2">Errors:</h4>
                              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-sm text-red-200">
                                {execution.error_message}
                              </div>
                            </div>
                          )}

                          {/* Metadata */}
                          <div className="flex flex-wrap items-center gap-6 text-xs text-white/55">
                            <div>
                              <span className="font-medium text-white/75">Campaign:</span> {execution.campaign_name}
                            </div>
                            <div>
                              <span className="font-medium text-white/75">Execution ID:</span> {execution.id.substring(0, 8)}...
                            </div>
                            {execution.executed_by && (
                              <div>
                                <span className="font-medium text-white/75">Executed by:</span> User {execution.executed_by}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
