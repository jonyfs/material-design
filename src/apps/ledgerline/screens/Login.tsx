import React from 'react';
import {View, Text, ScrollView} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {TextField} from '../../../components/forms/TextField';
import {PasswordField} from '../../../components/forms/PasswordField';
import {MaskedField} from '../../../components/forms/MaskedField';
import {OTPInput} from '../../../components/forms/OTPInput';
import {Switch} from '../../../components/forms/Switch';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Countdown} from '../../../components/collections/Countdown';
import {Card} from '../../../components/core/Card';
import {Divider} from '../../../components/core/Divider';
import {Icon} from '../../../components/core/Icon';
import {Avatar} from '../../../components/core/Avatar';
import {Stepper} from '../../../components/navigation/Stepper';
import {TopAppBar} from '../../../components/navigation/TopAppBar';
import {Carousel} from '../../../components/expressive/Carousel';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {Placeholder} from '../../_shared';
import {useCtl, useL} from '../store';
import {DEMO_NOTE} from '../ui';
import {DEMO_ACCESS as DEMO} from '../data';

const MAX_TRIES = 3;
const LOCK_MS = 30000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_RULES = [
  {label: 'At least 10 characters', test: (v: string) => v.length >= 10},
  {label: 'An uppercase letter', test: (v: string) => /[A-Z]/.test(v)},
  {label: 'A number', test: (v: string) => /\d/.test(v)},
  {label: 'A symbol', test: (v: string) => /[^A-Za-z0-9]/.test(v)},
];

const WORKSPACES = [
  {key: 'hq', label: 'Harbor & Pine Supply Co.', supporting: 'Head office, all branches'},
  {key: 'np', label: 'North Pier branch', supporting: 'Trade counter and depot'},
  {key: 'sc', label: 'Stone Creek yard', supporting: 'Bulk and contract sales'},
];

type View_ = 'signin' | 'otp' | 'forgot' | 'workspace';

