import React, { useEffect, useState } from 'react';
import Button from '@/components/common/Button';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';

const TwoFactor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [setup, setSetup] = useState<{ qrCode: string; manualEntryKey: string } | null>(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    api.get('/auth/mfa').then((r) => setEnabled(r.data.enabled)).catch(() => undefined);
  }, []);

  const start = () =>
    attempt(async () => setSetup((await api.post('/auth/mfa/setup')).data), 'Scan the code to finish', 'Setup failed');

  const confirm = () =>
    attempt(
      async () => {
        await api.post(enabled ? '/auth/mfa/disable' : '/auth/mfa/verify', { token: code });
        setEnabled(!enabled);
        setSetup(null);
        setCode('');
      },
      enabled ? 'Two-factor turned off' : 'Two-factor turned on',
      'That code was not accepted'
    );

  return (
    <div className="border-b border-neutral-100 py-3">
      <h4 className="font-medium">Two-factor authentication: {enabled ? 'on' : 'off'}</h4>
      <p className="text-sm text-neutral-600">Uses any free authenticator app.</p>
      {setup && (
        <div className="my-2">
          <img src={setup.qrCode} alt="Authenticator QR code" />
          <p className="text-sm">Or enter this key: <code>{setup.manualEntryKey}</code></p>
        </div>
      )}
      {!enabled && !setup ? (
        <Button variant="outline" className="mt-2" onClick={start}>Set up</Button>
      ) : (
        <div className="mt-2 flex gap-2">
          <input
            aria-label="6-digit code"
            inputMode="numeric"
            placeholder="6-digit code"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            value={code}
            onChange={(e) => setCode(e.target.value.trim())}
          />
          <Button onClick={confirm}>{enabled ? 'Turn off' : 'Turn on'}</Button>
        </div>
      )}
    </div>
  );
};

export default TwoFactor;
