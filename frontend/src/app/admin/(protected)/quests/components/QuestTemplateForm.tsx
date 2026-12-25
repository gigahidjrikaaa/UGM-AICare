'use client';

import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiPlus, FiRefreshCw } from 'react-icons/fi';
import type { QuestTemplate } from '@/types/admin/quests';
import {
  QUEST_CATEGORIES,
  QUEST_DIFFICULTIES,
  type QuestFormState,
} from './questConstants';

interface QuestTemplateFormProps {
  editingTemplate: QuestTemplate | null;
  formState: QuestFormState;
  setFormState: Dispatch<SetStateAction<QuestFormState>>;
  isSubmitting: boolean;
  onReset: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function QuestTemplateForm({
  editingTemplate,
  formState,
  setFormState,
  isSubmitting,
  onReset,
  onSubmit,
}: QuestTemplateFormProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-[#00153a]/25 backdrop-blur"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">
          {editingTemplate ? 'Edit Quest Template' : 'Create Quest Template'}
        </h2>
        {editingTemplate ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
          >
            <FiRefreshCw className="h-3 w-3" />
            Reset
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-xs uppercase tracking-wide text-white/50">
        Define the metadata and rewards for this quest.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {!editingTemplate && (
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Template Code
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              placeholder="daily_reflection"
              value={formState.code}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, code: event.target.value }))
              }
              required
            />
          </div>
        )}

        <div>
          <label className="text-xs uppercase tracking-wide text-white/50">Title</label>
          <input
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
            placeholder="Morning Reflection"
            value={formState.name}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, name: event.target.value }))
            }
            required
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-white/50">
            Short Description
          </label>
          <input
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
            placeholder="Write three sentences about how you feel today."
            value={formState.short_description}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                short_description: event.target.value,
              }))
            }
            required
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-white/50">
            Long Description
          </label>
          <textarea
            className="mt-1 h-20 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
            placeholder="Describe the intent of this quest in more detail."
            value={formState.long_description}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                long_description: event.target.value,
              }))
            }
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Category
            </label>
            <select
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.category}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  category: event.target.value as (typeof QUEST_CATEGORIES)[number],
                }))
              }
            >
              {QUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Difficulty
            </label>
            <select
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.difficulty}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  difficulty: event.target.value as (typeof QUEST_DIFFICULTIES)[number],
                }))
              }
            >
              {QUEST_DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {difficulty.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={240}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.recommended_duration_minutes}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  recommended_duration_minutes: Number(event.target.value),
                }))
              }
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Base XP
            </label>
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.base_xp}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  base_xp: Number(event.target.value),
                }))
              }
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Base JOY
            </label>
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.base_joy}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  base_joy: Number(event.target.value),
                }))
              }
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Base Harmony
            </label>
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 text-sm text-white focus:border-[#FFCA40] focus:outline-none"
              value={formState.base_harmony}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  base_harmony: Number(event.target.value),
                }))
              }
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-white/50">
              Extra Metadata (JSON)
            </label>
            <textarea
              className="mt-1 h-24 w-full rounded-xl border border-white/15 bg-[#021230] px-3 py-2 font-mono text-xs text-[#FFCA40] focus:border-[#FFCA40] focus:outline-none"
              value={formState.extra_data_text}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  extra_data_text: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#FFCA40] to-[#FFB347] px-4 py-2 text-sm font-semibold text-[#001d58] shadow-[0_12px_30px_rgba(255,202,64,0.35)] transition hover:shadow-[0_16px_35px_rgba(255,202,64,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#00112e]"
          disabled={isSubmitting}
        >
          {editingTemplate ? (
            <FiCheck className="h-4 w-4" />
          ) : (
            <FiPlus className="h-4 w-4" />
          )}
          {editingTemplate ? 'Save Changes' : 'Create Template'}
        </button>
      </form>
    </motion.section>
  );
}
