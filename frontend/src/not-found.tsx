"use client";

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { FaArrowLeft, FaMagic, FaRobot, FaStar } from '@/icons';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  AnimatedAika,
  FloatingParticles,
  GlitchText,
  TypewriterText,
} from '@/components/not-found/NotFoundEffects';

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

export default function NotFound() {
  const mounted = useSyncExternalStore(subscribeNoop, getClientMounted, getServerMounted);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowMessage(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-linear-to-br from-[#001D58] via-[#00308F] to-[#1e3a8a] flex flex-col relative overflow-hidden">
      <FloatingParticles />

      <div className="absolute inset-0">
        <motion.div
          className="absolute top-20 left-10 w-32 h-32 bg-[#FFCA40]/10 rounded-full blur-xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-20 right-10 w-48 h-48 bg-[#75BFFF]/10 rounded-full blur-2xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center p-4 relative z-10">
        <div className="max-w-lg w-full">
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, type: 'spring', stiffness: 100 }}
            className="bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 overflow-hidden shadow-2xl relative"
          >
            <motion.div
              className="absolute inset-0 bg-linear-to-r from-[#FFCA40]/20 via-[#38BDF8]/20 to-[#FFCA40]/20 rounded-3xl"
              animate={{
                background: [
                  'linear-gradient(90deg, rgba(255,202,64,0.2) 0%, rgba(56,189,248,0.2) 50%, rgba(255,202,64,0.2) 100%)',
                  'linear-gradient(90deg, rgba(56,189,248,0.2) 0%, rgba(255,202,64,0.2) 50%, rgba(56,189,248,0.2) 100%)',
                  'linear-gradient(90deg, rgba(255,202,64,0.2) 0%, rgba(56,189,248,0.2) 50%, rgba(255,202,64,0.2) 100%)',
                ],
              }}
              transition={{ duration: 3, repeat: Infinity }}
            />

            <div className="bg-linear-to-r from-[#001545] to-[#173a7a] p-8 flex justify-center relative">
              <AnimatedAika />

              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute"
                  style={{ top: `${20 + i * 10}%`, left: `${10 + i * 15}%` }}
                  animate={{
                    scale: [0, 1, 0],
                    rotate: [0, 180, 360],
                    opacity: [0, 1, 0],
                  }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                >
                  <FaMagic className="text-[#FFCA40] text-sm" />
                </motion.div>
              ))}
            </div>

            <div className="p-8 text-center relative">
              <GlitchText className="text-4xl font-bold text-white mb-2">404</GlitchText>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-xl font-semibold text-white/90 mb-4"
              >
                Oops! Aika can&apos;t find this page
              </motion.h2>

              <AnimatePresence>
                {showMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="mb-6"
                  >
                    <TypewriterText
                      text="Don't worry! Even AI companions get lost sometimes. Let's help you find your way back to mental wellness."
                      className="text-gray-300 text-sm leading-relaxed"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/">
                  <motion.button
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.2 }}
                    whileHover={{
                      scale: 1.05,
                      boxShadow: '0 10px 30px rgba(255, 202, 64, 0.3)',
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="px-8 py-3 bg-linear-to-r from-[#FFCA40] to-[#FF8C00] text-[#001D58] rounded-full font-bold flex items-center justify-center w-full sm:w-auto transition-[color,background-color,opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group"
                  >
                    <FaArrowLeft className="mr-2 group-hover:-translate-x-1 transition-transform" />
                    Back to Home
                  </motion.button>
                </Link>

                <Link href="/aika">
                  <motion.button
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.4 }}
                    whileHover={{
                      scale: 1.05,
                      boxShadow: '0 10px 30px rgba(255, 255, 255, 0.2)',
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="px-8 py-3 bg-white/20 text-white rounded-full font-bold flex items-center justify-center backdrop-blur-sm w-full sm:w-auto border border-white/30 hover:bg-white/30 transition-[background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group"
                  >
                    <FaRobot className="mr-2 group-hover:rotate-12 transition-transform" />
                    Talk to Aika
                  </motion.button>
                </Link>
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2 }}
                className="mt-6 p-4 bg-white/5 rounded-2xl border border-white/10"
              >
                <p className="text-xs text-white/70">
                  💡 <strong>Fun fact:</strong> This 404 page was designed to make getting lost a
                  little more delightful!
                </p>
              </motion.div>
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.5 }}
            className="text-center text-white/60 text-sm mt-8"
          >
            Need help? Contact{' '}
            <motion.a
              href="mailto:support@ugm-aicare.com"
              className="text-[#FFCA40] hover:text-[#FF8C00] transition-colors duration-300"
              whileHover={{ scale: 1.05 }}
            >
              support@ugm-aicare.com
            </motion.a>
          </motion.p>
        </div>
      </div>

      <motion.footer
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 3 }}
        className="py-6 px-6 text-center border-t border-white/10 bg-black/20 backdrop-blur-sm"
      >
        <p className="text-sm text-gray-400">
          © 2025 Universitas Gadjah Mada. All rights reserved.
        </p>
        <motion.div
          className="flex justify-center mt-2 space-x-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3.5 }}
        >
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
            >
              <FaStar className="text-[#FFCA40]/50 text-xs" />
            </motion.div>
          ))}
        </motion.div>
      </motion.footer>
    </main>
  );
}
