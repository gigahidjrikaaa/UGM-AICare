export interface TimeSlotOption {
  time: string;
  available: boolean;
}

export function generateTimeSlots(date: string | number | Date): TimeSlotOption[] {
  const day = new Date(date).getDay();

  if (day === 0 || day === 6) {
    return [
      { time: '09:00', available: true },
      { time: '10:30', available: false },
      { time: '13:00', available: true },
    ];
  }

  return [
    { time: '08:00', available: true },
    { time: '09:30', available: true },
    { time: '11:00', available: false },
    { time: '13:00', available: true },
    { time: '14:30', available: true },
    { time: '16:00', available: day !== 5 },
  ];
}

export function isDateSelectable(date: number | Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date >= today;
}
