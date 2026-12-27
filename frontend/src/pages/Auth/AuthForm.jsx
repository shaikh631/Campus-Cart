import { FormField } from './FormField';
import { Button, Feedback } from '../../components/ui';

export function AuthForm({ rows, form, buttonText, children }) {
  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={form.handleSubmit}>
      {rows.map((row) => (
        <div key={row[0].name} className={row.length > 1 ? 'grid gap-4 sm:grid-cols-2' : undefined}>
          {row.map((field) => (
            <FormField
              key={field.name}
              {...field}
              value={form.values[field.name]}
              onChange={form.handleChange}
            />
          ))}
        </div>
      ))}
      {form.error && <Feedback>{form.error}</Feedback>}
      {children}
      <Button type="submit" className="w-full" disabled={form.isSubmitting}>{form.isSubmitting ? 'Please wait...' : buttonText}</Button>
    </form>
  );
}
