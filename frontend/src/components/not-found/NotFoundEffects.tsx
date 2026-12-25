"use client";

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BiSad,
  BiSmile,
  FaHeart,
  FaSearch,
  FaStar,
} from '@/icons';

const PARTICLE_CONFIGS = Array.from({ length: 15 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 29 + 11) % 94}%`,
  dx: ((i % 2 === 0 ? 1 : -1) * (30 + (i * 13) % 60)),
  dy: ((i % 3 === 0 ? -1 : 1) * (25 + (i * 17) % 55)),
  duration: 12 + (i % 7) * 2.5,
}));

export const FloatingParticles = React.memo(function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {PARTICLE_CONFIGS.map((p) => (
        <motion.div
          key={p.id}
          className="absolute w-2 h-2 bg-[#FFCA40]/30 rounded-full"
          style={{ left: p.left, top: p.top }}
          animate={{
            x: [0, p.dx, 0],
            y: [0, p.dy, 0],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      ))}
    </div>
  );
});

export const AnimatedAika = React.memo(function AnimatedAika() {
  const [expression, setExpression] = useState<'happy' | 'sad' | 'thinking'>('sad');

  useEffect(() => {
    const expressions: ('happy' | 'sad' | 'thinking')[] = ['sad', 'thinking', 'happy'];
    let index = 0;

    const interval = setInterval(() => {
      setExpression(expressions[index]);
      index = (index + 1) % expressions.length;
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      className="relative"
      animate={{
        y: [0, -10, 0],
        rotate: [-2, 2, -2],
      }}
      transition={{
        duration: 4,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <div className="h-40 w-40 rounded-full bg-linear-to-br from-[#FFCA40] to-[#FF8C00] flex items-center justify-center shadow-xl">
        <motion.div
          key={expression}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {expression === 'sad' && <BiSad className="text-[#001D58] text-6xl" />}
          {expression === 'thinking' && <FaSearch className="text-[#001D58] text-4xl" />}
          {expression === 'happy' && <BiSmile className="text-[#001D58] text-6xl" />}
        </motion.div>
      </div>

      <motion.div
        className="absolute -top-2 -right-2"
        animate={{
          y: [-5, -15, -5],
          opacity: [0.7, 1, 0.7],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          delay: 0.5,
        }}
      >
        <FaHeart className="text-red-400 text-xl" />
      </motion.div>

      <motion.div
        className="absolute -bottom-2 -left-2"
        animate={{
          y: [-8, -18, -8],
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 2.5,
          repeat: Infinity,
          delay: 1,
        }}
      >
        <FaStar className="text-yellow-300 text-lg" />
      </motion.div>
    </motion.div>
  );
});

export const GlitchText = React.memo(function GlitchText({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 200);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.h1
      className={`relative ${className ?? ''}`}
      animate={
        isGlitching
          ? {
              x: [0, -2, 2, -1, 1, 0],
            }
          : {}
      }
      transition={{ duration: 0.2 }}
    >
      {children}
      {isGlitching && (
        <>
          <span className="absolute top-0 left-0 text-red-500 opacity-70 -translate-x-1">
            {children}
          </span>
          <span className="absolute top-0 left-0 text-blue-500 opacity-70 translate-x-1">
            {children}
          </span>
        </>
      )}
    </motion.h1>
  );
});

export const TypewriterText = React.memo(function TypewriterText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const [displayText, setDisplayText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayText((prev) => prev + text[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, 50);

      return () => clearTimeout(timeout);
    }
  }, [currentIndex, text]);

  return (
    <p className={className}>
      {displayText}
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ duration: 0.8, repeat: Infinity }}
        className="inline-block w-0.5 h-5 bg-current ml-1"
      />
    </p>
  );
});
