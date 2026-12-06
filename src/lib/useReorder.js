import { useRef, useState } from 'react';

// Pointer-based drag-to-reorder that works with BOTH mouse and touch.
// Drag the grip handle; other rows slide out of the way (list mode) or the
// target cell lights up (grid mode); releasing commits the move.
//
//   const ro = useReorder({ count, move, axis: 'y' | 'grid' });
//   <li ref={ro.register(i)} style={ro.itemStyle(i)} className={ro.itemClass(i)}>
//     <span className="grip" {...ro.handleProps(i)}><Icon name="grip"/></span>
//
// `move(from, to)` must splice-move the item in your state array.
export function useReorder({ count, move, axis = 'y' }) {
  const [drag, setDrag] = useState(null); // { index, over, dx, dy, h }
  const els = useRef(new Map());
  const s = useRef(null);

  const register = (i) => (el) => {
    if (el) els.current.set(i, el);
    else els.current.delete(i);
  };

  const hitTest = (x, y, skip) => {
    for (const [idx, el] of els.current) {
      if (idx === skip) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return idx;
    }
    return null;
  };

  const handleProps = (i) => ({
    onPointerDown: (e) => {
      if (count < 2) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const h = els.current.get(i)?.getBoundingClientRect().height || 0;
      s.current = { i, x0: e.clientX, y0: e.clientY, over: i, h };
      setDrag({ index: i, over: i, dx: 0, dy: 0, h });
    },
    onPointerMove: (e) => {
      const st = s.current;
      if (!st) return;
      const dx = e.clientX - st.x0;
      const dy = e.clientY - st.y0;
      const hit = hitTest(e.clientX, e.clientY, st.i);
      if (hit != null) st.over = hit;
      setDrag({ index: st.i, over: st.over, dx, dy, h: st.h });
    },
    onPointerUp: () => {
      const st = s.current;
      if (!st) return;
      s.current = null;
      setDrag(null);
      if (st.over !== st.i) move(st.i, st.over);
    },
    onPointerCancel: () => { s.current = null; setDrag(null); },
    style: { touchAction: 'none' },
  });

  const itemStyle = (i) => {
    if (!drag) return undefined;
    if (i === drag.index) {
      return {
        transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.03)`,
        zIndex: 30, position: 'relative', transition: 'none',
      };
    }
    if (axis === 'y') {
      // Rows between origin and target slide one slot to make room.
      const { index, over, h } = drag;
      const gap = 8;
      if (index < over && i > index && i <= over) return { transform: `translateY(-${h + gap}px)` };
      if (index > over && i < index && i >= over) return { transform: `translateY(${h + gap}px)` };
    }
    return undefined;
  };

  const itemClass = (i) => {
    if (!drag) return '';
    if (i === drag.index) return 'reorder--drag';
    if (axis === 'grid' && i === drag.over) return 'reorder--target';
    return 'reorder--shift';
  };

  return { register, handleProps, itemStyle, itemClass, dragging: !!drag };
}

// splice-move helper (drag semantics: insert at target, not swap)
export function spliceMove(arr, from, to) {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
