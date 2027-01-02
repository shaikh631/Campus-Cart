import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FormField } from '../src/pages/Auth/FormField';

describe('password visibility toggle', () => {
  afterEach(cleanup);

  it('reveals and masks a password without changing its value', () => {
    render(
      <FormField
        name="password"
        label="Password"
        type="password"
        value="campus-secret"
        onChange={() => {}}
        autoComplete="new-password"
      />
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput.type).toBe('password');
    expect(passwordInput.value).toBe('campus-secret');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');
    expect(passwordInput.value).toBe('campus-secret');

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput.type).toBe('password');
  });
});
