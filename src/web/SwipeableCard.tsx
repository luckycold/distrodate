import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { DistroProfile, SwipeChoice } from "../core/types";
import { lineageFor } from "../core/lineages";
import { distroPhotoUrl } from "../core/distroPhotos";
import { ProfileSheet } from "./ProfileSheet";

const SWIPE_THRESHOLD = 72;
const TAP_THRESHOLD = 28;
const ROTATION_FACTOR = 0.08;

type Props = {
  distro: DistroProfile;
  nextDistro?: DistroProfile;
  count: number;
  total: number;
  onSwipe: (choice: SwipeChoice) => void;
};

const photoForLineage = (lineage: DistroProfile["lineage"]) => {
  const palettes: Record<DistroProfile["lineage"], string> = {
    debian: "linear-gradient(160deg, #5c6bc0 0%, #3949ab 50%, #1a237e 100%)",
    fedora: "linear-gradient(160deg, #42a5f5 0%, #1565c0 50%, #0d47a1 100%)",
    arch: "linear-gradient(160deg, #26c6da 0%, #00838f 50%, #004d40 100%)",
    suse: "linear-gradient(160deg, #66bb6a 0%, #2e7d32 50%, #1b5e20 100%)",
    independent: "linear-gradient(160deg, #ab47bc 0%, #6a1b9a 50%, #4a148c 100%)",
  };
  return palettes[lineage];
};

export const SwipeableCard = ({ distro, nextDistro, count, total, onSwipe }: Props) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [exiting, setExiting] = useState<SwipeChoice | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ x: 0, y: 0 });
  const exitTimer = useRef<number | null>(null);
  const exitingRef = useRef(false);
  const maxMovement = useRef(0);
  const openedProfile = useRef(false);

  const resetDrag = () => {
    exitingRef.current = false;
    setDragX(0);
    setDragY(0);
    setDragging(false);
    setExiting(null);
  };

  useLayoutEffect(() => {
    resetDrag();
    setProfileOpen(false);
  }, [distro.id]);

  const flyOut = useCallback(
    (choice: SwipeChoice) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      setExiting(choice);
      const offX = choice === "pass" ? -window.innerWidth : choice === "date" ? window.innerWidth : 0;
      const offY = choice === "maybe" ? -window.innerHeight * 0.6 : 0;
      setDragX(offX);
      setDragY(offY);
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
      exitTimer.current = window.setTimeout(() => {
        onSwipe(choice);
        resetDrag();
      }, 300);
    },
    [onSwipe],
  );

  const onPointerDown = (event: ReactPointerEvent) => {
    if (exiting) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    dragRef.current = { x: 0, y: 0 };
    maxMovement.current = 0;
    openedProfile.current = false;
    setDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    if (!dragging || exiting) return;
    const x = event.clientX - start.current.x;
    const y = event.clientY - start.current.y;
    dragRef.current = { x, y };
    maxMovement.current = Math.max(maxMovement.current, Math.abs(x), Math.abs(y));
    setDragX(x);
    setDragY(y);
  };

  const onPointerUp = () => {
    if (!dragging || exiting) return;
    setDragging(false);
    const { x, y } = dragRef.current;

    if (x > SWIPE_THRESHOLD) {
      flyOut("date");
      return;
    }
    if (x < -SWIPE_THRESHOLD) {
      flyOut("pass");
      return;
    }
    if (y < -SWIPE_THRESHOLD) {
      flyOut("maybe");
      return;
    }

    const isTap = maxMovement.current < TAP_THRESHOLD;
    if (isTap && Math.abs(x) < SWIPE_THRESHOLD && Math.abs(y) < SWIPE_THRESHOLD) {
      openedProfile.current = true;
      setProfileOpen(true);
      resetDrag();
      return;
    }

    resetDrag();
  };

  const rotate = dragging || exiting ? dragX * ROTATION_FACTOR : 0;
  const likeOpacity = Math.min(1, Math.max(0, dragX / SWIPE_THRESHOLD));
  const nopeOpacity = Math.min(1, Math.max(0, -dragX / SWIPE_THRESHOLD));
  const maybeOpacity = Math.min(1, Math.max(0, -dragY / SWIPE_THRESHOLD));

  const cardStyle = {
    transform: `translate(${dragX}px, ${dragY}px) rotate(${rotate}deg)`,
    transition: dragging ? "none" : "transform 0.3s ease-out",
    touchAction: "none" as const,
  };

  const renderFace = (profile: DistroProfile, behind = false) => (
    <article
      key={profile.id}
      className={`swipe-card ${behind ? "swipe-card-behind" : "swipe-card-front"}${!behind && exiting ? " swipe-card-exiting" : ""}`}
      style={behind ? undefined : cardStyle}
      onPointerDown={behind ? undefined : onPointerDown}
      onPointerMove={behind ? undefined : onPointerMove}
      onPointerUp={behind ? undefined : onPointerUp}
      onPointerCancel={behind ? undefined : onPointerUp}
      onClick={
        behind
          ? undefined
          : () => {
              if (openedProfile.current || exitingRef.current) return;
              if (maxMovement.current < TAP_THRESHOLD) setProfileOpen(true);
            }
      }
    >
      <div
        className="swipe-card-photo swipe-card-photo-img"
        style={{ backgroundImage: `url(${distroPhotoUrl(profile.id)}), ${photoForLineage(profile.lineage)}` }}
        aria-hidden
      />
      <div className="swipe-card-shade" aria-hidden />
      {!behind && (
        <>
          <span className="stamp stamp-nope" style={{ opacity: nopeOpacity }}>NOPE</span>
          <span className="stamp stamp-like" style={{ opacity: likeOpacity }}>LIKE</span>
          <span className="stamp stamp-maybe" style={{ opacity: maybeOpacity }}>MAYBE</span>
        </>
      )}
      <span className="counter-badge">{behind ? count + 1 : count} / {total}</span>
      <div className="swipe-card-meta">
        <h2>
          {profile.name}
          <span className="age"> {profile.age}</span>
        </h2>
        <p className="distance">{profile.hometown}</p>
        <div className={`race-row ${behind ? "race-row-behind" : ""}`}>
          <span className="race-label">Race</span>
          <span className="race-chip-static">{lineageFor(profile.lineage).label}</span>
        </div>
      </div>
    </article>
  );

  return (
    <div className="swipe-deck-screen">
      <div className={`swipe-deck${exiting ? " swipe-deck-promoting" : ""}`}>
        {nextDistro && renderFace(nextDistro, true)}
        {renderFace(distro, false)}
      </div>
      <div className="swipe-actions">
        <button type="button" className="swipe-btn nope" onClick={() => flyOut("pass")} aria-label="Nope">✕</button>
        <button type="button" className="swipe-btn maybe" onClick={() => flyOut("maybe")} aria-label="Maybe">?</button>
        <button type="button" className="swipe-btn like" onClick={() => flyOut("date")} aria-label="Like">♥</button>
      </div>
      <p className="swipe-hint">Tap card for profile · swipe left/right · up for maybe · ? button too</p>
      {profileOpen && (
        <ProfileSheet
          profile={distro}
          photoUrl={distroPhotoUrl(distro.id)}
          photoFallback={photoForLineage(distro.lineage)}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
};
