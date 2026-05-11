import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
  icon?: React.ReactNode;
}

const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, id, error, icon, type, className, ...rest }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="auth-field">
        <label htmlFor={id} className="auth-label">
          {label}
        </label>

        <div className="auth-input-wrap">
          {/* Left icon */}
          {icon && (
            <span className="auth-input-icon auth-input-icon--left" aria-hidden="true">
              {icon}
            </span>
          )}

          <input
            ref={ref}
            id={id}
            type={resolvedType}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={[
              'auth-input',
              icon ? 'auth-input--icon-left' : '',
              isPassword ? 'auth-input--icon-right' : '',
              error ? 'auth-input--error' : '',
              className ?? '',
            ]
              .filter(Boolean)
              .join(' ')}
            {...rest}
          />

          {/* Password toggle */}
          {isPassword && (
            <button
              type="button"
              className="auth-input-icon auth-input-icon--right auth-pw-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={0}
            >
              {showPassword ? (
                <EyeOff size={16} strokeWidth={2} />
              ) : (
                <Eye size={16} strokeWidth={2} />
              )}
            </button>
          )}
        </div>

        {error && (
          <p id={`${id}-error`} role="alert" className="auth-field-error">
            {error}
          </p>
        )}
      </div>
    );
  }
);

InputField.displayName = 'InputField';
export default InputField;
