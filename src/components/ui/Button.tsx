import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
          {
            // variants
            'bg-[#2563eb] text-white hover:bg-[#1d4ed8] active:scale-95': variant === 'primary',
            'bg-white text-[#0a0a0a] border border-[#e2e4e8] hover:bg-[#f0f2f5] active:scale-95': variant === 'secondary',
            'text-[#6b7280] hover:text-[#0a0a0a] hover:bg-[#f0f2f5] active:scale-95': variant === 'ghost',
            'bg-red-900/30 text-red-400 border border-red-800 hover:bg-red-900/50 active:scale-95': variant === 'danger',
            // sizes
            'text-xs px-3 py-1.5': size === 'sm',
            'text-sm px-4 py-2': size === 'md',
            'text-base px-6 py-3': size === 'lg',
          },
          className,
        )}
        {...props}
      >
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
