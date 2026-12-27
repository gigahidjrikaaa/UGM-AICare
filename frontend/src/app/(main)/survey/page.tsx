'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { FiLoader, FiLogIn, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { apiCall } from '@/utils/api';
import { useI18n } from '@/i18n/I18nProvider';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface SurveyQuestion {
  id: number;
  question_text: string;
  question_type: string;
  options: string[] | null;
}

interface Survey {
  id: number;
  title: string;
  description: string | null;
  questions: SurveyQuestion[];
}

export default function SurveyPage() {
  const { t } = useI18n();
  const { status } = useSession();
  const router = useRouter();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchActiveSurvey = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiCall<Survey>('/api/v1/surveys/active');
      setSurvey(data);
    } catch (error) {
      console.error('Error fetching active survey:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      void fetchActiveSurvey();
    } else if (status === 'unauthenticated') {
      setLoading(false);
    }
  }, [status, fetchActiveSurvey]);

  const handleAnswerChange = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!survey || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const responseData = {
        answers: Object.entries(answers).map(([question_id, answer_text]) => ({
          question_id: parseInt(question_id, 10),
          answer_text,
        })),
      };
      await apiCall(`/api/v1/surveys/${survey.id}/responses`, {
        method: 'POST',
        body: JSON.stringify(responseData),
      });
      toast.success(t('survey.submit_success', 'Survey submitted successfully.'));
      router.push('/aika');
    } catch (error) {
      console.error('Error submitting survey:', error);
      toast.error(
        error instanceof Error ? error.message : t('survey.submit_error', 'Failed to submit survey.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div
        className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 pt-24 pb-12"
        role="status"
        aria-label={t('survey.loading_aria', 'Loading survey')}
      >
        <div className="flex flex-col items-center gap-3 text-white/70">
          <FiLoader className="h-8 w-8 animate-spin text-[#FFCA40]" aria-hidden="true" />
          <p className="text-sm">{t('survey.loading', 'Loading survey...')}</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 pt-24 pb-12">
        <div className="max-w-md rounded-2xl border border-white/15 bg-white/5 p-8 text-center backdrop-blur-md">
          <h1 className="mb-2 text-2xl font-bold text-white">
            {t('survey.signin_title', 'Sign in to take the survey')}
          </h1>
          <p className="mb-6 text-sm text-white/70">
            {t(
              'survey.signin_desc',
              'Please sign in first so your survey responses can be saved securely.',
            )}
          </p>
          <Link
            href="/signin?callbackUrl=/survey"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#FFCA40] px-6 py-3 font-semibold text-[#001D58] transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58]"
          >
            <FiLogIn className="h-4 w-4" aria-hidden="true" />
            {t('survey.signin_cta', 'Sign In Now')}
          </Link>
        </div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 pt-24 pb-12">
        <div className="max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white/70">
          {t('survey.empty', 'No active survey right now.')}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 pt-24 pb-12">
      <h1 className="mb-4 text-3xl font-bold text-white">{survey.title}</h1>
      {survey.description && (
        <p className="mb-8 text-white/70">{survey.description}</p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {survey.questions.map((q) => {
          const inputId = `survey-question-${q.id}`;
          if (q.question_type === 'text') {
            return (
              <div key={q.id}>
                <label htmlFor={inputId} className="mb-2 block text-lg font-medium text-white">
                  {q.question_text}
                </label>
                <textarea
                  id={inputId}
                  value={answers[q.id] || ''}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-white placeholder-white/50 transition-colors focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40] focus:outline-none"
                />
              </div>
            );
          }

          if (q.question_type === 'rating') {
            return (
              <fieldset key={q.id} className="space-y-2">
                <legend className="mb-2 text-lg font-medium text-white">
                  {q.question_text}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => {
                    const selected = answers[q.id] === rating.toString();
                    return (
                      <button
                        key={rating}
                        type="button"
                        aria-pressed={selected}
                        aria-label={t('survey.rating_aria', '{rating} out of 5').replace(
                          '{rating}',
                          rating.toString(),
                        )}
                        onClick={() => handleAnswerChange(q.id, rating.toString())}
                        className={`min-h-11 min-w-11 rounded-lg px-4 py-2 font-medium transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58] ${
                          selected
                            ? 'bg-[#FFCA40] text-[#001D58]'
                            : 'border border-white/15 bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {rating}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          }

          if (q.question_type === 'multiple-choice' && q.options) {
            return (
              <fieldset key={q.id} className="space-y-2">
                <legend className="mb-2 text-lg font-medium text-white">
                  {q.question_text}
                </legend>
                <div className="space-y-2">
                  {q.options.map((option, idx) => {
                    const optionId = `${inputId}-option-${idx}`;
                    return (
                      <label
                        key={optionId}
                        htmlFor={optionId}
                        className="flex cursor-pointer items-center gap-2 text-white"
                      >
                        <input
                          id={optionId}
                          type="radio"
                          name={inputId}
                          value={option}
                          checked={answers[q.id] === option}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="h-4 w-4 border-white/20 bg-white/10 text-[#FFCA40] focus:ring-[#FFCA40]"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          }

          return null;
        })}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center rounded-lg bg-[#FFCA40] px-6 py-3 text-lg font-medium text-[#001D58] transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCA40] focus-visible:ring-offset-2 focus-visible:ring-offset-[#001D58] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <FiLoader className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <FiSend className="mr-2 h-5 w-5" aria-hidden="true" />
            )}
            {isSubmitting ? t('survey.submitting', 'Submitting...') : t('survey.submit', 'Submit')}
          </button>
        </div>
      </form>
    </div>
  );
}
