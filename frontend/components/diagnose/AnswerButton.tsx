import React from 'react';

interface AnswerButtonProps {
  label: string;
  value: number;
  selected: boolean;
  onClick: (value: number) => void;
  ariaLabel?: string;
}

export default function AnswerButton({
  label,
  value,
  selected,
  onClick,
  ariaLabel,
}: AnswerButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={ariaLabel ?? label}
      onClick={() => onClick(value)}
      style={{
        padding: '10px 20px',
        border: selected ? '2px solid #0070f3' : '2px solid #d0d0d0',
        borderRadius: 8,
        background: selected ? '#e8f0fe' : '#fff',
        color: selected ? '#0070f3' : '#333',
        fontWeight: selected ? 600 : 400,
        fontSize: 15,
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        outline: 'none',
        minWidth: 100,
      }}
      onFocus={(e) => {
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0,112,243,0.3)';
      }}
      onBlur={(e) => {
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {label}
    </button>
  );
}
