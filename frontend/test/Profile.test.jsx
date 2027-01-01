import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../src/context/contextValue';

const apiGet = vi.hoisted(() => vi.fn());
const apiPatch = vi.hoisted(() => vi.fn());
vi.mock('../src/services/api', () => ({ default: { get: apiGet, patch: apiPatch } }));

import Profile from '../src/pages/Profile';

const user = {
  id: 'seller-1',
  name: 'Student Seller',
  college: 'Campus',
  department: 'Engineering',
  year: 2,
  email: 'seller@campus.edu'
};

describe('seller payment preferences', () => {
  afterEach(cleanup);
  beforeEach(() => {
    apiGet.mockReset();
    apiPatch.mockReset();
  });

  it('requires a valid UPI ID and saves the enabled preference', async () => {
    apiGet.mockResolvedValue({
      data: { data: { upiId: '', paymentPreferences: { upiEnabled: false, cashOnPickupEnabled: true } } }
    });
    apiPatch.mockResolvedValue({
      data: { data: { upiId: 'student@bank', paymentPreferences: { upiEnabled: true, cashOnPickupEnabled: true } } }
    });

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user, setUser: vi.fn() }}>
          <Profile/>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    const upiIdInput = await screen.findByLabelText('UPI ID');
    const upiCheckbox = screen.getByRole('checkbox', { name: /Accept UPI Payment/ });
    const saveButton = screen.getByRole('button', { name: 'Save payment methods' });

    expect(upiCheckbox.disabled).toBe(true);
    expect(saveButton.disabled).toBe(false);

    fireEvent.change(upiIdInput, { target: { value: 'not-valid' } });
    expect(upiIdInput.getAttribute('aria-invalid')).toBe('true');
    expect(upiCheckbox.disabled).toBe(true);
    expect(saveButton.disabled).toBe(true);

    fireEvent.change(upiIdInput, { target: { value: 'student@bank' } });
    expect(upiCheckbox.disabled).toBe(false);
    fireEvent.click(upiCheckbox);
    expect(upiCheckbox.checked).toBe(true);
    fireEvent.click(saveButton);

    await waitFor(() => expect(apiPatch).toHaveBeenCalledWith('/users/payment-preferences', {
      upiId: 'student@bank',
      paymentPreferences: { upiEnabled: true, cashOnPickupEnabled: true }
    }));
    expect(await screen.findByText('Payment preferences saved.')).toBeTruthy();
  });
});
