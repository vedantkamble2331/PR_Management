import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  // A blank placeholder by default: :placeholder-shown is what tells a floating
  // label whether the field is still empty.
  { className, invalid, placeholder = ' ', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full h-12 rounded-lg bg-input px-3.5 text-[16px] text-foreground placeholder:text-muted-foreground/60',
        'border border-border transition',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
        invalid && 'border-danger focus:ring-danger',
        className,
      )}
      {...props}
    />
  )
})

export interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: ReactNode
  children: ReactNode
  className?: string
  /** Shifts the floating label right, for controls with a prefix such as +91. */
  labelLeft?: string
}

export function Field({ label, htmlFor, error, hint, children, className, labelLeft }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {/* The label comes after the control so it paints on top of it; the
          .field-float rules place it inside and lift it when the field fills. */}
      <div className="field-float">
        {children}
        <label htmlFor={htmlFor} style={labelLeft ? { left: labelLeft } : undefined}>
          {label}
        </label>
      </div>
      {hint && !error && <p className="text-xs text-muted-foreground/80">{hint}</p>}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
