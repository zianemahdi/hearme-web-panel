import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Gem, Check, Info, Loader2, Trash2 } from 'lucide-react';
import { callRpc } from '../utils/supabaseClient';

// « Offrir Plus » : réservé au propriétaire de HearMe (table plus_admins, voir
// supabase/47_plus_admin.sql). Outil d'une seule personne : textes en français.

interface GiftPlusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GiftItem { email: string; until_ms: number; forever: boolean; updated_ms: number }

const DURATIONS: { months: number; label: string }[] = [
  { months: 1, label: '1 mois' },
  { months: 3, label: '3 mois' },
  { months: 6, label: '6 mois' },
  { months: 12, label: '1 an' },
  { months: 0, label: 'À vie' },
];

const fmtDate = (ms: number) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

export const GiftPlusModal: React.FC<GiftPlusModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [months, setMonths] = useState(12);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [items, setItems] = useState<GiftItem[] | null>(null);
  const [enforced, setEnforced] = useState(true);
  const [confirming, setConfirming] = useState<string | null>(null);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const load = useCallback(async () => {
    const { data, error } = await callRpc<{ enforced: boolean; items: GiftItem[] }>('admin_plus_list');
    if (error || !data) { setItems([]); return; }
    setEnforced(!!data.enforced);
    setItems(data.items ?? []);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setMsg(null);
    setConfirming(null);
    load();
  }, [isOpen, load]);

  if (!isOpen) return null;

  const grant = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = email.trim();
    if (!target || busy) return;
    setBusy(true);
    setMsg(null);
    const { data, error } = await callRpc<{ ok: boolean; error?: string; until_ms?: number; forever?: boolean }>(
      'admin_plus_grant', { p_email: target, p_months: months }
    );
    setBusy(false);
    if (error || !data) {
      setMsg({ ok: false, text: "Ça n'a pas marché. Vérifie ta connexion et réessaie." });
      return;
    }
    if (!data.ok) {
      const text =
        data.error === 'not_found'
          ? "Aucun compte HearMe avec cet e-mail. La personne doit d'abord créer son compte dans l'app."
          : data.error === 'founder_longer'
            ? `Cette personne a déjà Plus plus longtemps (fondateur, jusqu'au ${fmtDate(data.until_ms ?? 0)}).`
            : "Ça n'a pas marché. Réessaie.";
      setMsg({ ok: false, text });
      return;
    }
    setMsg({
      ok: true,
      text: data.forever
        ? `Plus offert à vie à ${target}.`
        : `Plus offert à ${target} jusqu'au ${fmtDate(data.until_ms ?? 0)}.`,
    });
    setEmail('');
    load();
  };

  const revoke = async (target: string) => {
    if (confirming !== target) { setConfirming(target); return; }
    setConfirming(null);
    const { data, error } = await callRpc<{ ok: boolean }>('admin_plus_revoke', { p_email: target });
    setMsg(error || !data?.ok
      ? { ok: false, text: "Impossible de retirer ce cadeau. Réessaie." }
      : { ok: true, text: `Cadeau retiré pour ${target}.` });
    load();
  };

  const now = Date.now();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05050a]/90 backdrop-blur-xl overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-plus-title"
        className="relative w-full max-w-lg my-8 rounded-3xl hm-card-pro p-6 sm:p-8 shadow-2xl space-y-5 text-slate-300"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 shrink-0">
              <Gem className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="gift-plus-title" className="text-lg font-bold text-white">
                Offrir <span className="hm-gradient-text">HearMe Plus</span>
              </h2>
              <p className="text-xs text-slate-400">À ta famille ou à tes amis, gratuitement.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!enforced && (
          <div className="flex gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-[13px] leading-relaxed text-sky-100">
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
            <span>
              Plus n'est pas encore lancé : tout le monde a déjà tout. Tes cadeaux sont
              enregistrés et compteront dès le lancement.
            </span>
          </div>
        )}

        <form onSubmit={grant} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="gift-email" className="text-xs font-semibold text-slate-300">
              E-mail de son compte HearMe
            </label>
            <input
              id="gift-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemple@gmail.com"
              className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-4 py-3 text-base sm:text-sm text-white placeholder:text-slate-500 outline-none focus-visible:border-purple-400 focus-visible:ring-2 focus-visible:ring-purple-500/30"
            />
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-semibold text-slate-300 mb-1.5">Durée</legend>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map((d) => {
                const on = months === d.months;
                return (
                  <button
                    key={d.months}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMonths(d.months)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-semibold transition ${
                      on
                        ? 'bg-purple-500/20 border-purple-400/60 text-white'
                        : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={busy || !email.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/30 transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Gem className="w-4 h-4" aria-hidden="true" />}
            Offrir Plus
          </button>
        </form>

        <div aria-live="polite">
          {msg && (
            <p className={`rounded-xl px-4 py-2.5 text-[13px] leading-relaxed border ${
              msg.ok
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/25 text-rose-200'
            }`}>
              {msg.ok && <Check className="inline w-4 h-4 -mt-0.5 mr-1.5" aria-hidden="true" />}
              {msg.text}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Déjà offert</h3>
          {items === null ? (
            <p className="text-sm text-slate-500">Chargement…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-500">Personne pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-black/20">
              {items.map((it) => {
                const over = !it.forever && it.until_ms <= now;
                return (
                  <li key={it.email} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{it.email}</div>
                      <div className={`text-xs ${over ? 'text-slate-500' : 'text-purple-300'}`}>
                        {it.forever ? 'À vie' : over ? `Terminé le ${fmtDate(it.until_ms)}` : `Jusqu'au ${fmtDate(it.until_ms)}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => revoke(it.email)}
                      onBlur={() => setConfirming((c) => (c === it.email ? null : c))}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        confirming === it.email
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-100'
                          : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-rose-200 hover:border-rose-500/30'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {confirming === it.email ? 'Confirmer ?' : 'Retirer'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
