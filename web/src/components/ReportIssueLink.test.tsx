import {render, screen} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {I18nProvider} from '../i18n/I18n';
import {SideMenu} from '../app/SideMenu';
import {SignIn} from '../pages/SignIn';

const formUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfzzUHlmR2MPi4Ku7DVp_zGMJvTu2_sLx1McUEnSk0GFqucWg/viewform';

it('offers issue reporting in a separate tab before sign-in', () => {
  render(<SignIn onSignIn={vi.fn()} />);
  const link = screen.getByRole('link', {name: 'Report an issue (opens in a new tab)'});
  expect(link).toHaveAttribute('href', formUrl);
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

it('offers the same reporting form in the sidebar in Kannada', () => {
  render(<I18nProvider language="kn" setLanguage={vi.fn()}>
    <SideMenu role="Teacher" route="about" onNavigate={vi.fn()} collapsed mobileOpen={false}
      onToggleCollapsed={vi.fn()} onCloseMobile={vi.fn()} />
  </I18nProvider>);
  expect(screen.getByRole('link', {name: 'ಸಮಸ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ (ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ)'})).toHaveAttribute('href', formUrl);
});
