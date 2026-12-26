"use client";

import { motion } from "framer-motion";
import { FiUser, FiCalendar, FiArrowLeft } from "@/icons";

interface SignupStep2Props {
  formData: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
  };
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function SignupStep2({ formData, onChange, onNext, onBack }: SignupStep2Props) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-white">Kenalan Dulu</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Name Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="block text-sm font-medium text-white/90 mb-2">
              <FiUser className="inline mr-1" />
              Nama Depan *
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={onChange}
              required
              className="w-full px-4 py-3 bg-white/8 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
              placeholder="Nama depan kamu"
            />
          </div>
          <div>
            <label htmlFor="lastName" className="block text-sm font-medium text-white/90 mb-2">
              <FiUser className="inline mr-1" />
              Nama Belakang *
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={onChange}
              required
              className="w-full px-4 py-3 bg-white/8 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
              placeholder="Nama belakang kamu"
            />
          </div>
        </div>

        {/* Date of Birth */}
        <div>
          <label htmlFor="dateOfBirth" className="block text-sm font-medium text-white/90 mb-2">
            <FiCalendar className="inline mr-1" />
            Tanggal Lahir
          </label>
          <input
            type="date"
            id="dateOfBirth"
            name="dateOfBirth"
            value={formData.dateOfBirth}
            onChange={onChange}
            className="w-full px-4 py-3 bg-white/8 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
          />
        </div>

        {/* Gender */}
        <div>
          <label htmlFor="gender" className="block text-sm font-medium text-white/90 mb-2">
            Jenis Kelamin
          </label>
          <select
            id="gender"
            name="gender"
            value={formData.gender}
            onChange={onChange}
            className="w-full px-4 py-3 bg-white/8 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#FFCA40] focus:border-[#FFCA40] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
          >
            <option value="" className="bg-[#001d58] text-white">Pilih jenis kelamin</option>
            <option value="male" className="bg-[#001d58] text-white">Laki-laki</option>
            <option value="female" className="bg-[#001d58] text-white">Perempuan</option>
            <option value="other" className="bg-[#001d58] text-white">Lainnya</option>
            <option value="prefer_not_to_say" className="bg-[#001d58] text-white">Tidak ingin menyebutkan</option>
          </select>
        </div>

        {/* Navigation Buttons */}
        <div className="flex gap-4">
          <motion.button
            type="button"
            onClick={onBack}
            className="flex-1 bg-white/10 text-white font-semibold py-4 px-6 rounded-xl transition-colors duration-200 border border-white/20 hover:bg-white/20"
          >
            <FiArrowLeft className="inline mr-2" />
            Kembali
          </motion.button>
          <motion.button
            type="submit"
            className="flex-1 bg-linear-to-r from-[#FFCA40] to-[#FFD700] text-[#001D58] font-semibold py-4 px-6 rounded-xl transition-colors duration-200 shadow-lg hover:from-[#FFD700] hover:to-[#FFCA40]"
          >
            Lanjut →
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}
