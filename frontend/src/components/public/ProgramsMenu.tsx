import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { PROGRAM_PATHS, type ProgramLink } from './programLinks';

const PANEL_WIDTH = 300;
const GAP = 8;

export function ProgramsMenu({ label, links }: { label: string; links: ProgramLink[] }) {
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const [pos, setPos] = useState({ top: 0, left: 0, width: PANEL_WIDTH });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  const menuId = useId();
  const active = PROGRAM_PATHS.includes(pathname);

  const close = useCallback((restoreFocus = false) => {
    setOpenOn(null);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  const openMenu = (withKeyboard: boolean) => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(PANEL_WIDTH, window.innerWidth - GAP * 2);
    const left = Math.min(Math.max(GAP, rect.left), window.innerWidth - width - GAP);
    setPos({ top: rect.bottom + 6, left, width });
    focusFirst.current = withKeyboard;
    setOpenOn(pathname);
  };

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpenOn(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    const onMove = () => setOpenOn(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close]);

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openMenu(true);
    }
  };

  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => items[(i + items.length) % items.length]?.focus();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(items.length - 1);
    } else if (e.key === 'Tab') {
      setOpenOn(null);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`nav-pill programs-menu-trigger${active ? ' active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : openMenu(false))}
        onKeyDown={onButtonKey}
      >
        {label}
        <ChevronDown size={14} aria-hidden="true" className={`programs-menu-caret${open ? ' is-open' : ''}`} />
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            id={menuId}
            role="menu"
            aria-label={label}
            className="programs-menu-panel"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            onKeyDown={onPanelKey}
          >
            {links.map(({ to, label: name, detail, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                role="menuitem"
                className={`programs-menu-item${pathname === to ? ' is-current' : ''}`}
                aria-current={pathname === to ? 'page' : undefined}
                onClick={() => setOpenOn(null)}
              >
                <span className="programs-menu-icon">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="programs-menu-text">
                  <strong>{name}</strong>
                  <small>{detail}</small>
                </span>
              </Link>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
