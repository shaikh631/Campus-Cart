const controlClass = 'w-full rounded-xl border border-line bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-gray-100';

const buttonVariants = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink hover:bg-brand-soft',
  subtle: 'bg-transparent text-brand hover:bg-brand-soft',
  danger: 'bg-red-700 text-white hover:bg-red-800'
};

export function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60 ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ title, className = '', children, ...props }) {
  return (
    <section className={`rounded-2xl border border-line bg-white shadow-sm ${className}`} {...props}>
      {title && <h2 className="text-xl font-semibold text-ink">{title}</h2>}
      {children}
    </section>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
      {label}
      <input className={`${controlClass} ${className}`} {...props} />
    </label>
  );
}

export function Textarea({ label, className = '', ...props }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
      {label}
      <textarea className={`${controlClass} min-h-32 resize-y ${className}`} {...props} />
    </label>
  );
}

export function Select({ label, options = [], className = '', children, placeholder = 'Select an option', ...props }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
      {label}
      <select className={`${controlClass} ${className}`} {...props}>
        {children || <>
          {options[0]?.value !== '' && <option value="">{placeholder}</option>}
          {options.map((option) => {
            const item = typeof option === 'string' ? { value: option, label: option } : option;
            return <option key={item.value || item.label} value={item.value}>{item.label}</option>;
          })}
        </>}
      </select>
    </label>
  );
}

export function Feedback({ variant = 'error', className = '', ...props }) {
  const styles = variant === 'success'
    ? 'border-green-200 bg-green-50 text-green-800'
    : 'border-red-200 bg-red-50 text-red-800';

  return (
    <p
      role={variant === 'success' ? 'status' : 'alert'}
      className={`rounded-xl border px-4 py-3 text-sm ${styles} ${className}`}
      {...props}
    />
  );
}

export function PageState({ title, message, action, loading = false, className = '' }) {
  return (
    <div className={`grid min-h-64 place-items-center rounded-2xl border border-line bg-white p-8 text-center ${className}`}>
      <div>
        {loading && <span aria-hidden="true" className="mx-auto mb-4 block size-8 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />}
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {message && <p className="mt-2 text-sm text-muted">{message}</p>}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}
