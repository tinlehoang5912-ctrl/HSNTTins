import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

interface IntroProps {
  onFinish: () => void;
  logoUrl?: string;
}

export const Intro: React.FC<IntroProps> = ({ onFinish, logoUrl }) => {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // Stage 0: Initial delay
    // Stage 1: Logo outline/reveal
    // Stage 2: Logo full fill
    // Stage 3: Trigger finish
    
    const timers = [
      setTimeout(() => setStage(1), 500),
      setTimeout(() => setStage(2), 2000),
      setTimeout(() => onFinish(), 3500),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onFinish]);

  const defaultLogo = "https://newtecons.vn/wp-content/uploads/2022/05/logo-newtecons.png";
  const displayLogo = logoUrl || defaultLogo;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
      className="fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center overflow-hidden"
    >
      <div className="relative flex flex-col items-center">
        {/* Logo Container */}
        <div className="relative w-64 h-32 flex items-center justify-center">
          <AnimatePresence>
            {stage >= 1 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: stage === 1 ? 0.3 : 1, 
                  scale: stage === 1 ? 0.9 : 1,
                  filter: stage === 1 ? "grayscale(100%) brightness(1.5)" : "grayscale(0%) brightness(1)"
                }}
                transition={{ 
                  duration: 1.5, 
                  ease: "easeOut" 
                }}
                className="relative"
              >
                <img 
                  src={displayLogo} 
                  alt="Logo" 
                  className="w-full h-auto object-contain"
                  referrerPolicy="no-referrer"
                />
                
                {/* Reveal line effect (mimicking the video's drawing) */}
                {stage === 1 && (
                  <motion.div 
                    initial={{ left: "-10%" }}
                    animate={{ left: "110%" }}
                    transition={{ duration: 1.5, ease: "easeInOut", repeat: Infinity }}
                    className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-12 z-10"
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Background patterns (subtle) */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.05 }}
        transition={{ duration: 2 }}
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, #000 1px, transparent 0)`,
          backgroundSize: '40px 40px'
        }}
      />
    </motion.div>
  );
};
