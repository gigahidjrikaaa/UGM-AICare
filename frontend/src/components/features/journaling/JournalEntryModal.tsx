// frontend/src/components/journaling/JournalEntryModal.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '@/services/api'; // Use your configured client
import { format, parseISO } from 'date-fns';
import { Dialog, Transition } from '@headlessui/react';
import { FiSave, FiLoader, FiX, FiMessageSquare, FiChevronDown, FiSmile, FiTag, FiPlus } from 'react-icons/fi';
import ReflectionPointsPanel from './ReflectionPointsModal'; // Corrected import name
import { getActiveJournalPrompts, saveJournalEntry, getMyJournalReflections } from '@/services/api';
import type { JournalPromptResponse, JournalEntryItem, JournalReflectionPointResponse } from '@/types/api';
import { toast } from 'react-hot-toast';
import { FOCUS_RING } from '@/components/ui/a11y';
import AffectiveGrid from './AffectiveGrid';

interface JournalEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSaveSuccess: () => void;
    initialDate?: string; // YYYY-MM-DD, defaults to today
}

export default function JournalEntryModal({
    isOpen,
    onClose,
    onSaveSuccess,
    initialDate,
}: JournalEntryModalProps) {
    const [entryDate, setEntryDate] = useState(initialDate || format(new Date(), 'yyyy-MM-dd'));
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingEntry, setIsFetchingEntry] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [prompts, setPrompts] = useState<JournalPromptResponse[]>([]);
    const [selectedPromptId, setSelectedPromptId] = useState<number | null>(null);
    const [isFetchingPrompts, setIsFetchingPrompts] = useState(false);
    
    const [reflectionPoints, setReflectionPoints] = useState<JournalReflectionPointResponse[]>([]);
    const [isFetchingReflections, setIsFetchingReflections] = useState(false);
    
    const [valence, setValence] = useState<number | null>(null);
    const [arousal, setArousal] = useState<number | null>(null);
    const [tags, setTags] = useState<string[]>([]);
    const [newTag, setNewTag] = useState('');

    const fetchEntryForDate = useCallback(async (dateToFetch: string) => {
        setIsFetchingEntry(true);
        setError(null);
        try {
            const response = await apiClient.get<JournalEntryItem>(`/journal/${dateToFetch}`, {
                // Configure validateStatus to treat 404 as a non-error for this specific call
                validateStatus: function (status) {
                    return (status >= 200 && status < 300) || status === 404;
                }
            });

            if (response.status === 404) {
                setContent(''); // No entry for this date, clear content
                setSelectedPromptId(null); // Clear selected prompt
                setValence(null);
                setArousal(null);
                setTags([]); // Clear tags
                toast("No entry for this date yet. How did the day feel?", { duration: 4000, position: 'bottom-center' });
            } else if (response.status >= 200 && response.status < 300) {
                setContent(response.data.content);
                setSelectedPromptId(response.data.prompt?.id || null);
                setValence(response.data.valence ?? null);
                setArousal(response.data.arousal ?? null);
                setTags(response.data.tags?.map(t => t.tag_name) || []);
            } else {
                throw new Error(`Unexpected response status: ${response.status}`);
            }
        } catch (err: unknown) { 
            console.error("Error fetching journal entry (unexpected error):", err);
            setError("Failed to load existing entry.");
            toast.error("Failed to load existing entry.");
        } finally {
            setIsFetchingEntry(false);
        }
    }, []);

    const fetchPrompts = useCallback(async () => {
        setIsFetchingPrompts(true);
        try {
            const fetchedPrompts = await getActiveJournalPrompts();
            setPrompts(fetchedPrompts);
        } catch (err) {
            console.error("Error fetching prompts:", err);
            toast.error("Could not load journal prompts.");
        } finally {
            setIsFetchingPrompts(false);
        }
    }, []);

    const fetchReflectionPoints = useCallback(async () => {
        // No need to check for isOpen here if we always want to fetch when JournalEntryModal is open
        setIsFetchingReflections(true);
        try {
            const fetchedReflections = await getMyJournalReflections();
            setReflectionPoints(fetchedReflections);
        } catch (err) {
            console.error("Error fetching reflection points in component:", err);
        } finally {
            setIsFetchingReflections(false);
        }
    }, []);


    useEffect(() => {
        if (isOpen) {
            const dateToUse = initialDate || format(new Date(), 'yyyy-MM-dd');
            setEntryDate(dateToUse);
            fetchEntryForDate(dateToUse);
            if (prompts.length === 0) {
                fetchPrompts();
            }
            fetchReflectionPoints(); // Fetch reflections when modal opens
        } else {
            // Reset state when modal closes
            setContent('');
            setSelectedPromptId(null);
            setError(null);
            setReflectionPoints([]);
            setValence(null);
            setArousal(null);
            setTags([]);
            setNewTag('');
        }
    }, [isOpen, initialDate, fetchEntryForDate, fetchPrompts, prompts.length, fetchReflectionPoints]);
    
    const handleSave = async () => {
        if (!content.trim()) {
            setError("Journal content cannot be empty.");
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            await saveJournalEntry({
                entry_date: entryDate,
                content,
                prompt_id: selectedPromptId,
                valence,
                arousal,
                tags,
            });
            toast.success('Journal entry saved!');
            onSaveSuccess(); 
            fetchReflectionPoints(); 
        } catch (err: unknown) {
            console.error("Error saving journal entry:", err);
            const errorMessage = err instanceof Error ? err.message : "Failed to save entry. Please try again.";
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const selectedPromptText = prompts.find(p => p.id === selectedPromptId)?.text;

    const showReflectionPanel = !isFetchingReflections && reflectionPoints.length > 0;

    return (
        <>
            <Transition appear show={isOpen} as={React.Fragment}>
                <Dialog as="div" className="relative z-50" onClose={onClose}>
                    <Transition.Child
                        as={React.Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" aria-hidden="true" />
                    </Transition.Child>

                    <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
                        <Transition.Child
                            as={React.Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                            >
                            {/* Main Dialog Panel - Responsive stacked on mobile, side-by-side on desktop */}
                            <Dialog.Panel className={`w-full max-h-[90vh] rounded-xl bg-[#0a2a6e]/90 border border-white/20 shadow-2xl text-white flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden ${showReflectionPanel ? 'max-w-5xl' : 'max-w-2xl'}`}>
                                {/* Reflection Points Panel (Conditional) */}
                                {showReflectionPanel && (
                                    <div className="order-2 lg:order-1 w-full lg:w-1/3 lg:min-w-72 bg-ugm-blue-dark/30 border-t lg:border-t-0 lg:border-r border-white/10 lg:overflow-y-auto lg:max-h-[85vh]">
                                        <ReflectionPointsPanel
                                            reflectionPoints={reflectionPoints}
                                            entryDate={format(parseISO(entryDate), 'MMMM d, yyyy')}
                                            isLoading={isFetchingReflections}
                                        />
                                    </div>
                                )}

                                {/* Journal Entry Form */}
                                <div className="order-1 lg:order-2 flex-1 min-w-0 p-4 sm:p-6 lg:overflow-y-auto lg:max-h-[85vh]">
                                    {/* Prompt Selector */}
                                    <div className="mb-4">
                                        <label
                                            htmlFor="journal-prompt-select"
                                            className="text-sm font-medium text-gray-300 mb-2 flex items-center"
                                        >
                                            <FiMessageSquare className="mr-2 text-[#FFCA40]" aria-hidden="true" />
                                            Writing Prompt (optional)
                                        </label>
                                        <div className="relative">
                                            <select
                                                id="journal-prompt-select"
                                                value={selectedPromptId ?? ''}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setSelectedPromptId(value ? Number(value) : null);
                                                }}
                                                disabled={isFetchingPrompts || isFetchingEntry || isLoading}
                                                className={`w-full appearance-none bg-white/10 border border-white/20 rounded-md py-2.5 pl-3 pr-9 text-sm text-gray-200 disabled:opacity-50 ${FOCUS_RING}`}
                                            >
                                                <option value="" className="bg-[#0a2a6e] text-white">
                                                    {isFetchingPrompts ? 'Loading prompts...' : 'Free writing (no prompt)'}
                                                </option>
                                                {prompts.map((prompt) => (
                                                    <option key={prompt.id} value={prompt.id} className="bg-[#0a2a6e] text-white">
                                                        {prompt.text}
                                                    </option>
                                                ))}
                                            </select>
                                            <FiChevronDown
                                                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        {selectedPromptText && (
                                            <p className="mt-2 rounded-lg border border-[#FFCA40]/20 bg-[#FFCA40]/10 px-3 py-2 text-xs text-gray-200">
                                                {selectedPromptText}
                                            </p>
                                        )}
                                    </div>

                                    {/* Affective State Selection */}
                                    <div className="mb-4">
                                        <label className="text-sm font-medium text-gray-300 mb-2 flex items-center">
                                            <FiSmile className="mr-2 text-[#FFCA40]" />
                                            How are you feeling today?
                                        </label>
                                        <div className="p-4 bg-slate-700/30 rounded-xl border border-white/5">
                                            <AffectiveGrid 
                                                valence={valence} 
                                                arousal={arousal} 
                                                onChange={(v, a) => {
                                                    setValence(v);
                                                    setArousal(a);
                                                }}
                                                disabled={isFetchingEntry}
                                            />
                                        </div>
                                    </div>

                                    {/* Tags Input */}
                                    <div className="mb-4">
                                        <label className="text-sm font-medium text-gray-300 mb-2 flex items-center">
                                            <FiTag className="mr-2 text-[#FFCA40]" />
                                            Tags (optional)
                                        </label>
                                        <div className="flex items-center gap-2 mb-2">
                                            <input
                                                type="text"
                                                value={newTag}
                                                onChange={(e) => setNewTag(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && newTag.trim()) {
                                                        e.preventDefault();
                                                        setTags([...tags, newTag.trim()]);
                                                        setNewTag('');
                                                    }
                                                }}
                                                placeholder="Add a tag..."
                                                className="flex-1 bg-white/10 border border-white/20 rounded-md py-2 px-3 text-gray-200 focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] placeholder-gray-500"
                                                disabled={isFetchingEntry}
                                            />
                                            <button
                                                onClick={() => {
                                                    if (newTag.trim()) {
                                                        setTags([...tags, newTag.trim()]);
                                                        setNewTag('');
                                                    }
                                                }}
                                                disabled={isFetchingEntry || !newTag.trim()}
                                                className="px-4 py-2 bg-[#FFCA40] hover:bg-[#FFCA40]/90 text-slate-900 font-semibold rounded-md flex items-center justify-center transition disabled:opacity-50"
                                            >
                                                <FiPlus />
                                            </button>
                                        </div>
                                        {tags.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {tags.map((tag, index) => (
                                                    <span
                                                        key={index}
                                                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-700/50 text-gray-300 rounded-full text-sm"
                                                    >
                                                        #{tag}
                                                        <button
                                                            onClick={() => setTags(tags.filter((_, i) => i !== index))}
                                                            className="hover:text-red-400 transition-colors"
                                                        >
                                                            <FiX size={14} />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <textarea
                                        rows={9} // Adjusted rows for potentially less vertical space
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        placeholder={selectedPromptId ? "Respond to the prompt above..." : "What's on your mind today?"}
                                        className="w-full bg-white/10 border border-white/20 rounded-md p-3 text-gray-200 focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] placeholder-gray-500"
                                        disabled={isFetchingEntry || isLoading}
                                    />
                                    {content && (
                                        <p className="text-xs text-gray-400 mt-1 text-right">
                                            {content.trim().split(/\s+/).filter(word => word.length > 0).length} words
                                        </p>
                                    )}

                                    {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

                                    <div className="mt-6 flex justify-end space-x-3">
                                        <button
                                            type="button"
                                            onClick={onClose}
                                            disabled={isLoading}
                                            className="px-4 py-2 text-sm font-medium text-gray-300 hover:bg-white/10 rounded-md transition"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSave}
                                            disabled={isLoading || isFetchingEntry}
                                            className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-md flex items-center justify-center transition disabled:opacity-50"
                                        >
                                            {isLoading ? <FiLoader className="animate-spin mr-2" /> : <FiSave className="mr-2" />}
                                            Save Entry
                                        </button>
                                    </div>
                                </div>

                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </Dialog>
            </Transition>
        </>
    );
}