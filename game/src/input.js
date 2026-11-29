// Input mouse + sentuh + keyboard untuk Runtuh Raya.
// Mengubah posisi layar ke koordinat dunia (canvas diskalakan ke jendela).

/** Pasang listener pada canvas; cb menerima event dunia {x, y, type}. */
export function attachInput(canvas, handlers) {
  let dragging = false;
  let last = null;

  function toWorld(ev) {
    const rect = canvas.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function down(ev) {
    ev.preventDefault();
    const p = toWorld(ev);
    dragging = true;
    last = p;
    handlers.press(p);
  }

  function move(ev) {
    if (!dragging) return;
    ev.preventDefault();
    const p = toWorld(ev);
    handlers.drag(p, last);
    last = p;
  }

  function up(ev) {
    if (!dragging) return;
    ev.preventDefault();
    dragging = false;
    handlers.release(last ?? toWorld(ev));
    last = null;
  }

  canvas.addEventListener('mousedown', down);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mouseup', up);
  canvas.addEventListener('mouseleave', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);
  canvas.addEventListener('touchcancel', up);
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    handlers.key(ev.key.toLowerCase());
  });

  return {
    /** Apakah pointer sedang menahan. */
    isDragging() {
      return dragging;
    },
  };
}
