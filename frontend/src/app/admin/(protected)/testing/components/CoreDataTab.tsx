'use client';

import {
  FiActivity,
  FiDatabase,
  FiLayers,
  FiShield,
  FiTrash2,
  FiUsers,
} from 'react-icons/fi';
import type { TestUser } from '../types';

interface CoreDataTabProps {
  disabledAction: boolean;
  seedUsersCount: number;
  seedCounselorsCount: number;
  seedAdminsCount: number;
  seedScreeningProfilesCount: number;
  seedScreeningAttentionRatio: number;
  seedScreeningIncludeCritical: boolean;
  testUsers: TestUser[];
  selectedUserId: number;
  selectedUser: TestUser | null;
  onSeedUsersCountChange: (value: number) => void;
  onSeedCounselorsCountChange: (value: number) => void;
  onSeedAdminsCountChange: (value: number) => void;
  onSeedScreeningProfilesCountChange: (value: number) => void;
  onSeedScreeningAttentionRatioChange: (value: number) => void;
  onSeedScreeningIncludeCriticalChange: (value: boolean) => void;
  onSelectedUserIdChange: (value: number) => void;
  onSeedDatabase: () => void;
  onListUsers: () => void;
  onCreateUser: (role: 'user' | 'counselor' | 'admin') => void;
  onCleanup: () => void;
  onApplyScreeningPreset: (
    preset: 'balanced' | 'elevated' | 'critical_demo',
  ) => void;
  onSeedScreening: () => void;
}

export function CoreDataTab({
  disabledAction,
  seedUsersCount,
  seedCounselorsCount,
  seedAdminsCount,
  seedScreeningProfilesCount,
  seedScreeningAttentionRatio,
  seedScreeningIncludeCritical,
  testUsers,
  selectedUserId,
  selectedUser,
  onSeedUsersCountChange,
  onSeedCounselorsCountChange,
  onSeedAdminsCountChange,
  onSeedScreeningProfilesCountChange,
  onSeedScreeningAttentionRatioChange,
  onSeedScreeningIncludeCriticalChange,
  onSelectedUserIdChange,
  onSeedDatabase,
  onListUsers,
  onCreateUser,
  onCleanup,
  onApplyScreeningPreset,
  onSeedScreening,
}: CoreDataTabProps) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="rounded-lg border border-white/10 bg-white/5 p-3 lg:col-span-2">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/70">
          Seed &amp; Account Scenarios
        </h2>
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="text-xs text-white/60">
            Users
            <input
              type="number"
              min={1}
              max={100}
              value={seedUsersCount}
              onChange={(event) =>
                onSeedUsersCountChange(Number(event.target.value) || 1)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Counselors
            <input
              type="number"
              min={0}
              max={20}
              value={seedCounselorsCount}
              onChange={(event) =>
                onSeedCounselorsCountChange(Number(event.target.value) || 0)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
          <label className="text-xs text-white/60">
            Admins
            <input
              type="number"
              min={0}
              max={10}
              value={seedAdminsCount}
              onChange={(event) =>
                onSeedAdminsCountChange(Number(event.target.value) || 0)
              }
              className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={onSeedDatabase}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFCA40]/20 px-3 py-2 text-sm text-[#FFCA40] disabled:opacity-50"
          >
            <FiDatabase /> Seed DB
          </button>
          <button
            type="button"
            onClick={onListUsers}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <FiUsers /> Refresh Users
          </button>
          <button
            type="button"
            onClick={() => onCreateUser('user')}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-300 disabled:opacity-50"
          >
            <FiUsers /> Create Student
          </button>
          <button
            type="button"
            onClick={() => onCreateUser('counselor')}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-400/30 bg-blue-400/10 px-3 py-2 text-sm text-blue-300 disabled:opacity-50"
          >
            <FiLayers /> Create Counselor
          </button>
          <button
            type="button"
            onClick={() => onCreateUser('admin')}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-purple-400/30 bg-purple-400/10 px-3 py-2 text-sm text-purple-300 disabled:opacity-50"
          >
            <FiShield /> Create Admin
          </button>
          <button
            type="button"
            onClick={onCleanup}
            disabled={disabledAction}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300 disabled:opacity-50"
          >
            <FiTrash2 /> Cleanup Test Data
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-white/10 bg-[#001D58]/35 p-3">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/70">
            Screening Data Seed
          </h3>
          <p className="mb-3 text-xs text-white/60">
            Generates synthetic screening profiles for test students so /admin/screening has realistic risk distribution,
            concerns, trajectories, and attention flags for demo/testing.
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApplyScreeningPreset('balanced')}
              disabled={disabledAction}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-300 disabled:opacity-50"
            >
              Balanced Cohort
            </button>
            <button
              type="button"
              onClick={() => onApplyScreeningPreset('elevated')}
              disabled={disabledAction}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-300 disabled:opacity-50"
            >
              Elevated Risk Cohort
            </button>
            <button
              type="button"
              onClick={() => onApplyScreeningPreset('critical_demo')}
              disabled={disabledAction}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-1.5 text-xs text-red-300 disabled:opacity-50"
            >
              Critical Demo Cohort
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="text-xs text-white/60">
              Profiles
              <input
                type="number"
                min={1}
                max={200}
                value={seedScreeningProfilesCount}
                onChange={(event) =>
                  onSeedScreeningProfilesCountChange(Number(event.target.value) || 1)
                }
                className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
              />
            </label>
            <label className="text-xs text-white/60">
              Attention Ratio (0-1)
              <input
                type="number"
                min={0}
                max={1}
                step={0.05}
                value={seedScreeningAttentionRatio}
                onChange={(event) =>
                  onSeedScreeningAttentionRatioChange(Number(event.target.value) || 0)
                }
                className="mt-1 w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-1.5 text-sm text-white"
              />
            </label>
            <label className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#001D58]/60 px-2 py-2 text-xs text-white/80 sm:mt-5">
              <input
                type="checkbox"
                checked={seedScreeningIncludeCritical}
                onChange={(event) =>
                  onSeedScreeningIncludeCriticalChange(event.target.checked)
                }
              />
              Include critical cases
            </label>
          </div>

          <div className="mt-3">
            <button
              type="button"
              onClick={onSeedScreening}
              disabled={disabledAction}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/10 px-3 py-2 text-sm text-fuchsia-300 disabled:opacity-50"
            >
              <FiActivity /> Seed Screening Profiles
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/70">
          Select User
        </h2>
        <select
          value={selectedUserId || ''}
          onChange={(event) =>
            onSelectedUserIdChange(Number(event.target.value) || 0)
          }
          className="w-full rounded-md border border-white/20 bg-[#001D58] px-2 py-2 text-sm text-white"
        >
          <option value="">No user selected</option>
          {testUsers.map((user) => (
            <option key={user.id} value={user.id}>
              #{user.id} {user.name} ({user.role})
            </option>
          ))}
        </select>
        {selectedUser && (
          <div className="mt-3 rounded-md border border-white/10 bg-black/20 p-2 text-xs text-white/70">
            <p>
              Name: <span className="text-white">{selectedUser.name}</span>
            </p>
            <p>
              Email: <span className="text-white">{selectedUser.email}</span>
            </p>
            <p>
              Role: <span className="text-white">{selectedUser.role}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
