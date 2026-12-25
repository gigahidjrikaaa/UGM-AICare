export type {
  Appointment,
  AppointmentStats,
  AppointmentType,
  AvailabilitySchedule,
  Certification,
  Counselor,
  CounselorCertification,
  CounselorCreate,
  CounselorDashboardStats,
  CounselorEducation,
  CounselorListResponse,
  CounselorResponse,
  CounselorStats,
  CounselorUpdate,
  CounselorUser,
  CreateAppointmentData,
  Education,
  GetMyAppointmentsParams,
  TimeSlot,
  UpdateAppointmentData,
} from './appointments/types';

export {
  cancelAppointment,
  createAppointment,
  getAppointment,
  getAppointmentType,
  getAppointmentTypes,
  getCounselorById,
  getCounselorOptions,
  getMyAppointments,
  getMyAppointmentStats,
  getPublicCounselor,
  updateAppointment,
  updateAppointmentNotes,
} from './appointments/student';

export {
  createCounselor,
  deleteCounselor,
  getAdminCounselor,
  getCounselorStatsAdmin,
  getCounselorUsers,
  listCounselors,
  toggleCounselorAvailabilityAdmin,
  updateCounselor,
} from './appointments/admin';

export {
  getCounselorAppointment,
  getCounselorAppointments,
  getCounselorProfile,
  getCounselorStats,
  getTodayAppointments,
  toggleCounselorAvailability,
  updateCounselorProfile,
} from './appointments/counselor';
