'use client';
import React, { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { FLOORS, inr, Unit, UNITS } from '@/data/units';

interface BookingModalProps {
  unit?: Unit | null;
  initialFloor?: number | null;
  initialUnit?: string | null;
  onClose: () => void;
}

export default function BookingModal({ unit: propUnit, initialFloor, initialUnit, onClose }: BookingModalProps) {
  const defaultFloor = propUnit?.floor ?? initialFloor ?? 1;
  const defaultUnitId = propUnit?.id ?? initialUnit ?? `${defaultFloor}02`;

  const [floor, setFloor] = useState<number>(defaultFloor);
  const [unitId, setUnitId] = useState<string>(defaultUnitId);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const selectedUnit = UNITS.find((u) => u.id === unitId) ?? propUnit ?? UNITS[0];
  const today = new Date().toLocaleDateString('en-CA');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleFloorChange = (nextFloor: number) => {
    setFloor(nextFloor);
    const slotSuffix = unitId.length >= 2 ? unitId.slice(1) : '02';
    const candidate = `${nextFloor}${slotSuffix}`;
    const exists = UNITS.find((u) => u.id === candidate);
    setUnitId(exists ? exists.id : `${nextFloor}02`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="animate-fade-in-up fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Book a private site visit"
        className="glass relative w-full max-w-md border border-[#D4AF37]/30 p-6 text-[#F2ECE1]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A8A29E] transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#E5C76B]"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#E5C76B]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              Private Viewing Request
            </p>
            <h3 className="serif mt-1 text-3xl">We Look Forward to Welcoming You</h3>
            <p className="mt-2.5 text-sm text-white/70">
              Concierge inquiry captured for{' '}
              <span className="font-semibold text-white">Residence {selectedUnit.id}</span> ({selectedUnit.type} ·{' '}
              {selectedUnit.sqft.toLocaleString()} sq. ft. · {inr(selectedUnit.price)}).
            </p>
            <p className="mt-2 text-[11px] text-[#A8A29E]/80">
              Demo preview — form submissions are not transmitted to a backend yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="pill pill-on mt-6 w-full py-2.5"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              Aurelia Residences · Private Concierge
            </p>
            <h3 className="serif mt-1 text-3xl">Book a Site Visit</h3>
            <p className="mt-1 text-xs text-white/65">
              Residence {selectedUnit.id} · {selectedUnit.type} · {selectedUnit.sqft.toLocaleString()} sq. ft. ·{' '}
              {inr(selectedUnit.price)}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A29E]">
                  Floor
                  <select
                    className="field"
                    value={floor}
                    onChange={(e) => handleFloorChange(Number(e.target.value))}
                  >
                    {FLOORS.map((f) => (
                      <option key={f} value={f}>
                        Floor {f}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A29E]">
                  Residence
                  <select
                    className="field"
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                  >
                    {UNITS.filter((u) => u.floor === floor).map((u) => (
                      <option key={u.id} value={u.id} disabled={u.status === 'Sold'}>
                        {u.id} · {u.type} ({u.status})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A29E]">
                Full Name
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="field"
                />
              </label>

              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A29E]">
                Phone / WhatsApp
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  pattern="[0-9+ \-]{8,18}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+971 50 XXX XXXX / +91 98XXX XXXXX"
                  className="field"
                />
              </label>

              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#A8A29E]">
                Preferred Visit Date
                <input
                  type="date"
                  required
                  min={today}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="field"
                />
              </label>

              <button
                type="submit"
                disabled={selectedUnit.status === 'Sold'}
                className="pill pill-on mt-1 w-full py-2.5 text-sm"
              >
                {selectedUnit.status === 'Sold' ? 'Residence Sold' : 'Request Private Viewing'}
              </button>

              <p className="text-center text-[10px] text-[#A8A29E]/75">
                Indicative pricing &amp; availability for architectural showcase purposes.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
