/**
 * @vitest-environment jsdom
 */

import { useEffect } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useOverlayParam } from '../useOverlayParam.js';

interface Captured {
  api: ReturnType<typeof useOverlayParam>;
  goBack: () => void;
  current: { pathname: string; search: string; action: string };
}
const probe = {} as Captured;

function Probe() {
  const api = useOverlayParam('dialog');
  const navigate = useNavigate();
  const location = useLocation();
  const action = useNavigationType();
  useEffect(() => {
    probe.api = api;
    probe.goBack = () => void navigate(-1);
    probe.current = { pathname: location.pathname, search: location.search, action };
  });
  return null;
}

function setup(initial: string) {
  render(
    <MemoryRouter initialEntries={['/start', initial]} initialIndex={1}>
      <Routes>
        <Route path="*" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('useOverlayParam', () => {
  afterEach(cleanup);

  it('opens with a new history entry so Back closes it and stays on the page', () => {
    setup('/settings?tab=users');
    act(() => probe.api.open('create-user'));
    expect(probe.api.value).toBe('create-user');
    expect(probe.current.search).toBe('?tab=users&dialog=create-user');

    act(() => probe.goBack());
    expect(probe.api.value).toBeNull();
    expect(probe.current).toMatchObject({ pathname: '/settings', search: '?tab=users' });
  });

  it('closes by popping its own entry exactly once, even when called twice', () => {
    setup('/settings?tab=users');
    act(() => probe.api.open('create-user'));
    act(() => {
      probe.api.close();
      probe.api.close();
    });
    expect(probe.api.value).toBeNull();
    expect(probe.current).toMatchObject({ pathname: '/settings', search: '?tab=users' });
  });

  it('opens from a deep link and closes in place without leaving the page', () => {
    setup('/settings?tab=users&dialog=create-user');
    expect(probe.api.value).toBe('create-user');
    act(() => probe.api.close());
    expect(probe.api.value).toBeNull();
    expect(probe.current).toEqual({ pathname: '/settings', search: '?tab=users', action: 'REPLACE' });
  });
});