export function Login() {
  const ctl = useCtl();
  const {colors, typescale} = useTheme();
  const remember = useL((s) => s.remember);
  const savedEmail = useL((s) => s.email);
  const phrase = useL((s) => s.phrase);
  const fails = useL((s) => s.fails);
  const lockedUntil = useL((s) => s.lockedUntil);
  const [view, setView] = React.useState<View_>('signin');
  const [email, setEmail] = React.useState(remember ? savedEmail : '');
  const [pw, setPw] = React.useState('');
  const [zip, setZip] = React.useState('');
  const [zipOk, setZipOk] = React.useState(true);
  const [touched, setTouched] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [sso, setSso] = React.useState<string | null>(null);
  const [code, setCode] = React.useState('');
  const [codeErr, setCodeErr] = React.useState(false);
  const [ws, setWs] = React.useState(0);
  const locked = lockedUntil > 0;

  const emailErr = touched && !EMAIL.test(email.trim());
  const signIn = () => {
    setTouched(true);
    setInfo(null);
    if (locked) return;
    if (!EMAIL.test(email.trim()) || !pw) { setError('Enter your email and password.'); return; }
    if (zip && !zipOk) { setError('Check the branch ZIP code, or leave it empty.'); return; }
    if (email.trim().toLowerCase() === DEMO.email && pw === phrase) {
      ctl.set({fails: 0, email: ctl.store.getState().remember ? email.trim() : ''});
      setError(null); setCode(''); setCodeErr(false); setView('otp');
      return;
    }
    const n = fails + 1;
    if (n >= MAX_TRIES) {
      // The one place a wall-clock read is allowed: a lockout timer started by a press.
      ctl.set({fails: n, lockedUntil: Date.now() + LOCK_MS});
      setError('Too many attempts. Sign in is locked for 30 seconds.');
    } else {
      ctl.set({fails: n});
      setError(`Email or password is incorrect. ${MAX_TRIES - n} ${MAX_TRIES - n === 1 ? 'try' : 'tries'} left. Use the demo access below.`);
    }
  };
  const verify = (c: string) => {
    if (c === DEMO.code) { setCodeErr(false); setView('workspace'); } else setCodeErr(true);
  };
  const enter = () => { ctl.reset(); ctl.set({phase: 'app', workspace: WORKSPACES[ws].label, live: true, toast: {screen: '*', msg: `Signed in to ${WORKSPACES[ws].label} with live data on`}}); };

  return (
    <View style={{flex: 1, backgroundColor: colors.surface}}>
      <TopAppBar variant="small" title="Ledgerline" />
      <ScrollView style={{flex: 1}} contentContainerStyle={{padding: 16, alignItems: 'center'}}>
        <View style={{width: '100%', maxWidth: 440, gap: 16}}>
          <View style={{alignItems: 'center', gap: 8}}>
            <Avatar icon="account_balance" size="l" name="Ledgerline" />
            <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface, textAlign: 'center'}]}>
              {view === 'workspace' ? 'Choose a workspace' : view === 'otp' ? 'Two-step check' : view === 'forgot' ? 'Reset your password' : 'Sign in to Ledgerline'}
            </Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, textAlign: 'center'}]}>Orders, stock, invoices and the books for Harbor & Pine Supply Co.</Text>
          </View>

          {view === 'signin' ? (
            <Card variant="outlined" style={{padding: 16, gap: 12}}>
              {locked ? (
                <Banner tone="error" title="Sign in is locked">
                  <Countdown endsAt={lockedUntil} duration={LOCK_MS} format={(t) => `Try again in ${t}`} onExpired={() => { ctl.set({fails: 0, lockedUntil: 0}); setError(null); }} />
                </Banner>
              ) : error ? <Banner tone="error">{error}</Banner> : info ? <Banner tone="success">{info}</Banner> : null}
              <TextField variant="outlined" label="Work email" value={email} keyboardType="email-address" autoComplete="email" autoCapitalize="none" disabled={locked}
                error={emailErr} errorText="Enter a valid email address, for example name@company.example.com" onChangeText={(v) => { setEmail(v); setError(null); }} onBlur={() => setTouched(true)} />
              <PasswordField label="Password" value={pw} mode="current" disabled={locked} onChangeText={(v) => { setPw(v); setError(null); }} onSubmitEditing={signIn} />
              <MaskedField format="zipUS" label="Branch ZIP code (optional)" variant="outlined" value={zip} disabled={locked} supporting="Narrows the workspace list"
                onChangeText={(raw) => setZip(raw)} onValidChange={setZipOk} />
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
                <Text style={[typescale.bodyMedium, {color: colors.onSurface, flexShrink: 1}]}>Remember my email on this device</Text>
                <Switch accessibilityLabel="Remember my email on this device" value={remember} onValueChange={(v) => ctl.set({remember: v})} />
              </View>
              <Button variant="filled" size="m" disabled={locked} onPress={signIn}>Sign in</Button>
              <Button variant="text" size="m" onPress={() => { setView('forgot'); setError(null); }}>Forgot password?</Button>
              <Divider />
              <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>Or continue with</Text>
              <Button variant="outlined" size="m" icon={<Icon name="badge" />} disabled={locked} onPress={() => setSso('Single sign-on is simulated here. Use the demo access below.')}>Company single sign-on</Button>
              <Button variant="outlined" size="m" icon={<Icon name="fingerprint" />} disabled={locked} onPress={() => setSso('Passkeys are simulated here. Use the demo access below.')}>Passkey</Button>
              <Snackbar inline open={!!sso} showClose onDismiss={() => setSso(null)}>{sso ?? ''}</Snackbar>
              <Banner tone="info" icon="key" title="Demo access">
                {`Email ${DEMO.email}, password ${phrase}, two-step code ${DEMO.code}. Nothing is checked on a server and nothing is stored. ${DEMO_NOTE}`}
              </Banner>
            </Card>
          ) : null}

          {view === 'otp' ? (
            <Card variant="outlined" style={{padding: 16, gap: 12}}>
              <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`Enter the 6-digit code for ${email.trim()}. Demo code: ${DEMO.code}.`}</Text>
              <OTPInput label="Verification code" length={6} value={code} error={codeErr} errorText="That code is not right. Try again." autoFocus onChangeText={(v) => { setCode(v); setCodeErr(false); }} onComplete={verify} />
              <Button variant="filled" size="m" onPress={() => verify(code)}>Verify</Button>
              <Button variant="text" size="m" onPress={() => { setView('signin'); setPw(''); }}>Back to sign in</Button>
            </Card>
          ) : null}

          {view === 'forgot' ? <Forgot onDone={(msg) => { setInfo(msg); setView('signin'); setPw(''); }} onBack={() => setView('signin')} /> : null}

          {view === 'workspace' ? (
            <Card variant="outlined" style={{padding: 16, gap: 12}}>
              <Carousel label="Workspaces" variant="uncontained" items={WORKSPACES.map((w, i) => ({key: w.key, label: w.label, supporting: w.supporting, media: <Placeholder seed={`ws:${w.key}:${i}`} height={96} />}))} onSelect={(_, i) => setWs(i)} />
              <SegmentedList items={WORKSPACES.map((w) => ({headline: w.label, supporting: w.supporting}))} selectedIndex={ws} onSelect={setWs} accessibilityLabel="Workspace" />
              <Button variant="filled" size="m" onPress={enter}>{`Open ${WORKSPACES[ws].label}`}</Button>
              <Button variant="text" size="m" onPress={() => setView('signin')}>Not you? Sign out</Button>
            </Card>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function Forgot({onDone, onBack}: {onDone: (msg: string) => void; onBack: () => void}) {
  const ctl = useCtl();
  const {colors, typescale} = useTheme();
  const [step, setStep] = React.useState(0);
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [codeErr, setCodeErr] = React.useState(false);
  const [pw, setPw] = React.useState('');
  const [again, setAgain] = React.useState('');
  const [err, setErr] = React.useState<string | null>(null);
  const strong = PASSWORD_RULES.every((r) => r.test(pw));
  const submit = () => {
    if (!strong) { setErr('The new password does not meet every rule yet.'); return; }
    if (pw !== again) { setErr('The two passwords do not match.'); return; }
    ctl.set({phrase: pw});
    onDone('Password updated for this demo session. Sign in with your new password.');
  };
  return (
    <Card variant="outlined" style={{padding: 16, gap: 12}}>
      <Stepper steps={[{label: 'Email'}, {label: 'Code'}, {label: 'New password'}]} active={step} />
      {err ? <Banner tone="error">{err}</Banner> : null}
      {step === 0 ? (
        <>
          <TextField variant="outlined" label="Work email" value={email} keyboardType="email-address" autoCapitalize="none" onChangeText={setEmail} />
          <Button variant="filled" size="m" onPress={() => (EMAIL.test(email.trim()) ? (setErr(null), setStep(1)) : setErr('Enter a valid email address.'))}>Send code</Button>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`A code was sent to ${email.trim()} (simulated). Demo code: ${DEMO.code}.`}</Text>
          <OTPInput label="Reset code" length={6} value={code} error={codeErr} errorText="That code is not right." onChangeText={(v) => { setCode(v); setCodeErr(false); }} onComplete={(c) => (c === DEMO.code ? (setErr(null), setStep(2)) : setCodeErr(true))} />
        </>
      ) : null}
      {step === 2 ? (
        <>
          <PasswordField label="New password" mode="new" value={pw} rules={PASSWORD_RULES} onChangeText={(v) => { setPw(v); setErr(null); }} />
          <PasswordField label="Repeat new password" mode="new" value={again} error={again.length > 0 && again !== pw} errorText="Does not match" onChangeText={setAgain} onSubmitEditing={submit} />
          <Button variant="filled" size="m" onPress={submit}>Update password</Button>
        </>
      ) : null}
      <Button variant="text" size="m" onPress={onBack}>Back to sign in</Button>
    </Card>
  );
}
