'use client';
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Sparkles, X } from 'lucide-react';
import { resolveRoomMedia, Room } from '@/data/units';

const KB_CLASSES = ['kb-a', 'kb-b', 'kb-c', 'kb-d'] as const;

function pickKbClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return KB_CLASSES[Math.abs(hash) % KB_CLASSES.length];
}

function swapExt(file: string): string | null {
  if (file.endsWith('.jpg')) return file.replace(/\.jpg$/, '.png');
  if (file.endsWith('.jpeg')) return file.replace(/\.jpeg$/, '.png');
  if (file.endsWith('.png')) return file.replace(/\.png$/, '.jpg');
  return null;
}

/**
 * Renders an animated room still (Ken Burns CSS motion) with graceful .jpg/.png fallback,
 * and seamlessly crossfades into a muted looping MP4 walkthrough clip whenever available.
 */
export function Clip({
  file,
  photo,
  alt = '',
  className = '',
  seed = 'room',
}: {
  file?: string;
  photo?: string;
  alt?: string;
  className?: string;
  seed?: string;
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [photoStage, setPhotoStage] = useState<'primary' | 'alt' | 'none'>(photo ? 'primary' : 'none');
  const [playing, setPlaying] = useState(false);

  // Reset fallback states whenever source changes
  useEffect(() => {
    setVideoFailed(false);
    setPlaying(false);
    setPhotoStage(photo ? 'primary' : 'none');
  }, [file, photo]);

  const activePhoto = useMemo(() => {
    if (!photo || photoStage === 'none') return null;
    if (photoStage === 'primary') return `/assets/${photo}`;
    const altFile = swapExt(photo);
    return altFile ? `/assets/${altFile}` : null;
  }, [photo, photoStage]);

  const showVideo = Boolean(file && !videoFailed);
  const kbClass = pickKbClass(seed);

  if (!activePhoto && !showVideo) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0e1624] to-[#060a12] p-8 text-center ${className}`}
      >
        <Sparkles className="h-6 w-6 text-[#D4AF37]/80" />
        <p className="serif text-xl text-[#F2ECE1]">Visualization coming soon</p>
        <p className="max-w-sm text-xs text-[#A8A29E]">
          {file
            ? `Optional walkthrough clip (${file}) can be placed in public/assets/ to play automatically.`
            : 'Add a .jpg/.png still or .mp4 walkthrough clip under public/assets/ for this room.'}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0F0F0E] ${className}`}>
      {/* Ken Burns animated still poster (always rendered immediately underneath) */}
      {activePhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={activePhoto}
          alt={alt}
          onError={() => {
            if (photoStage === 'primary' && photo && swapExt(photo)) {
              setPhotoStage('alt');
            } else {
              setPhotoStage('none');
            }
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            playing ? 'opacity-0' : 'opacity-100'
          } ${playing ? '' : kbClass}`}
        />
      )}

      {/* Muted looping walkthrough clip fading in smoothly once ready */}
      {showVideo && (
        <video
          src={`/assets/${file}`}
          poster={activePhoto ?? undefined}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            activePhoto && !playing ? 'opacity-0' : 'opacity-100'
          }`}
          autoPlay
          muted
          loop
          playsInline
          preload={activePhoto ? 'auto' : 'metadata'}
          onPlaying={() => setPlaying(true)}
          onError={() => setVideoFailed(true)}
        />
      )}

      {/* Subtle architectural vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
    </div>
  );
}

interface RoomCinemaModalProps {
  room: Room;
  rooms?: Room[];
  title: string;
  availableAssets?: readonly string[];
  onSelectRoom?: (r: Room) => void;
  onClose: () => void;
}

export default function RoomCinemaModal({
  room,
  rooms,
  title,
  availableAssets,
  onSelectRoom,
  onClose,
}: RoomCinemaModalProps) {
  const media = resolveRoomMedia(room, availableAssets);
  const roomIdx = rooms ? rooms.findIndex((r) => r.id === room.id) : -1;
  const canStep = Boolean(rooms && rooms.length > 1 && onSelectRoom && roomIdx >= 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (canStep && rooms && onSelectRoom) {
        if (e.key === 'ArrowRight') onSelectRoom(rooms[(roomIdx + 1) % rooms.length]);
        else if (e.key === 'ArrowLeft') onSelectRoom(rooms[(roomIdx - 1 + rooms.length) % rooms.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, canStep, rooms, onSelectRoom, roomIdx]);

  return (
    <div
      className="animate-fade-in-up fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${room.name} visual showcase`}
        className="glass relative w-full max-w-4xl overflow-hidden border border-[#D4AF37]/30"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="hairline flex items-center justify-between gap-4 border-b px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E5C76B]">
                {media.video ? <Film className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                {media.video ? 'Looping Walkthrough Clip' : 'Animated Architectural Render'}
              </span>
              <span className="truncate text-xs text-[#A8A29E]">{title}</span>
            </div>
            <h2 className="serif mt-1 truncate text-2xl text-[#F2ECE1] md:text-3xl">{room.name}</h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canStep && rooms && onSelectRoom && (
              <>
                <button
                  type="button"
                  aria-label="Previous room"
                  className="pill h-9 w-9 p-0"
                  onClick={() => onSelectRoom(rooms[(roomIdx - 1 + rooms.length) % rooms.length])}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next room"
                  className="pill h-9 w-9 p-0"
                  onClick={() => onSelectRoom(rooms[(roomIdx + 1) % rooms.length])}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <button type="button" aria-label="Close room cinema modal" className="pill h-9 px-3.5" onClick={onClose}>
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Media Viewport */}
        <Clip
          key={`${room.id}-${media.video ?? media.photo ?? 'none'}`}
          file={media.video}
          photo={media.photo}
          alt={`${room.name} interior render for ${title}`}
          seed={room.id}
          className="aspect-video w-full"
        />

        {/* Caption & Indicative Disclaimer */}
        <div className="hairline flex flex-col justify-between gap-2 border-t px-5 py-3 sm:flex-row sm:items-center">
          <p className="text-xs text-white/80">
            {room.caption ?? 'Cinematic architectural preview with smooth camera motion.'}
          </p>
          <p className="shrink-0 text-[10px] text-[#A8A29E]/80">
            AI-generated room renders &amp; videos are indicative visualizations.
          </p>
        </div>
      </div>
    </div>
  );
}
