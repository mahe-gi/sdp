import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
  children: React.ReactNode;
}

export default function AuthButton({
  loading = false,
  loadingText,
  children,
  disabled,
  ...rest
}: AuthButtonProps) {
  return (
    <motion.button
      type="submit"
      disabled={loading || disabled}
      aria-busy={loading}
      whileHover={!loading && !disabled ? { scale: 1.015 } : {}}
      whileTap={!loading && !disabled ? { scale: 0.985 } : {}}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`auth-btn${loading || disabled ? ' auth-btn--disabled' : ''}`}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {...(rest as any)}
    >
      {loading ? (
        <>
          <Loader2 size={16} className="auth-btn-spinner" aria-hidden="true" />
          <span>{loadingText ?? 'Please wait…'}</span>
        </>
      ) : (
        children
      )}
    </motion.button>
  );
}
