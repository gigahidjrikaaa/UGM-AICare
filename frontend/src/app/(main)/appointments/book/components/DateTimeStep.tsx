'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { addDays, format } from 'date-fns';
import { id } from 'date-fns/locale';
import { FiCalendar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { isDateSelectable, type TimeSlotOption } from '../constants';

interface DateTimeStepProps {
  currentWeekStart: Date;
  weekDates: Date[];
  selectedDate: string | null;
  selectedTime: TimeSlotOption | null;
  timeSlots: TimeSlotOption[];
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onSelectDate: (dateStr: string) => void;
  onSelectTime: (slot: TimeSlotOption) => void;
  onContinue: () => void;
}

export function DateTimeStep({
  currentWeekStart,
  weekDates,
  selectedDate,
  selectedTime,
  timeSlots,
  onPrevWeek,
  onNextWeek,
  onSelectDate,
  onSelectTime,
  onContinue,
}: DateTimeStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <h2 className="text-xl font-bold text-white mb-6">Select Date & Time</h2>

      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onPrevWeek}
            className="p-2 rounded-full hover:bg-white/10 transition"
            aria-label="Previous week"
          >
            <FiChevronLeft className="text-white" />
          </button>
          <h3 className="text-white font-medium">
            {format(currentWeekStart, 'd MMM')} - {format(addDays(currentWeekStart, 6), 'd MMM yyyy')}
          </h3>
          <button
            type="button"
            onClick={onNextWeek}
            className="p-2 rounded-full hover:bg-white/10 transition"
            aria-label="Next week"
          >
            <FiChevronRight className="text-white" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((date, i) => (
            <div key={`heading-${i}`} className="text-center">
              <p className="text-xs text-gray-400 mb-1">{format(date, 'EEE', { locale: id })}</p>
            </div>
          ))}

          {weekDates.map((date, i) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const isSelected = selectedDate === dateStr;
            const selectable = isDateSelectable(date);

            return (
              <button
                key={`date-${i}`}
                type="button"
                onClick={() => selectable && onSelectDate(dateStr)}
                disabled={!selectable}
                className={`py-2 rounded-lg text-center transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isSelected
                    ? 'bg-[#FFCA40] text-[#001D58]'
                    : selectable
                      ? 'hover:bg-white/20 bg-white/5'
                      : 'bg-white/5 text-white/30 cursor-not-allowed'
                }`}
              >
                <span className="text-sm block">{format(date, 'd')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="mb-8">
          <h3 className="text-white font-medium mb-3">Available Times</h3>
          <p className="text-sm text-gray-300 mb-4">
            <FiCalendar className="inline mr-2" />
            {format(new Date(selectedDate), 'EEEE, d MMMM yyyy', { locale: id })}
          </p>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {timeSlots.map((slot, i) => (
              <button
                key={`time-${i}`}
                type="button"
                onClick={() => slot.available && onSelectTime(slot)}
                disabled={!slot.available}
                className={`py-3 rounded-lg text-center transition ${
                  selectedTime?.time === slot.time
                    ? 'bg-[#FFCA40] text-[#001D58]'
                    : slot.available
                      ? 'hover:bg-white/20 bg-white/5'
                      : 'bg-white/5 text-white/30 cursor-not-allowed'
                }`}
              >
                {slot.time}
              </button>
            ))}
          </div>

          {timeSlots.length === 0 && (
            <p className="text-gray-300 text-center py-4">No available times for this date</p>
          )}
        </div>
      )}

      <div className="flex justify-between mt-8">
        <Link href="/">
          <button
            type="button"
            className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
          >
            Cancel
          </button>
        </Link>
        <button
          type="button"
          onClick={onContinue}
          disabled={!selectedDate || !selectedTime}
          className={`px-6 py-2 rounded-lg ${
            selectedDate && selectedTime
              ? 'bg-[#FFCA40] text-[#001D58] hover:bg-[#ffb700]'
              : 'bg-white/10 text-white/50 cursor-not-allowed'
          }`}
        >
          Continue
        </button>
      </div>
    </motion.div>
  );
}
