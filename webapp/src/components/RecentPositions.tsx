import React, { useMemo } from 'react';
import { History } from 'lucide-react';
import { LocationPoint } from '../types';
import { useI18n } from '../i18n';

interface RecentPositionsProps {
  locations: LocationPoint[];
  /** Plan HearMe Plus : le badge « Plus » s'affiche quand le suivi en direct est actif. */
  plan?: 'plus' | 'gift' | 'free' | null;
  onShow: (lat: number, lon: number) => void;
}

/** Un arrêt : positions successives à moins de STOP_M les unes des autres. */
interface Stop {
  lat: number;
  lon: number;
  /** Plus récente et plus ancienne position de l'arrêt (ms). */
  last: number;
  first: number;
}

const STOP_M = 60;
const MAX_STOPS = 4;

function distanceM(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = 6371000;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

/** Regroupe les positions (de la plus récente à la plus ancienne) en arrêts. */
function toStops(locations: LocationPoint[]): Stop[] {
  const stops: Stop[] = [];
  for (const l of locations) {
    const time = Date.parse(l.recorded_at);
    if (!Number.isFinite(l.latitude) || !Number.isFinite(l.longitude) || Number.isNaN(time)) continue;
    const cur = stops[stops.length - 1];
    if (cur && distanceM(cur.lat, cur.lon, l.latitude, l.longitude) < STOP_M) {
      cur.first = Math.min(cur.first, time);
      continue;
    }
    if (stops.length === MAX_STOPS) break;
    stops.push({ lat: l.latitude, lon: l.longitude, last: time, first: time });
  }
  return stops;
}

/** « Positions récentes » : les derniers endroits où le téléphone s'est arrêté. */
export const RecentPositions: React.FC<RecentPositionsProps> = ({ locations, plan = null, onShow }) => {
  const { t, locale } = useI18n();
  const stops = useMemo(() => toStops(locations), [locations]);
  const live = stops.length > 0 && Date.now() - stops[0].last < 10 * 60_000;

  const formatDistance = (m: number) =>
    m < 1000
      ? `${Math.round(m / 10) * 10} m`
      : `${(m / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} km`;

  return (
    <section id="recent-positions" className="hm-card-interactive rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-2">
        <div className="p-2 rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-300">
          <History className="w-4 h-4" />
        </div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{t('rp.title')}</h2>
        {(plan === 'plus' || plan === 'gift') && (
          <span className="ms-1 px-2 py-0.5 rounded-full bg-violet-500 text-white text-[10px] font-extrabold uppercase tracking-wide">
            {t('plus.badge')}
          </span>
        )}
      </div>

      {stops.length === 0 ? (
        <p className="text-[12px] leading-snug text-slate-400">{t('rp.empty')}</p>
      ) : (
        <ol className="relative">
          {stops.map((s, i) => {
            const minutes = Math.round((s.last - s.first) / 60_000);
            const title = i === 0
              ? t(live ? 'rp.current' : 'rp.last')
              : t('rp.away', { d: formatDistance(distanceM(stops[0].lat, stops[0].lon, s.lat, s.lon)) });
            const sub = minutes >= 2 ? t('rp.stay', { n: minutes }) : t('rp.passing');
            return (
              <li key={`${s.last}-${i}`} className="relative">
                {/* Fil vertical entre les points */}
                {i < stops.length - 1 && (
                  <span className="absolute start-[7px] top-6 bottom-[-6px] w-0.5 bg-violet-500/25" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => onShow(s.lat, s.lon)}
                  title={t('rp.show')}
                  className="w-full flex items-start gap-3 py-2 rounded-xl text-start hover:bg-white/[0.04] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400"
                >
                  <span
                    className={`mt-1 w-4 h-4 rounded-full shrink-0 border-2 ${
                      i === 0 ? 'bg-violet-500 border-violet-300 shadow-[0_0_10px_rgba(124,92,255,0.7)]' : 'bg-violet-500/30 border-violet-400/50'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="flex-1 min-w-0">
                    <span dir="auto" className="block text-[13px] font-semibold text-slate-100 truncate">{title}</span>
                    <span dir="auto" className="block text-[11.5px] text-slate-400">{sub}</span>
                  </span>
                  <span dir="ltr" className="text-[12px] font-mono text-slate-300 shrink-0 mt-0.5">
                    {new Date(s.last).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
