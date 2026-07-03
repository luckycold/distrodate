import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import type { DistroProfile } from "../core/types";
import { lineageFor } from "../core/lineages";

const DISMISS_THRESHOLD = 64;

type Props = {
  profile: DistroProfile;
  photoUrl: string;
  photoFallback: string;
  onClose: () => void;
};

export const ProfileSheet = ({ profile, photoUrl, photoFallback, onClose }: Props) => {
  const race = lineageFor(profile.lineage);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef(0);
  const dragPull = useRef(0);
  const dragging = useRef(false);
  const [pullY, setPullY] = useState(0);

  const atScrollTop = () => (scrollRef.current?.scrollTop ?? 0) <= 4;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const startPull = (clientY: number) => {
    if (!atScrollTop()) return false;
    dragging.current = true;
    dragStartY.current = clientY;
    dragPull.current = 0;
    return true;
  };

  const movePull = (clientY: number) => {
    if (!dragging.current) return;
    const dy = clientY - dragStartY.current;
    if (dy <= 0) {
      dragPull.current = 0;
      setPullY(0);
      return;
    }
    dragPull.current = dy;
    setPullY(dy);
  };

  const endPull = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (dragPull.current >= DISMISS_THRESHOLD) onClose();
    dragPull.current = 0;
    setPullY(0);
  };

  const onGrabPointerDown = (event: ReactPointerEvent) => {
    if (!startPull(event.clientY)) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onGrabPointerMove = (event: ReactPointerEvent) => {
    if (!dragging.current) return;
    movePull(event.clientY);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      if (el.scrollTop > 4) return;
      if (event.deltaY > 0) {
        event.preventDefault();
        onClose();
      }
    };

    let touchStartY = 0;
    let touchPulling = false;

    const onTouchStart = (event: TouchEvent) => {
      if (!atScrollTop() || event.touches.length !== 1) return;
      touchStartY = event.touches[0].clientY;
      touchPulling = true;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!touchPulling || event.touches.length !== 1) return;
      const dy = event.touches[0].clientY - touchStartY;
      if (dy > 8 && atScrollTop()) {
        event.preventDefault();
        dragging.current = true;
        movePull(event.touches[0].clientY);
      } else if (dy <= 0) {
        touchPulling = false;
        endPull();
      }
    };

    const onTouchEnd = () => {
      touchPulling = false;
      endPull();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [onClose]);

  const sheet = (
    <div className="profile-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="profile-sheet"
        style={{ transform: pullY > 0 ? `translateY(${pullY}px)` : undefined }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="profile-sheet-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <div
          className="profile-sheet-grab"
          onPointerDown={onGrabPointerDown}
          onPointerMove={onGrabPointerMove}
          onPointerUp={endPull}
          onPointerCancel={endPull}
        >
          <span className="profile-sheet-grab-bar" aria-hidden />
          <span className="profile-sheet-grab-hint">Pull down to return to card</span>
        </div>
        <div ref={scrollRef} className="profile-sheet-scroll">
          <div
            className="profile-sheet-hero profile-sheet-hero-img"
            style={{ backgroundImage: `url(${photoUrl}), ${photoFallback}` }}
          >
            <div className="profile-sheet-hero-shade" />
            <h2>
              {profile.name}
              <span className="age"> {profile.age}</span>
            </h2>
          </div>
          <div className="profile-sheet-body">
            <p className="profile-tagline">{profile.tagline}</p>
            <p className="profile-distance">{profile.hometown}</p>
            <section><h3>About</h3><p>{profile.bio}</p></section>
            <section><h3>Ideal date</h3><p>{profile.idealDate}</p></section>
            <section><h3>Would text you first</h3><p className="profile-quote">&ldquo;{profile.firstMessage}&rdquo;</p></section>
            <section>
              <h3>What people say</h3>
              <ul className="profile-vibes">
                {profile.communityVibes.map((line) => <li key={line}>{line}</li>)}
                {profile.says.map((line) => <li key={line} className="profile-vibes-personal">{line}</li>)}
              </ul>
            </section>
            <section className="profile-race-block">
              <h3>Race</h3>
              <p className="profile-race-name">{race.label}</p>
              <p className="profile-race-blurb">{race.blurb}</p>
            </section>
            {profile.easterEgg && <p className="profile-easter">{profile.easterEgg}</p>}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(sheet, document.body);
};
