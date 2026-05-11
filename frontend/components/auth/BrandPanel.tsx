import React from 'react';
import { motion } from 'framer-motion';
import { Microscope, ShieldCheck, Clock, ChevronRight } from 'lucide-react';

const features = [
  {
    icon: <Microscope size={18} strokeWidth={1.8} />,
    text: 'SVM classifier trained on clinical dermatology data',
  },
  {
    icon: <ShieldCheck size={18} strokeWidth={1.8} />,
    text: 'Secure, private — your data stays yours',
  },
  {
    icon: <Clock size={18} strokeWidth={1.8} />,
    text: 'Results in under 60 seconds',
  },
];

export default function BrandPanel() {
  return (
    <div className="auth-brand">
      {/* Logo mark */}
      <motion.div
        className="auth-brand-logo"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Microscope size={32} strokeWidth={1.6} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="auth-brand-eyebrow">DermaDx AI</p>
        <h1 className="auth-brand-headline">
          AI-powered<br />skin diagnosis
        </h1>
        <p className="auth-brand-sub">
          Upload a photo and answer a few guided questions to get a
          clear, explainable assessment in seconds.
        </p>
      </motion.div>

      {/* Feature list */}
      <motion.ul
        className="auth-brand-features"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.25 }}
      >
        {features.map((f, i) => (
          <motion.li
            key={i}
            className="auth-brand-feature"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: 0.3 + i * 0.08 }}
          >
            <span className="auth-brand-feature-icon">{f.icon}</span>
            <span>{f.text}</span>
          </motion.li>
        ))}
      </motion.ul>

      {/* Abstract illustration — pure CSS geometric shapes */}
      <div className="auth-brand-illustration" aria-hidden="true">
        <div className="auth-illus-ring auth-illus-ring--1" />
        <div className="auth-illus-ring auth-illus-ring--2" />
        <div className="auth-illus-ring auth-illus-ring--3" />
        <div className="auth-illus-dot auth-illus-dot--1" />
        <div className="auth-illus-dot auth-illus-dot--2" />
        <div className="auth-illus-dot auth-illus-dot--3" />
      </div>

      {/* Disclaimer */}
      <p className="auth-brand-disclaimer">
        For informational purposes only. Not a substitute for professional medical advice.
      </p>
    </div>
  );
}
