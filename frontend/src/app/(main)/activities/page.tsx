'use client';

/**
 * Activities Page
 * 
 * Browse and play therapeutic activities for mental wellness.
 * Integrated with intervention plans from the TCA agent.
 * 
 * Supports deep linking via ?play=activity-id query parameter.
 */

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { FiActivity as FiActivityIcon } from 'react-icons/fi';
import { ActivityPlayer, ActivityBrowser, activityRegistry, ActivityMetadata } from '@/components/activities';

export default function ActivitiesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [selectedActivity, setSelectedActivity] = useState<ActivityMetadata | null>(null);
  const [completedActivities, setCompletedActivities] = useState<string[]>([]);
  
  // Handle deep link via ?play=activity-id
  useEffect(() => {
    const playParam = searchParams.get('play');
    if (playParam) {
      const activity = activityRegistry.get(playParam);
      if (activity) {
        setSelectedActivity(activity);
      }
    }
  }, [searchParams]);
  
  const handleSelect = (activity: ActivityMetadata) => {
    setSelectedActivity(activity);
    // Update URL without full navigation
    router.push(`/activities?play=${activity.id}`, { scroll: false });
  };
  
  const handleComplete = (result: { activityId: string; completed: boolean }) => {
    if (result.completed) {
      setCompletedActivities(prev => 
        prev.includes(result.activityId) ? prev : [...prev, result.activityId]
      );
    }
  };
  
  const handleExit = () => {
    setSelectedActivity(null);
    // Clear the play parameter from URL
    router.push('/activities', { scroll: false });
  };
  
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {selectedActivity ? (
            <motion.div
              key="player"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto"
            >
              {/* Back button */}
              <button
                type="button"
                onClick={handleExit}
                className="mb-6 flex items-center gap-2 text-white/70 hover:text-white transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to activities
              </button>
              
              {/* Activity player */}
              <ActivityPlayer
                activityId={selectedActivity.id}
                onComplete={handleComplete}
                onExit={handleExit}
              />
            </motion.div>
          ) : (
            <motion.div
              key="browser"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Header */}
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-white mb-2 flex items-center justify-center gap-2">
                  <FiActivityIcon className="text-[#FFCA40]" aria-hidden="true" />
                  Therapeutic Activities
                </h1>
              </div>
              
              {/* Quick stats */}
              <div className="flex justify-center gap-4 mb-8">
                <div className="px-4 py-2 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl text-center">
                  <div className="text-2xl font-bold text-[#FFCA40]">
                    {activityRegistry.getAll().length}
                  </div>
                  <div className="text-xs text-white/60">Activities</div>
                </div>
                <div className="px-4 py-2 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl text-center">
                  <div className="text-2xl font-bold text-emerald-400">
                    {completedActivities.length}
                  </div>
                  <div className="text-xs text-white/60">Completed</div>
                </div>
                <div className="px-4 py-2 bg-white/5 border border-white/10 backdrop-blur-md rounded-xl text-center">
                  <div className="text-2xl font-bold text-[#75BFFF]">
                    {activityRegistry.getCategories().length}
                  </div>
                  <div className="text-xs text-white/60">Categories</div>
                </div>
              </div>
              
              {/* Recommended section */}
              {completedActivities.length === 0 && (
                <div className="mb-8 p-6 bg-gradient-to-r from-[#FFCA40]/15 via-white/5 to-transparent rounded-2xl border border-[#FFCA40]/25 backdrop-blur-md">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Recommended for beginners
                  </h2>
                  <p className="text-sm text-white/70 mb-4">
                    Start with Box Breathing, a simple four-count pattern for slowing down.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const boxBreathing = activityRegistry.get('box-breathing');
                      if (boxBreathing) setSelectedActivity(boxBreathing);
                    }}
                    className="px-4 py-2 bg-[#FFCA40] text-[#001D58] font-semibold rounded-xl hover:bg-[#FFCA40]/90 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                  >
                    Try Box Breathing →
                  </button>
                </div>
              )}
              
              {/* Activity browser */}
              <ActivityBrowser
                onSelect={handleSelect}
                columns={2}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
