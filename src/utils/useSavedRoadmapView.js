/**
 * useSavedRoadmapView - the Roadmap opens as each person last left it
 * (v0.13.0, task 5; F3; November feedback 20), like the Dashboard (T020).
 *
 * On opening a Roadmap screen with nothing in the URL, its part of the saved
 * view is put back. Opening the timeline (from the side menu or the app's
 * start) goes to the calendar when that was the last screen used; the
 * Timeline / Monthly calendar switch passes { fromSwitch: true } so it never
 * bounces back. Afterwards every change is saved, shortly after it settles.
 * A failed load or save is not shown: the screen just opens as default.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchRoadmapView, saveRoadmapView } from '../api/preferencesApi';
import { mergeView, savedScreen, screenPart } from './roadmapView';

const SAVE_DELAY_MS = 800;

export function useSavedRoadmapView(idToken, screen, searchParams, setSearchParams) {
  const navigate = useNavigate();
  const location = useLocation();
  const [openedEmpty] = useState(() => window.location.search.length <= 1);
  const fromSwitch = Boolean(location.state?.fromSwitch);
  const [loaded, setLoaded] = useState(false);
  const lastSaved = useRef(null);

  useEffect(() => {
    if (!idToken || loaded) return undefined;
    let cancelled = false;
    fetchRoadmapView(idToken)
      .then((saved) => {
        if (cancelled) return;
        lastSaved.current = saved;
        if (!openedEmpty || !saved) return;
        if (screen === 'timeline' && !fromSwitch && savedScreen(saved) === 'calendar') {
          const month = screenPart(saved, 'calendar').toString();
          navigate(`/roadmap/calendar${month ? `?${month}` : ''}`, { replace: true });
          return;
        }
        const own = screenPart(saved, screen);
        if (own.toString()) setSearchParams(own, { replace: true });
      })
      .catch(() => {
        // No saved view (or it couldn't be read): open the default.
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [idToken, loaded, openedEmpty, fromSwitch, screen, navigate, setSearchParams]);

  useEffect(() => {
    if (!idToken || !loaded) return undefined;
    const next = mergeView(lastSaved.current, screen, searchParams);
    if (next === lastSaved.current) return undefined;
    const timer = setTimeout(() => {
      saveRoadmapView(idToken, next)
        .then(() => {
          lastSaved.current = next;
        })
        .catch(() => {});
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [idToken, loaded, screen, searchParams]);
}
