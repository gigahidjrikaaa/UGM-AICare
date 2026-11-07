"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { FaArrowLeft, FaExclamationTriangle, FaRedo } from 'react-icons/fa';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#001D58] to-[#00308F] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden shadow-xl"
          >
            {/* Illustration */}
            <div className="bg-gradient-to-r from-[#001545] to-[#173a7a] p-6 flex justify-center">
              <div className="h-32 w-32 rounded-full bg-[#FFCA40]/20 flex items-center justify-center">
                <FaExclamationTriangle className="text-[#FFCA40] text-5xl" />
              </div>
            </div>

            {/* Message */}
            <div className="p-6 text-center">
              <h1 className="text-3xl font-bold text-white mb-2">Something went wrong</h1>
              <p className="text-gray-300 mb-6">
                The page failed to load. You can try again, or head back to the home page.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={reset}
                  className="px-6 py-2 bg-[#FFCA40] text-[#001D58] rounded-full font-bold flex items-center justify-center w-full sm:w-auto"
                >
                  <FaRedo className="mr-2" />
                  Try again
                </button>
                <Link href="/">
                  <span className="px-6 py-2 bg-white/20 text-white rounded-full font-bold flex items-center justify-center w-full sm:w-auto backdrop-blur-sm">
                    <FaArrowLeft className="mr-2" />
                    Back to Home
                  </span>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
