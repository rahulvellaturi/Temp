import React, { useState } from 'react';

export interface SwapItem {
  id: string;
  content: React.ReactNode;
}

interface Props {
  /** Where this browser remembers the order. */
  storageKey: string;
  items: SwapItem[];
  /** Classes for each position: a card takes the size of the place it is dropped into. */
  slots: string[];
  className?: string;
}

const saved = (key: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
};

/** Drag one card onto another and the two trade places. */
const SwapGrid: React.FC<Props> = ({ storageKey, items, slots, className }) => {
  const [order, setOrder] = useState(() => saved(storageKey));
  const [dragged, setDragged] = useState('');
  const [over, setOver] = useState('');
  const rank = (id: string) => (order.indexOf(id) + 1 || order.length + 1 + items.findIndex((i) => i.id === id));
  const shown = [...items].sort((a, b) => rank(a.id) - rank(b.id));

  const swap = (target: string) => {
    const next = shown.map((i) => i.id);
    const [from, to] = [next.indexOf(dragged), next.indexOf(target)];
    if (from >= 0 && to >= 0) {
      [next[from], next[to]] = [next[to], next[from]];
      localStorage.setItem(storageKey, JSON.stringify(next));
      setOrder(next);
    }
    setDragged('');
    setOver('');
  };

  return (
    <div className={className}>
      {shown.map((item, index) => (
        <div
          key={item.id}
          data-card={item.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', item.id);
            e.dataTransfer.effectAllowed = 'move';
            setDragged(item.id);
          }}
          onDragOver={(e) => {
            if (!dragged) return;
            e.preventDefault();
            setOver(item.id);
          }}
          onDrop={(e) => {
            e.preventDefault();
            swap(item.id);
          }}
          onDragEnd={() => {
            setDragged('');
            setOver('');
          }}
          className={`min-w-0 cursor-grab rounded-2xl [&>*]:h-full ${slots[index] ?? ''} ${
            dragged === item.id ? 'opacity-40' : over === item.id && dragged ? 'ring-2 ring-primary' : ''
          }`}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
};

export default SwapGrid;
