import { gsap } from 'gsap';

type FloatingCursorController = {
  show: (clientX: number, clientY: number) => void;
  move: (clientX: number, clientY: number) => void;
  hide: () => void;
};

export function createFloatingCursor(
  cursorEl: HTMLElement | null,
  enabled: boolean,
): FloatingCursorController {
  if (!enabled || !cursorEl) {
    return {
      show: () => {},
      move: () => {},
      hide: () => {},
    };
  }

  let visible = false;
  gsap.set(cursorEl, {
    xPercent: -50,
    yPercent: -50,
    x: -120,
    y: -120,
    scale: 0.35,
    opacity: 0,
  });

  const moveX = gsap.quickTo(cursorEl, 'x', { duration: 0.28, ease: 'power3.out' });
  const moveY = gsap.quickTo(cursorEl, 'y', { duration: 0.28, ease: 'power3.out' });

  return {
    show(clientX, clientY) {
      if (!visible) {
        cursorEl.setAttribute('data-cursor-active', '');
        gsap.set(cursorEl, { x: clientX, y: clientY });
      } else {
        moveX(clientX);
        moveY(clientY);
      }
      visible = true;
      gsap.to(cursorEl, {
        opacity: 1,
        scale: 1,
        duration: 0.36,
        ease: 'expo.out',
        overwrite: 'auto',
      });
    },
    move(clientX, clientY) {
      // Scrolling can hide the badge without another pointerenter.
      if (!visible) return this.show(clientX, clientY);
      moveX(clientX);
      moveY(clientY);
    },
    hide() {
      if (!visible) return;
      visible = false;
      cursorEl.removeAttribute('data-cursor-active');
      gsap.to(cursorEl, {
        opacity: 0,
        scale: 0.35,
        duration: 0.22,
        ease: 'power2.in',
        overwrite: 'auto',
      });
    },
  };
}
