import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, Select } from '../../components/ui';

export function FormField({ label, options, ...props }) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  if (options) {
    return <Select label={label} options={[{ value: '', label: 'Select' }, ...options]} required {...props} />;
  }

  if (props.type === 'password') {
    const inputId = props.id || props.name;

    return (
      <div className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
        <label htmlFor={inputId}>{label}</label>
        <span className="relative">
          <input
            {...props}
            id={inputId}
            type={isPasswordVisible ? 'text' : 'password'}
            className="w-full rounded-xl border border-line bg-white px-4 py-3 pr-20 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-gray-100"
            required
          />
          <button
            type="button"
            className="absolute inset-y-0 right-3 my-auto flex h-fit items-center rounded px-1 text-brand hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            aria-pressed={isPasswordVisible}
            onClick={() => setIsPasswordVisible((visible) => !visible)}
          >
            {isPasswordVisible
              ? <EyeOff size={18} aria-hidden="true" />
              : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
      </div>
    );
  }

  return <Input label={label} required {...props} />;
}
