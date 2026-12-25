import React, { useState } from 'react';
import { closestCenter, DndContext, DragEndEvent, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arraySwap, rectSwappingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface SwapItem {
  id: string;
  content: React.ReactNode;
  /** Width and height stay with the card wherever it is moved. */
  size?: string;
}

interface Props {
  /** Where this browser remembers the order. */
  storageKey: string;
  items: SwapItem[];
  className?: string;
}

const saved = (key: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
};

const Movable: React.FC<{ item: SwapItem }> = ({ item }) => {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-card={item.id}
      // Translate only: scaling would change the card's size while it moves
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`min-w-0 cursor-grab select-none rounded-2xl [&>*]:h-full [&>*]:overflow-hidden ${item.size ?? ''} ${
        isDragging ? 'relative z-20 cursor-grabbing shadow-2xl' : ''
      }`}
    >
      {item.content}
    </div>
  );
};

/** Drag one card onto another and the two trade places. */
const SwapGrid: React.FC<Props> = ({ storageKey, items, className = '' }) => {
  const [order, setOrder] = useState(() => saved(storageKey));
  // A short move or hold before dragging starts, so clicks and scrolling still work
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  );
  const rank = (id: string) => order.indexOf(id) + 1 || order.length + 1 + items.findIndex((i) => i.id === id);
  const shown = [...items].sort((a, b) => rank(a.id) - rank(b.id));
  const ids = shown.map((i) => i.id);

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arraySwap(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    localStorage.setItem(storageKey, JSON.stringify(next));
    setOrder(next);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
      <SortableContext items={ids} strategy={rectSwappingStrategy}>
        <div className={`grid grid-flow-dense items-start ${className}`}>
          {shown.map((item) => (
            <Movable key={item.id} item={item} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};

export default SwapGrid;
