import { motion } from 'motion/react';
import { cn } from '../lib/utils';

type Mood = 'happy' | 'thinking' | 'sleepy' | 'excited';

interface RobotFaceProps {
  mood: Mood;
}

export default function RobotFace({ mood }: RobotFaceProps) {
  // Variantes pour les yeux (clignotement inclus)
  const eyeVariants: any = {
    blink: {
      scaleY: [1, 1, 0.1, 1, 1],
      transition: {
        duration: 4,
        repeat: Infinity,
        times: [0, 0.8, 0.85, 0.9, 1],
        ease: "easeInOut"
      }
    },
    sleepy: { scaleY: 0.1, transition: { duration: 0.5 } },
    thinking: { scaleY: 0.8, transition: { duration: 0.5 } },
    excited: { scaleY: 1.1, transition: { duration: 0.2 } }
  };

  // Variantes pour la bouche (mouvement fluide sans jitter)
  const mouthVariants: any = {
    happy: {
      height: 22,
      width: 78,
      borderRadius: '0 0 82px 82px',
      borderBottom: '7px solid #9de8ff',
      backgroundColor: 'transparent',
      scaleY: [1, 0.6, 1], // Ouverture/fermeture fluide
      transition: {
        scaleY: { duration: 3, repeat: Infinity, ease: "easeInOut" },
        default: { duration: 0.5 }
      }
    },
    excited: {
      height: 30,
      width: 90,
      borderRadius: '0 0 82px 82px',
      borderBottom: '7px solid #9de8ff',
      backgroundColor: 'transparent',
      scale: [1, 1.1, 1],
      transition: {
        scale: { duration: 0.4, repeat: Infinity },
        default: { duration: 0.3 }
      }
    },
    thinking: {
      height: 10,
      width: 40,
      borderRadius: '999px',
      backgroundColor: '#9de8ff',
      borderBottom: 'none',
      transition: { duration: 0.5 }
    },
    sleepy: {
      height: 14,
      width: 76,
      borderRadius: '999px',
      backgroundColor: '#9de8ff',
      borderBottom: 'none',
      transition: { duration: 0.5 }
    }
  };

  return (
    <div className="flex-1 rounded-[1.3rem] bg-[radial-gradient(circle_at_top,rgba(98,211,255,0.16),rgba(0,0,0,0.92))] flex items-center justify-center relative overflow-hidden">
      <div className="w-full flex flex-col items-center gap-[22px]">
        {/* Yeux */}
        <div className="flex gap-[34px] items-center justify-center">
          {[0, 1].map((i) => (
            <motion.div
              key={i}
              variants={eyeVariants}
              animate={mood === 'happy' ? 'blink' : mood}
              className="bg-[#9de8ff] shadow-[0_0_22px_rgba(98,211,255,0.5)]"
              style={{ 
                width: mood === 'thinking' ? 34 : 38,
                height: mood === 'thinking' ? 42 : 52,
                borderRadius: '50%'
              }}
            />
          ))}
        </div>

        {/* Bouche ou Indicateur de réflexion */}
        {mood === 'thinking' ? (
          <div className="relative w-10 h-10 flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className="absolute w-full h-full rounded-full border-2 border-[#9de8ff]/30 border-t-[#9de8ff]"
            />
            <motion.div
              animate={{ scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-[#9de8ff]"
            />
          </div>
        ) : (
          <motion.div
            variants={mouthVariants}
            animate={mood}
            className="shadow-[0_0_18px_rgba(98,211,255,0.45)]"
          />
        )}
      </div>
    </div>
  );
}
