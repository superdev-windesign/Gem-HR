import { GoogleLogin } from '@react-oauth/google'
import { RiMoonLine, RiShieldCheckLine, RiSunLine } from '@remixicon/react'
import { useAuth } from '../store/AuthContext'
import { useTheme } from '../store/ThemeContext'

import { Alert, SegmentedControl, SegmentedControlItem } from '@windesign-ds/react'

export default function Login() {
  const { login, error, setError } = useAuth()
  const { theme, setTheme } = useTheme()

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden p-3 lg:flex">
        <div className="flex flex-1 flex-col justify-between rounded-surface border border-line bg-muted p-12">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 place-items-center rounded-control-md bg-accent-600 text-body-md-strong text-on-action shadow-raised">W</div>
            <span className="text-title-sm-strong text-fg">Windesign OS</span>
          </div>
          <div>
            <h1 className="text-display-sm text-fg">Run your entire<br />business from<br />one workspace.</h1>
            <p className="mt-4 max-w-md text-body-md text-fg-secondary">Employees, payroll, invoices, clients, expenses, documents and finance, unified, secure and always in sync.</p>
          </div>
          <p className="text-body-sm text-fg-tertiary">© {new Date().getFullYear()} Windesign Studio</p>
        </div>
      </div>

      {/* Auth panel */}
      <div className="relative flex flex-col items-center justify-center p-6 sm:p-12">
        <SegmentedControl className="absolute end-5 top-5" aria-label="Theme" selectedKeys={[theme]} onSelectionChange={(k) => { const v = [...k][0]; if (v) setTheme(v) }}>
          <SegmentedControlItem id="light" aria-label="Light theme"><RiSunLine className="size-4" /></SegmentedControlItem>
          <SegmentedControlItem id="dark" aria-label="Dark theme"><RiMoonLine className="size-4" /></SegmentedControlItem>
        </SegmentedControl>

        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <div className="grid size-10 place-items-center rounded-control-md bg-accent-600 text-body-md-strong text-on-action shadow-raised">W</div>
            <span className="text-title-sm-strong text-fg">Windesign OS</span>
          </div>

          <h2 className="text-title-lg-strong text-fg">Welcome back</h2>
          <p className="mt-1 mb-8 text-body-md text-fg-tertiary">Sign in with your authorized Google account to continue.</p>

          {error && <Alert tone="danger" className="mb-5" title={error} />}

          <div className="flex justify-center [color-scheme:light]">
            <GoogleLogin
              onSuccess={(cr) => login(cr.credential)}
              onError={() => setError('Google sign-in failed. Please try again.')}
              theme={theme === 'dark' ? 'filled_black' : 'outline'}
              size="large"
              width="320"
              text="continue_with"
              shape="pill"
            />
          </div>

          <div className="mt-8 flex items-start gap-2 text-caption text-fg-tertiary">
            <RiShieldCheckLine className="mt-px size-3.5 shrink-0" aria-hidden />
            <span>Access is restricted to approved accounts. Your identity is verified by Google.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
