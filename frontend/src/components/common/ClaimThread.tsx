import React, { useEffect, useState } from 'react';
import Button from '@/components/common/Button';
import { api } from '@/lib/api';
import { attempt } from '@/lib/attempt';
import { day } from '@/lib/format';

interface Message {
  id: string;
  content: string;
  timestamp: string;
  sender?: { firstName: string; lastName: string };
}

const ClaimThread: React.FC<{ claimId: string; readOnly?: boolean }> = ({ claimId, readOnly }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const url = `/conversations/${claimId}`;

  useEffect(() => {
    api.get(url).then((r) => setMessages(r.data.messages)).catch(() => setMessages([]));
  }, [url]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    attempt(async () => {
      setMessages((await api.post(url, { content: text })).data.messages);
      setText('');
    }, 'Message sent', 'Message not sent');
  };

  return (
    <section>
      <h3 className="mb-3 text-lg font-medium">Messages</h3>
      {messages.length === 0 && <p className="text-sm text-neutral-500">No messages yet.</p>}
      {messages.map((m) => (
        <p key={m.id} className="mb-2 rounded-md bg-neutral-50 p-2 text-sm">
          <strong>{m.sender ? `${m.sender.firstName} ${m.sender.lastName}` : 'AssureMe'}</strong>
          <span className="text-neutral-500"> • {day(m.timestamp)}</span>
          <br />
          {m.content}
        </p>
      ))}
      {!readOnly && (
        <form onSubmit={send} className="flex gap-2">
          <input
            aria-label="Message"
            className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
            placeholder="Write a message"
            value={text}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" size="sm">Send</Button>
        </form>
      )}
    </section>
  );
};

export default ClaimThread;
