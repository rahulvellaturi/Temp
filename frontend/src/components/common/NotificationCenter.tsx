import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { api } from '@/lib/api';
import { ENV } from '@/lib/constants';
import { toast } from '@/components/ui/toaster';
import { useAppSelector } from '@/hooks/useAppDispatch';
import { canOpen } from '@/lib/permissions';

interface Notice {
  id: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

const ago = (date: string) => {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 1440)} d ago`;
};

/** The page a notification leads to, narrowed to the claim or policy it names. */
const destination = ({ link = '', message }: Notice, role?: string) => {
  // Some staff are told about things on pages they may not open
  if (link.startsWith('/admin') && !canOpen(link, role)) return '/admin';
  const pattern = link.endsWith('/claims') ? /CLM-[A-Z0-9-]+/ : link.endsWith('/policies') ? /\b[A-Z]{3,4}-(?:DEMO|\d{4})-[A-Z0-9]+/ : null;
  const record = pattern && message.match(pattern)?.[0];
  return record ? `${link}?q=${record}` : link;
};

/** Bell with live updates: the server pushes each notification over an open event stream. */
const NotificationCenter: React.FC = () => {
  const token = useAppSelector((state) => state.auth.token);
  const role = useAppSelector((state) => state.auth.user?.role);
  const navigate = useNavigate();
  const [items, setItems] = useState<Notice[]>([]);
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const unread = items.filter((n) => !n.read).length;

  const load = useCallback(async () => {
    try {
      setItems((await api.get('/notifications')).data.notifications);
    } catch {
      /* the next reconnect tries again */
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    const abort = new AbortController();
    let retry: number;

    // fetch rather than EventSource, so the token travels in a header and not in the URL
    const listen = async () => {
      try {
        const response = await fetch(`${ENV.API_URL}/notifications/stream`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: abort.signal,
        });
        if (!response.ok || !response.body) throw new Error(String(response.status));
        setLive(true);
        await load();
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';
          events.forEach((event) => {
            const data = event.split('\n').find((line) => line.startsWith('data:'));
            if (!data) return;
            const notice: Notice = JSON.parse(data.slice(5));
            setItems((list) => [notice, ...list.filter((n) => n.id !== notice.id)]);
            toast.info(notice.title, notice.message);
          });
        }
      } catch {
        /* reconnect below */
      }
      if (!abort.signal.aborted) {
        setLive(false);
        retry = window.setTimeout(listen, 5000);
      }
    };
    listen();
    return () => {
      abort.abort();
      window.clearTimeout(retry);
    };
  }, [token, load]);

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setItems((list) => list.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-full border border-neutral-200 bg-white p-2.5"
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5 text-neutral-700" />
        {unread > 0 && (
          <motion.span
            key={unread}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white"
          >
            {unread}
          </motion.span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="flex items-center gap-2 font-semibold text-neutral-800">
                Notifications
                <span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-neutral-300'}`} />
                <span className="text-xs font-normal text-neutral-500">{live ? 'Live' : 'Reconnecting'}</span>
              </p>
              <button type="button" className="text-xs text-primary" onClick={markAllRead}>
                Mark all read
              </button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto">
              {items.length === 0 && <li className="p-6 text-center text-sm text-neutral-500">Nothing yet.</li>}
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`w-full border-b px-4 py-3 text-left hover:bg-neutral-50 ${n.read ? '' : 'bg-indigo-50'}`}
                    onClick={() => {
                      setOpen(false);
                      if (n.link) navigate(destination(n, role));
                    }}
                  >
                    <p className="text-sm font-medium text-neutral-800">{n.title}</p>
                    <p className="text-sm text-neutral-600">{n.message}</p>
                    <p className="mt-1 text-xs text-neutral-400">{ago(n.createdAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationCenter;
