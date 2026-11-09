import { cn } from '@/lib/cn';
import { motion } from 'framer-motion';

export default function Card({ className, children, hover = false, ...props }) {
  return (
    <div
      className={cn('card p-6', hover && 'transition-shadow hover:shadow-glow', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function MotionCard({ className, children, delay = 0, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: 'easeOut' }}
      className={cn('card p-6', className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
