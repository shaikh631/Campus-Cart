import { Input, Select } from '../../components/ui';

export function FormField({ label, options, ...props }) {
  return options
    ? <Select label={label} options={[{ value: '', label: 'Select' }, ...options]} required {...props} />
    : <Input label={label} required {...props} />;
}
