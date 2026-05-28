import { useEffect, useRef, useState } from 'react';

import { uid, todayKey, blocksForDate, daysBetweenDateKeys } from './lib/helpers';
import { safeGet, safeSet, getSavedAt, getLastOpened, setLastOpened, KEYS, DEFAULT_TIME_BLOCKS } from './lib/storage';
import { computeCredits } from './lib/credits';
import * as syncEngine from './lib/syncEngine';
import * as cloudSync from './lib/cloudSync';
import { getSyncMode } from './lib/syncMode';
import MobileNav from './components/MobileNav';
import * as fs from './lib/fileStorage';

import Header from './components/Header';
import Sidebar from './components/Sidebar';
import MusicPlayer from './components/MusicPlayer';

import TodayView from './views/TodayView';
import FocusView from './views/FocusView';
import HabitsView from './views/HabitsView';
import ProjectsView from './views/ProjectsView';
import NotesView from './views/NotesView';
import MoneyView from './views/MoneyView';
import BooksView from './views/BooksView';
import TrainView from './views/TrainView';
import EducationView from './views/EducationView';
import SettingsView from './views/SettingsView';
import TrashView from './views/TrashView';

export default function App() {
  // === Navigation ===
  const [tab, setTab] = useState('today');
  // P2: Projects + Education are unified under one "Plan" surface. This sub-toggle
  // chooses which half is shown. Non-destructive — both stores stay separate.
  const [planSub, setPlanSub] = useState('goals');

  // === Persisted state ===
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [notes, setNotes] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [books, setBooks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [top3, setTop3] = useState([]); // [{ kind: 'task'|'book'|'subgoal', id }]
  const [timeBlocks, setTimeBlocks] = useState(DEFAULT_TIME_BLOCKS);
  const [bookProgress, setBookProgress] = useState({}); // { [dateKey]: { [bookId]: pagesRead } }
  const [goalProgress, setGoalProgress] = useState({}); // { [dateKey]: { [subgoalId]: true } }
  const [moneySettings, setMoneySettings] = useState({ currency: '$', salary: null, salaryDay: null, coolOffDays: 7 });
  const [focus, setFocus] = useState({ status: 'idle', startedAt: null, endTime: null, totalSeconds: 25 * 60, taskId: null, sessionsToday: 0, sessionDate: todayKey() });
  const [playlists, setPlaylists] = useState([]);
  // Per-day overrides for time blocks: { [yyyy-mm-dd]: { blocks: [...] } }.
  // Falls back to the `timeBlocks` template when a date has no entry.
  const [dayPlans, setDayPlans] = useState({});
  // Calisthenics trainer ("Train" tab) state.
  const [trainerProfile, setTrainerProfile] = useState(null);
  const [trainerState, setTrainerState] = useState({});
  const [workouts, setWorkouts] = useState([]);
  const [trash, setTrash] = useState([]);

  // === UI-only state ===
  const [openProjectId, setOpenProjectId] = useState(null);
  const [openGoalId, setOpenGoalId] = useState(null);
  const [openNoteId, setOpenNoteId] = useState(null);
  // Helper: jump to a specific note from anywhere (used by tasks linked to notes).
  const openNoteFromTask = (noteId) => {
    setOpenNoteId(noteId);
    setTab('notes');
  };
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(new Date());
  const loadedRef = useRef(false);
  // Return ritual: whole-day gap since THIS device last opened, computed once on load.
  // gap >= 2 surfaces a warm welcome-back banner on the Do page. Device-local (see storage).
  const [returnGap, setReturnGap] = useState(0);
  const [showReturn, setShowReturn] = useState(false);
  // Transient "Cleared N — undo" toast after clear-the-slate. { count, trashIds }.
  const [slateToast, setSlateToast] = useState(null);

  // Tick clock every second
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  // Auto-dismiss the clear-the-slate undo toast after 6s.
  useEffect(() => {
    if (!slateToast) return;
    const t = setTimeout(() => setSlateToast(null), 6000);
    return () => clearTimeout(t);
  }, [slateToast]);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    const failsafe = setTimeout(() => {
      if (!cancelled && !loadedRef.current) {
        loadedRef.current = true;
        setLoaded(true);
      }
    }, 2000);
    (async () => {
      try {
        // Return ritual: read THIS device's last-open day before recording today.
        // A gap of 2+ local days surfaces the welcome-back banner. Read-then-write
        // so the first open of a new day still reflects the prior open.
        const _lastOpened = getLastOpened();
        const _today = todayKey();
        const _gap = _lastOpened ? daysBetweenDateKeys(_lastOpened, _today) : 0;
        setLastOpened(_today);
        if (!cancelled && _gap >= 2) {
          setReturnGap(_gap);
          setShowReturn(true);
        }

        // Try to silently restore a previously-connected folder before reading.
        // If granted, safeGet() will prefer disk; if not (or unsupported), it falls back to localStorage.
        await fs.tryRestore().catch(() => {});

        const [t, h, n, f, tx, rc, wl, cat, ms, pr, bk, gl, t3, tb, bp, gp, pl, dp, tProf, tSt, wo, tr] = await Promise.all([
          safeGet(KEYS.tasks), safeGet(KEYS.habits), safeGet(KEYS.notes), safeGet(KEYS.focus),
          safeGet(KEYS.transactions), safeGet(KEYS.recurring), safeGet(KEYS.wishlist),
          safeGet(KEYS.categories), safeGet(KEYS.moneySettings), safeGet(KEYS.projects),
          safeGet(KEYS.books), safeGet(KEYS.goals), safeGet(KEYS.top3), safeGet(KEYS.timeBlocks),
          safeGet(KEYS.bookProgress), safeGet(KEYS.goalProgress), safeGet(KEYS.playlists),
          safeGet(KEYS.dayPlans),
          safeGet(KEYS.trainerProfile), safeGet(KEYS.trainerState), safeGet(KEYS.workouts),
          safeGet(KEYS.trash),
        ]);
        if (cancelled) return;
        if (t) {
          // Migration: the legacy `inbox` status is gone. Old inbox items become
          // today items with no block assignment, so they land in the Unsorted
          // section on the Today page (the new unified capture surface).
          const migrated = t.map((task) =>
            task.status === 'inbox' ? { ...task, status: 'today', blockId: null } : task
          );
          setTasks(migrated);
        }
        if (h) setHabits(h);
        if (n) setNotes(n);
        if (tx) setTransactions(tx);
        if (rc) setRecurring(rc);
        if (wl) setWishlist(wl);
        if (cat) setCategories(cat);
        if (pr) setProjects(pr);
        if (bk) setBooks(bk);
        if (gl) setGoals(gl);
        if (t3) setTop3(t3);
        if (tb && Array.isArray(tb) && tb.length > 0) setTimeBlocks(tb);
        if (bp) setBookProgress(bp);
        if (gp) setGoalProgress(gp);
        if (pl) setPlaylists(pl);
        if (dp && typeof dp === 'object') setDayPlans(dp);
        if (tProf) setTrainerProfile(tProf);
        if (tSt && typeof tSt === 'object') setTrainerState(tSt);
        if (wo && Array.isArray(wo)) setWorkouts(wo);
        if (tr) {
          // Auto-purge any trash entries older than 7 days on load.
          const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
          const cutoff = Date.now() - SEVEN_DAYS;
          setTrash(tr.filter((e) => (e.deletedAt || 0) >= cutoff));
        }
        if (ms) {
          const migrated = { ...ms };
          if (ms.monthlyBudget && !ms.salary) {
            migrated.salary = ms.monthlyBudget;
            delete migrated.monthlyBudget;
          }
          setMoneySettings((m) => ({ ...m, ...migrated }));
        }
        if (f) {
          const fixed = f.sessionDate === todayKey() ? f : { ...f, sessionsToday: 0, sessionDate: todayKey() };
          if (fixed.status !== 'idle' && fixed.endTime && fixed.endTime < Date.now()) {
            fixed.status = 'idle';
            fixed.startedAt = null;
            fixed.endTime = null;
            fixed.taskId = null;
          }
          setFocus(fixed);
        }
      } catch (e) {
        console.error('Load failed:', e);
      } finally {
        if (!cancelled) {
          clearTimeout(failsafe);
          loadedRef.current = true;
          setLoaded(true);
          // Kick off cloud sync init after the localStorage load completes.
          // If sync is enabled, it'll pull the latest from the repo and call
          // back into our setters via the keyToSetter map below.
          initCloudSync();
        }
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(failsafe);
    };
  }, []);

  // Maps a storage key → React setter. The sync engine calls onKeyLoaded
  // for each key it pulls; we route to the right slice of state.
  const applyRemoteValue = (key, value) => {
    if (value == null) return;
    switch (key) {
      case KEYS.tasks:          setTasks(value); break;
      case KEYS.habits:         setHabits(value); break;
      case KEYS.notes:          setNotes(value); break;
      case KEYS.focus:          setFocus(value); break;
      case KEYS.transactions:   setTransactions(value); break;
      case KEYS.recurring:      setRecurring(value); break;
      case KEYS.wishlist:       setWishlist(value); break;
      case KEYS.categories:     setCategories(value); break;
      case KEYS.moneySettings:  setMoneySettings(value); break;
      case KEYS.projects:       setProjects(value); break;
      case KEYS.books:          setBooks(value); break;
      case KEYS.goals:          setGoals(value); break;
      case KEYS.top3:           setTop3(value); break;
      case KEYS.timeBlocks:     setTimeBlocks(value); break;
      case KEYS.bookProgress:   setBookProgress(value); break;
      case KEYS.goalProgress:   setGoalProgress(value); break;
      case KEYS.playlists:      setPlaylists(value); break;
      case KEYS.dayPlans:       setDayPlans(value); break;
      case KEYS.trainerProfile: setTrainerProfile(value); break;
      case KEYS.trainerState:   setTrainerState(value); break;
      case KEYS.workouts:       setWorkouts(value); break;
      case KEYS.trash:          setTrash(value); break;
      default: break; // unknown / dropped keys
    }
  };

  const initCloudSync = () => {
    // GitHub-backed sync (lib/syncEngine.js) — opt-in via Settings, mutually
    // exclusive with the ADHD OS cloud backend (lib/cloudSync.js).
    if (syncEngine.isEnabled()) {
      syncEngine.init({ onKeyLoaded: applyRemoteValue }).catch((e) => {
        console.warn('[App] github sync init failed:', e.message);
      });
    }
    // ADHD OS cloud backend sync (lib/cloudSync.js) — engages when the user
    // picked 'cloud' as their storage mode and signed in.
    if (getSyncMode() === 'cloud' && cloudSync.isEnabled()) {
      cloudSync.init({ onKeyLoaded: applyRemoteValue }).catch((e) => {
        console.warn('[App] cloud account sync init failed:', e.message);
      });
    }
  };

  // Persist on change
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.tasks, tasks); }, [tasks]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.habits, habits); }, [habits]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.notes, notes); }, [notes]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.focus, focus); }, [focus]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.transactions, transactions); }, [transactions]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.recurring, recurring); }, [recurring]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.wishlist, wishlist); }, [wishlist]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.categories, categories); }, [categories]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.projects, projects); }, [projects]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.moneySettings, moneySettings); }, [moneySettings]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.books, books); }, [books]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.goals, goals); }, [goals]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.top3, top3); }, [top3]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.timeBlocks, timeBlocks); }, [timeBlocks]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.bookProgress, bookProgress); }, [bookProgress]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.goalProgress, goalProgress); }, [goalProgress]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.playlists, playlists); }, [playlists]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.dayPlans, dayPlans); }, [dayPlans]);
  useEffect(() => { if (loadedRef.current && trainerProfile) safeSet(KEYS.trainerProfile, trainerProfile); }, [trainerProfile]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.trainerState, trainerState); }, [trainerState]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.workouts, workouts); }, [workouts]);
  useEffect(() => { if (loadedRef.current) safeSet(KEYS.trash, trash); }, [trash]);

  // Periodic trash cleanup — entries older than 7 days are purged. Runs on
  // mount and then once an hour, so a tab left open across days still cleans up.
  useEffect(() => {
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    const sweep = () => {
      const cutoff = Date.now() - SEVEN_DAYS;
      setTrash((prev) => {
        const kept = prev.filter((e) => (e.deletedAt || 0) >= cutoff);
        return kept.length === prev.length ? prev : kept;
      });
    };
    sweep();
    const i = setInterval(sweep, 60 * 60 * 1000); // hourly
    return () => clearInterval(i);
  }, []);

  // Prune dead refs from Top 3 whenever the underlying entities change.
  // A task/book/subgoal pinned to Top 3 that no longer exists would otherwise
  // linger forever in the persisted JSON. Only prunes refs to DELETED entities —
  // done items stay pinned (intentional: a checked-off Top 3 item still shows).
  useEffect(() => {
    if (!loadedRef.current) return;
    setTop3((prev) => {
      const filtered = prev.filter((r) => {
        if (r.kind === 'task') return tasks.some((t) => t.id === r.id);
        if (r.kind === 'book') return books.some((b) => b.id === r.id);
        if (r.kind === 'subgoal') {
          for (const g of goals) {
            if ((g.subgoals || []).some((s) => s.id === r.id)) return true;
          }
          return false;
        }
        return false;
      });
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [tasks, books, goals]);

  // Focus timer tick
  useEffect(() => {
    if (focus.status === 'idle' || !focus.endTime) return;
    const check = setInterval(() => {
      if (Date.now() >= focus.endTime) {
        clearInterval(check);
        if (focus.status === 'running') {
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = 880;
            g.gain.setValueAtTime(0.1, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
            o.start(); o.stop(ctx.currentTime + 0.8);
          } catch {}
          // Pomodoro completed — log the work session before transitioning to break.
          recordFocusSession(focus.taskId, focus.startedAt);
          setFocus((f) => ({ ...f, status: 'break', startedAt: null, endTime: Date.now() + 5 * 60 * 1000, sessionsToday: f.sessionsToday + 1 }));
        } else {
          setFocus((f) => ({ ...f, status: 'idle', startedAt: null, endTime: null, taskId: null }));
        }
      }
    }, 500);
    return () => clearInterval(check);
  }, [focus.status, focus.endTime]);

  // === Task ops ===
  const addTask = (text, statusOrOpts = 'today', extra = {}) => {
    if (!text.trim()) return null;
    const opts = typeof statusOrOpts === 'string' ? { status: statusOrOpts, ...extra } : statusOrOpts;
    const {
      status = 'today', projectId = null, scheduledTime = null, fromHabitId = null,
      priority = null, dueDate = null, blockId = null, noteId = null,
      estimatedMinutes = null,
    } = opts;
    const id = uid();
    setTasks((prev) => [{
      id, text: text.trim(), status, projectId, scheduledTime, fromHabitId, priority, dueDate, blockId, noteId,
      estimatedMinutes, focusSessions: [],
      createdAt: Date.now(),
    }, ...prev]);
    return id;
  };
  const updateTask = (id, patch) => {
    // Snapshot the habit linkage from current state BEFORE mutating, so the
    // side effect doesn't rely on a stale `tasks` reference if multiple updates race.
    const habitId = patch.status === 'done'
      ? (tasks.find((t) => t.id === id)?.fromHabitId ?? null)
      : null;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    if (habitId) {
      const tk = todayKey();
      setHabits((prev) => prev.map((h) => {
        if (h.id !== habitId) return h;
        if (h.completions[tk]) return h;
        return { ...h, completions: { ...h.completions, [tk]: true } };
      }));
    }
  };
  const deleteTask = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (task) moveToTrash('task', task);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // === Habit ops ===
  // addHabit accepts the legacy (name, purpose) call signature and a richer
  // opts form: addHabit(name, { purpose, blockId, daysOfWeek, subSteps }).
  const addHabit = (name, purposeOrOpts = '') => {
    if (!name.trim()) return;
    const opts = typeof purposeOrOpts === 'string'
      ? { purpose: purposeOrOpts }
      : (purposeOrOpts || {});
    setHabits((prev) => [...prev, {
      id: uid(),
      name: name.trim(),
      purpose: (opts.purpose || '').trim(),
      completions: {},
      blockId: opts.blockId || null,
      daysOfWeek: opts.daysOfWeek || null,
      subSteps: opts.subSteps || null,
    }]);
  };
  const updateHabit = (id, patch) => setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));

  // Toggle the whole habit done/undone for a given day. Preserves sub-step
  // state when flipping done off (ticking off "all done" leaves the steps as
  // they were so the user can keep editing the routine).
  const toggleHabit = (id, dKey) => {
    setHabits((prev) => prev.map((h) => {
      if (h.id !== id) return h;
      const c = { ...(h.completions || {}) };
      const raw = c[dKey];
      const wasDone = raw === true || !!raw?.done;
      if (wasDone) {
        // Un-done. If there were sub-steps, keep their state but clear done.
        if (raw && raw.subSteps && Object.keys(raw.subSteps).length > 0) {
          c[dKey] = { subSteps: raw.subSteps };
        } else {
          delete c[dKey];
        }
      } else {
        // Mark done. If the habit has sub-steps, mark them all done too so
        // the UI doesn't show "0/4" next to a checked box.
        const subSteps = {};
        (h.subSteps || []).forEach((s) => { subSteps[s.id] = true; });
        c[dKey] = { done: true, subSteps };
      }
      return { ...h, completions: c };
    }));
  };

  // Toggle a single sub-step of a habit's routine for the given day. Auto-flips
  // the main habit's `done` flag when every sub-step is checked (so the +5
  // credit fires at the right moment) and back off if any sub-step is unchecked.
  const toggleHabitSubStep = (habitId, stepId, dKey) => {
    setHabits((prev) => prev.map((h) => {
      if (h.id !== habitId) return h;
      const c = { ...(h.completions || {}) };
      const raw = c[dKey];
      const current = (raw === true)
        ? { done: true, subSteps: Object.fromEntries((h.subSteps || []).map((s) => [s.id, true])) }
        : (raw || { done: false, subSteps: {} });
      const subSteps = { ...(current.subSteps || {}) };
      if (subSteps[stepId]) delete subSteps[stepId]; else subSteps[stepId] = true;
      const stepIds = (h.subSteps || []).map((s) => s.id);
      const allDone = stepIds.length > 0 && stepIds.every((sid) => subSteps[sid]);
      if (allDone) {
        c[dKey] = { done: true, subSteps };
      } else if (Object.keys(subSteps).length === 0) {
        delete c[dKey];
      } else {
        c[dKey] = { subSteps };
      }
      return { ...h, completions: c };
    }));
  };
  const deleteHabit = (id) => {
    const habit = habits.find((h) => h.id === id);
    if (habit) moveToTrash('habit', habit);
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };
  const addHabitAsTask = (habit) => {
    const existing = tasks.find((t) => t.fromHabitId === habit.id && t.status === 'today');
    if (existing) return;
    addTask(habit.name, { status: 'today', fromHabitId: habit.id });
  };

  // === Note ops ===
  const addNote = () => {
    const n = { id: uid(), title: '', body: '', labels: [], updatedAt: Date.now() };
    setNotes((prev) => [n, ...prev]);
    return n.id;
  };
  // Accepts either a plain patch object OR an updater function (note) => patch.
  // The functional form is race-safe for incremental updates like adding/removing labels,
  // where the new value depends on the latest stored value.
  const updateNote = (id, patchOrUpdater) =>
    setNotes((prev) => prev.map((n) => {
      if (n.id !== id) return n;
      const patch = typeof patchOrUpdater === 'function' ? patchOrUpdater(n) : patchOrUpdater;
      return { ...n, ...patch, updatedAt: Date.now() };
    }));
  const deleteNote = (id) => {
    const note = notes.find((n) => n.id === id);
    if (note) moveToTrash('note', note);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // === Project ops ===
  const addProject = (name, description = '', emoji = '') => {
    if (!name.trim()) return null;
    const id = uid();
    setProjects((prev) => [...prev, { id, name: name.trim(), description: description.trim(), emoji: emoji || '📁', createdAt: Date.now() }]);
    return id;
  };
  const updateProject = (id, patch) => setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const deleteProject = (id) => {
    const project = projects.find((p) => p.id === id);
    if (project) moveToTrash('project', project);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    // Side effect (preserved): unlink tasks from the deleted project. They stay
    // in tasks; restoring the project doesn't auto-re-link them.
    setTasks((prev) => prev.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)));
  };

  // === Money ops ===
  const addTransaction = (amount, note, type = 'expense', categoryId = null, source = null) => {
    const num = parseFloat(amount);
    if (!num || num <= 0) return;
    setTransactions((prev) => [{ id: uid(), amount: num, note: (note || '').trim(), type, categoryId, source, date: new Date().toISOString() }, ...prev]);
  };
  const updateTransaction = (id, patch) => setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const deleteTransaction = (id) => {
    const tx = transactions.find((t) => t.id === id);
    if (tx) moveToTrash('transaction', tx);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const addRecurring = (name, amount, dayOfMonth, kind = 'bill') => {
    const num = parseFloat(amount);
    if (!name.trim() || !num) return;
    let day = null;
    if (dayOfMonth) {
      const d = parseInt(dayOfMonth, 10);
      if (d >= 1 && d <= 31) day = d;
    }
    setRecurring((prev) => [...prev, { id: uid(), name: name.trim(), amount: num, dayOfMonth: day, kind }]);
  };
  const updateRecurring = (id, patch) => setRecurring((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const deleteRecurring = (id) => {
    const r = recurring.find((x) => x.id === id);
    if (r) moveToTrash('recurring', r);
    setRecurring((prev) => prev.filter((x) => x.id !== id));
  };

  const addWishlist = (name, amount, notes) => {
    const num = parseFloat(amount);
    if (!name.trim() || !num) return;
    setWishlist((prev) => [{ id: uid(), name: name.trim(), amount: num, notes: (notes || '').trim(), addedAt: Date.now() }, ...prev]);
  };
  const updateWishlist = (id, patch) => setWishlist((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  const deleteWishlist = (id) => {
    const w = wishlist.find((x) => x.id === id);
    if (w) moveToTrash('wishlist', w);
    setWishlist((prev) => prev.filter((x) => x.id !== id));
  };
  const buyFromWishlist = (id) => {
    const item = wishlist.find((w) => w.id === id);
    if (!item) return;
    addTransaction(item.amount, item.name + ' (wishlist)');
    deleteWishlist(id);
  };

  const addCategory = (name, plannedAmount, emoji) => {
    const num = parseFloat(plannedAmount);
    if (!name.trim() || !num) return;
    setCategories((prev) => [...prev, { id: uid(), name: name.trim(), plannedAmount: num, emoji: emoji || '' }]);
  };
  const updateCategory = (id, patch) => setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const deleteCategory = (id) => {
    const cat = categories.find((c) => c.id === id);
    if (cat) moveToTrash('category', cat);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    // Side effect (preserved): unlink transactions from this category.
    setTransactions((prev) => prev.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)));
  };

  const logPaycheck = () => {
    if (!moneySettings.salary) return;
    addTransaction(moneySettings.salary, 'Paycheck', 'income', null, 'salary');
  };

  // === Focus ops ===
  // Append a session for a task if we have valid bounds. Called whenever a
  // 'running' focus state terminates (stop / done / timer ends → break).
  const recordFocusSession = (taskId, startedAt) => {
    if (!taskId || !startedAt) return;
    const endedAt = Date.now();
    if (endedAt <= startedAt) return;
    setTasks((prev) => prev.map((t) => (
      t.id === taskId
        ? { ...t, focusSessions: [...(t.focusSessions || []), { startedAt, endedAt }] }
        : t
    )));
  };

  const startFocus = (taskId, minutes) =>
    setFocus((f) => ({
      ...f,
      status: 'running',
      startedAt: Date.now(),
      endTime: Date.now() + minutes * 60 * 1000,
      totalSeconds: minutes * 60,
      taskId,
      sessionDate: todayKey(),
    }));

  const stopFocus = () => {
    if (focus.status === 'running') recordFocusSession(focus.taskId, focus.startedAt);
    setFocus((f) => ({ ...f, status: 'idle', startedAt: null, endTime: null, taskId: null }));
  };
  const skipBreak = () => setFocus((f) => ({ ...f, status: 'idle', startedAt: null, endTime: null, taskId: null }));

  // Swap the currently-focused task without resetting the timer. Records the
  // session for the outgoing task and starts a fresh session for the new one.
  // Pass null to unpin (timer keeps running with no task — useful if you want
  // the timer's accountability without committing the time to a specific task).
  const switchFocusTask = (newTaskId) => {
    if (focus.status !== 'running') return;
    if (newTaskId === focus.taskId) return;
    if (focus.taskId && focus.startedAt) {
      recordFocusSession(focus.taskId, focus.startedAt);
    }
    setFocus((f) => ({ ...f, taskId: newTaskId || null, startedAt: Date.now() }));
  };

  // === Calisthenics trainer ops ===
  // Profile and per-pattern progression state evolve through the user's
  // training. Sessions are append-only logs that route through the trash
  // system on delete (same pattern as books/notes).
  const updateTrainerProfile = (patch) => {
    setTrainerProfile((prev) => ({ ...(prev || {}), ...patch }));
  };
  const updateTrainerState = (pattern, patch) => {
    setTrainerState((prev) => ({
      ...prev,
      [pattern]: { ...(prev[pattern] || {}), ...patch },
    }));
  };
  const replaceTrainerState = (next) => setTrainerState(next || {});
  const addWorkout = (workout) => {
    const w = { id: uid(), createdAt: Date.now(), status: 'in_progress', ...workout };
    setWorkouts((prev) => [w, ...prev]);
    return w.id;
  };
  const updateWorkout = (id, patch) => {
    setWorkouts((prev) => prev.map((w) => (w.id === id ? { ...w, ...(typeof patch === 'function' ? patch(w) : patch) } : w)));
  };
  const completeWorkout = (id, extras = {}) => {
    setWorkouts((prev) => prev.map((w) => (w.id === id ? { ...w, status: 'done', completedAt: Date.now(), ...extras } : w)));
  };
  const deleteWorkout = (id) => {
    const w = workouts.find((x) => x.id === id);
    if (w) moveToTrash('workout', w);
    setWorkouts((prev) => prev.filter((x) => x.id !== id));
  };

  // === Books ops ===
  const addBook = (patch) => {
    setBooks((prev) => [{ id: uid(), status: 'backlog', startedAt: null, finishedAt: null, ...patch }, ...prev]);
  };
  const updateBook = (id, patch) => setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const deleteBook = (id) => {
    const book = books.find((b) => b.id === id);
    if (book) moveToTrash('book', book);
    setBooks((prev) => prev.filter((b) => b.id !== id));
    // Side effect (preserved): clean any Top 3 pin pointing at this book.
    setTop3((prev) => prev.filter((r) => !(r.kind === 'book' && r.id === id)));
  };
  const startReading = (id) =>
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'reading', startedAt: b.startedAt || Date.now() } : b)));
  const finishBook = (id) =>
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'done', finishedAt: Date.now() } : b)));
  const returnToBacklog = (id) =>
    setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'backlog' } : b)));
  // Unified status setter used by drag-and-drop. Handles the startedAt /
  // finishedAt bookkeeping so the timeline stays accurate when dragging a
  // book from finished back to reading, etc.
  const setBookStatus = (id, status) => {
    setBooks((prev) => prev.map((b) => {
      if (b.id !== id) return b;
      const patch = { status };
      if (status === 'reading') {
        patch.startedAt = b.startedAt || Date.now();
        patch.finishedAt = null;
      } else if (status === 'done') {
        patch.finishedAt = Date.now();
      } else if (status === 'backlog') {
        patch.startedAt = null;
        patch.finishedAt = null;
      }
      return { ...b, ...patch };
    }));
  };

  // Record reading done for today: advance currentPage by dailyGoalPages, mark progress.
  // bookProgress[date][bookId] is { pages: N, finishedHere: bool }.
  // `finishedHere=true` means recordReadingDone was the action that flipped status to 'done',
  // so the matching undo should also flip it back to 'reading'. Otherwise undo leaves status alone.
  const recordReadingDone = (bookId) => {
    const tk = todayKey();
    const book = books.find((b) => b.id === bookId);
    if (!book) return;
    const nextPage = book.currentPage + book.dailyGoalPages;
    const finishing = !!(book.totalPages && nextPage >= book.totalPages && book.status !== 'done');
    setBookProgress((prev) => {
      const day = { ...(prev[tk] || {}) };
      day[bookId] = { pages: book.dailyGoalPages, finishedHere: finishing };
      return { ...prev, [tk]: day };
    });
    setBooks((prev) => prev.map((b) => {
      if (b.id !== bookId) return b;
      const cap = b.totalPages ? Math.min(nextPage, b.totalPages) : nextPage;
      return { ...b, currentPage: cap, ...(finishing ? { status: 'done', finishedAt: Date.now() } : {}) };
    }));
  };
  const recordReadingUndo = (bookId) => {
    const tk = todayKey();
    const book = books.find((b) => b.id === bookId);
    if (!book) return;
    // Back-compat: old shape was just a number, new shape is { pages, finishedHere }.
    const rawRecord = bookProgress[tk]?.[bookId];
    const recordedPages = typeof rawRecord === 'number' ? rawRecord : (rawRecord?.pages ?? 0);
    const finishedHere = typeof rawRecord === 'number' ? false : !!rawRecord?.finishedHere;
    setBookProgress((prev) => {
      if (!prev[tk]) return prev;
      const day = { ...prev[tk] };
      delete day[bookId];
      const next = { ...prev };
      if (Object.keys(day).length === 0) delete next[tk]; else next[tk] = day;
      return next;
    });
    if (recordedPages > 0) {
      setBooks((prev) => prev.map((b) => {
        if (b.id !== bookId) return b;
        // Only flip status if our own done-action caused the 'done' state.
        // If user manually finished and then today's reading was recorded, leave status alone.
        const revertStatus = finishedHere && b.status === 'done';
        return {
          ...b,
          currentPage: Math.max(0, b.currentPage - recordedPages),
          ...(revertStatus ? { status: 'reading', finishedAt: null } : {}),
        };
      }));
    }
  };

  // === Education / Goals ops ===
  const addGoal = (patch) => {
    setGoals((prev) => [{ id: uid(), subgoals: [], createdAt: Date.now(), ...patch }, ...prev]);
  };
  const updateGoal = (id, patch) => setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const deleteGoal = (id) => {
    // Snapshot the goal (with its subgoals embedded) so restore from trash
    // brings the whole tree back intact.
    const doomed = goals.find((g) => g.id === id);
    if (doomed) moveToTrash('goal', doomed);
    const subIds = new Set((doomed?.subgoals || []).map((s) => s.id));
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setTop3((prev) => prev.filter((r) => !(r.kind === 'subgoal' && subIds.has(r.id))));
  };
  const addSubgoal = (goalId, patch) => {
    setGoals((prev) => prev.map((g) => {
      if (g.id !== goalId) return g;
      return { ...g, subgoals: [...(g.subgoals || []), { id: uid(), status: 'open', activeForToday: false, ...patch }] };
    }));
  };
  const updateSubgoal = (goalId, subId, patch) => {
    setGoals((prev) => prev.map((g) => {
      if (g.id !== goalId) return g;
      return { ...g, subgoals: (g.subgoals || []).map((s) => (s.id === subId ? { ...s, ...patch } : s)) };
    }));
  };
  const deleteSubgoal = (goalId, subId) => {
    // Snapshot the subgoal payload + its parent context for restore.
    const parent = goals.find((g) => g.id === goalId);
    const sub = parent?.subgoals?.find((s) => s.id === subId);
    if (sub) moveToTrash('subgoal', sub, { goalId });
    setGoals((prev) => prev.map((g) => {
      if (g.id !== goalId) return g;
      return { ...g, subgoals: (g.subgoals || []).filter((s) => s.id !== subId) };
    }));
    setTop3((prev) => prev.filter((r) => !(r.kind === 'subgoal' && r.id === subId)));
  };
  const toggleSubgoalToday = (goalId, subId) => {
    setGoals((prev) => prev.map((g) => {
      if (g.id !== goalId) return g;
      return {
        ...g,
        subgoals: (g.subgoals || []).map((s) => (s.id === subId ? { ...s, activeForToday: !s.activeForToday } : s)),
      };
    }));
  };
  const completeSubgoalForToday = (goalId, subId) => {
    const tk = todayKey();
    setGoalProgress((prev) => {
      const day = { ...(prev[tk] || {}) };
      day[subId] = true;
      return { ...prev, [tk]: day };
    });
  };
  const uncompleteSubgoalForToday = (goalId, subId) => {
    const tk = todayKey();
    setGoalProgress((prev) => {
      if (!prev[tk]) return prev;
      const day = { ...prev[tk] };
      delete day[subId];
      const next = { ...prev };
      if (Object.keys(day).length === 0) delete next[tk]; else next[tk] = day;
      return next;
    });
  };

  // === Reload all data from the connected folder ===
  // Used by Settings when the user re-connects or wants to pull fresh from disk.
  // Compares disk file mtimes against the localStorage savedAt tracker — if
  // local edits are newer than what's on disk, prompt before clobbering.
  const reloadFromDisk = async () => {
    if (!fs.isConnected()) return;

    // Detect stale-disk situation: any key where the localStorage write happened
    // AFTER the file was last modified means we'd overwrite newer local edits.
    const stalePerKey = [];
    for (const key of Object.values(KEYS)) {
      const localTs = getSavedAt(key);
      const diskTs = await fs.getLastModifiedForKey(key);
      if (localTs && diskTs && localTs > diskTs + 1500) {
        // 1.5s slop to absorb clock drift / our own write-then-read timing
        stalePerKey.push({ key, localTs, diskTs });
      }
    }
    if (stalePerKey.length > 0) {
      const sample = stalePerKey.slice(0, 3).map((s) => s.key.replace('adhd-os:', '')).join(', ');
      const more = stalePerKey.length > 3 ? ` (and ${stalePerKey.length - 3} more)` : '';
      const ok = confirm(
        `Warning: ${stalePerKey.length} file(s) on disk are older than your local edits` +
        ` (${sample}${more}).\n\nLoading from disk will overwrite those local edits.\n\n` +
        `Continue? Click Cancel to keep your local edits and push them to disk instead.`,
      );
      if (!ok) {
        // User chose to keep local. Push current localStorage state to disk.
        await fs.syncAllFromLocalStorage();
        return;
      }
    }

    const dump = await fs.readAllToObject();
    if (dump[KEYS.tasks])         setTasks(dump[KEYS.tasks]);
    if (dump[KEYS.habits])        setHabits(dump[KEYS.habits]);
    if (dump[KEYS.notes])         setNotes(dump[KEYS.notes]);
    if (dump[KEYS.focus])         setFocus(dump[KEYS.focus]);
    if (dump[KEYS.transactions])  setTransactions(dump[KEYS.transactions]);
    if (dump[KEYS.recurring])     setRecurring(dump[KEYS.recurring]);
    if (dump[KEYS.wishlist])      setWishlist(dump[KEYS.wishlist]);
    if (dump[KEYS.categories])    setCategories(dump[KEYS.categories]);
    if (dump[KEYS.projects])      setProjects(dump[KEYS.projects]);
    if (dump[KEYS.books])         setBooks(dump[KEYS.books]);
    if (dump[KEYS.goals])         setGoals(dump[KEYS.goals]);
    if (dump[KEYS.top3])          setTop3(dump[KEYS.top3]);
    if (dump[KEYS.timeBlocks] && Array.isArray(dump[KEYS.timeBlocks]) && dump[KEYS.timeBlocks].length > 0) {
      setTimeBlocks(dump[KEYS.timeBlocks]);
    }
    if (dump[KEYS.bookProgress])  setBookProgress(dump[KEYS.bookProgress]);
    if (dump[KEYS.goalProgress])  setGoalProgress(dump[KEYS.goalProgress]);
    if (dump[KEYS.moneySettings]) setMoneySettings((m) => ({ ...m, ...dump[KEYS.moneySettings] }));
  };

  // === Trash ops ===
  // Every deletion in the app routes through moveToTrash so the user can
  // restore for up to 7 days. The payload is the full original item.
  const moveToTrash = (kind, payload, context) => {
    if (!payload) return;
    setTrash((prev) => [
      { id: 'tr-' + uid(), kind, payload, context, deletedAt: Date.now() },
      ...prev,
    ]);
  };

  // Restore a trash entry to its original collection. For nested kinds
  // (subgoals), uses entry.context to find the parent.
  const restoreFromTrash = (trashId) => {
    const entry = trash.find((e) => e.id === trashId);
    if (!entry) return;
    switch (entry.kind) {
      case 'task':
        setTasks((prev) => [entry.payload, ...prev]);
        break;
      case 'note':
        setNotes((prev) => [entry.payload, ...prev]);
        break;
      case 'book':
        setBooks((prev) => [entry.payload, ...prev]);
        break;
      case 'habit':
        setHabits((prev) => [...prev, entry.payload]);
        break;
      case 'project':
        setProjects((prev) => [...prev, entry.payload]);
        break;
      case 'goal':
        setGoals((prev) => [entry.payload, ...prev]);
        break;
      case 'subgoal': {
        const goalId = entry.context?.goalId;
        if (!goalId) return; // can't restore without parent
        setGoals((prev) => prev.map((g) => (
          g.id === goalId
            ? { ...g, subgoals: [...(g.subgoals || []), entry.payload] }
            : g
        )));
        break;
      }
      case 'transaction':
        setTransactions((prev) => [entry.payload, ...prev]);
        break;
      case 'recurring':
        setRecurring((prev) => [...prev, entry.payload]);
        break;
      case 'wishlist':
        setWishlist((prev) => [entry.payload, ...prev]);
        break;
      case 'category':
        setCategories((prev) => [...prev, entry.payload]);
        break;
      case 'playlist':
        setPlaylists((prev) => [...prev, entry.payload]);
        break;
      case 'workout':
        setWorkouts((prev) => [entry.payload, ...prev]);
        break;
      default:
        console.warn('[trash] unknown kind on restore:', entry.kind);
        return;
    }
    setTrash((prev) => prev.filter((e) => e.id !== trashId));
  };

  const purgeFromTrash = (trashId) => setTrash((prev) => prev.filter((e) => e.id !== trashId));
  const emptyTrash = () => setTrash([]);

  // === Return ritual: clear the slate ===
  // Moves undone today-tasks into the 7-day Trash (restorable) and shows an undo
  // toast. Habits / books / goals are left untouched. Credits are append-only, so
  // this never changes the score. No-op when nothing is undone.
  const clearSlate = () => {
    const undone = tasks.filter((t) => t.status === 'today');
    setShowReturn(false);
    if (undone.length === 0) return;
    const entries = undone.map((t) => ({ id: 'tr-' + uid(), kind: 'task', payload: t, deletedAt: Date.now() }));
    const ids = new Set(undone.map((t) => t.id));
    setTrash((prev) => [...entries, ...prev]);
    setTasks((prev) => prev.filter((t) => !ids.has(t.id)));
    setSlateToast({ count: undone.length, trashIds: entries.map((e) => e.id) });
  };
  const undoClearSlate = () => {
    if (!slateToast?.trashIds) return;
    slateToast.trashIds.forEach((id) => restoreFromTrash(id));
    setSlateToast(null);
  };

  // === Capture bridge (P6) ===
  // Turn a captured task into a note (its text becomes the note title), then jump to it.
  const convertTaskToNote = (taskId) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const id = addNote();
    updateNote(id, { title: task.text, body: '' });
    deleteTask(taskId);
    setOpenNoteId(id);
    setTab('notes');
  };
  // Note: the reverse direction (note → today task) already exists in NotesView
  // via its addTask prop ("Task lands in Today, stays linked to this note").

  // === Playlist ops ===
  const addPlaylist = (name) => {
    setPlaylists((prev) => [...prev, { id: uid(), name, tracks: [], createdAt: Date.now() }]);
  };
  const deletePlaylist = (id) => {
    const p = playlists.find((x) => x.id === id);
    if (p) moveToTrash('playlist', p);
    setPlaylists((prev) => prev.filter((x) => x.id !== id));
  };
  const addToPlaylist = (playlistId, track) => {
    setPlaylists((prev) => prev.map((p) => {
      if (p.id !== playlistId) return p;
      if (p.tracks.find((t) => t.id === track.id)) return p; // de-dupe by track id
      // Trim the stored track shape — we keep what we need to play + display
      const trimmed = {
        id: track.id,
        title: track.title,
        user: track.user ? { name: track.user.name } : null,
        artwork: track.artwork ? { '150x150': track.artwork['150x150'] } : null,
      };
      return { ...p, tracks: [...p.tracks, trimmed] };
    }));
  };
  const removeFromPlaylist = (playlistId, trackId) => {
    setPlaylists((prev) => prev.map((p) => (
      p.id !== playlistId ? p : { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) }
    )));
  };

  // === Cross-kind move-to-block (for drag-and-drop in Today) ===
  // itemRef shape: { kind: 'task' | 'book' | 'subgoal', id }
  // targetBlockId: a real block id, or '__unassigned__' (which we store as null)
  const moveItemToBlock = (itemRef, targetBlockId) => {
    const newBlockId = targetBlockId === '__unassigned__' ? null : targetBlockId;
    if (itemRef.kind === 'task') {
      // For tasks: also clear scheduledTime so the block assignment isn't
      // overridden by the auto-routing rule in pickBlockForTask
      updateTask(itemRef.id, { blockId: newBlockId, scheduledTime: null });
      return;
    }
    if (itemRef.kind === 'book') {
      setBooks((prev) => prev.map((b) => (b.id === itemRef.id ? { ...b, blockId: newBlockId } : b)));
      return;
    }
    if (itemRef.kind === 'subgoal') {
      // Subgoals are nested in goals; find and update the matching one.
      setGoals((prev) => prev.map((g) => ({
        ...g,
        subgoals: (g.subgoals || []).map((s) => (s.id === itemRef.id ? { ...s, blockId: newBlockId } : s)),
      })));
      return;
    }
  };

  // === Top 3 ops ===
  const toggleTop3 = (item) => {
    const kind = item.kind;
    const id =
      kind === 'task' ? item.task.id :
      kind === 'book' ? item.book.id :
      kind === 'subgoal' ? item.subgoal.id : null;
    if (!id) return;
    setTop3((prev) => {
      const exists = prev.find((r) => r.kind === kind && r.id === id);
      if (exists) return prev.filter((r) => !(r.kind === kind && r.id === id));
      if (prev.length >= 3) return prev; // hard cap
      return [...prev, { kind, id }];
    });
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="font-display italic text-ink-300 text-lg">Loading your space…</div>
      </div>
    );
  }

  const todayTasks = tasks.filter((t) => t.status === 'today');
  const laterTasks = tasks.filter((t) => t.status === 'later');
  const doneToday = tasks.filter((t) => t.status === 'done' && t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString());

  const credits = computeCredits(habits, tasks, transactions, workouts);
  const tk = todayKey();
  const bookProgressToday = bookProgress[tk] || {};
  const subgoalDoneToday = goalProgress[tk] || {};
  // Today's effective blocks: per-day override if present, otherwise template.
  const blocksToday = blocksForDate(dayPlans, timeBlocks, tk);
  // Save today's plan as an override. `null` deletes the override (back to template).
  const setBlocksForToday = (next) => {
    setDayPlans((prev) => {
      const out = { ...(prev || {}) };
      if (next === null) {
        delete out[tk];
      } else {
        out[tk] = { blocks: next };
      }
      return out;
    });
  };
  const hasTodayOverride = !!dayPlans?.[tk]?.blocks;

  return (
    <div className="min-h-screen text-ink">
      <Sidebar tab={tab} setTab={setTab} focusActive={focus.status !== 'idle'} />
      <MobileNav tab={tab} setTab={setTab} focusActive={focus.status !== 'idle'} />
      <main className="md:ml-56 min-h-screen relative">
        {/* Notebook margin rule — only on wide screens where there's room. */}
        <div className="hidden md:block absolute left-12 top-0 bottom-0 border-l border-oxblood-100 pointer-events-none" />
        {/* pb-24 leaves room for the fixed mobile bottom nav. */}
        <div className="max-w-3xl mx-auto px-4 pt-6 pb-24 md:px-14 md:pt-12 md:pb-16 relative">
          <Header now={now} credits={credits} timeBlocks={blocksToday}
            habits={habits} tasks={tasks} transactions={transactions} workouts={workouts}
            setTab={setTab} />
          <div className="mt-10">
            {tab === 'today' && (
              <TodayView
                tasks={tasks} todayTasks={todayTasks} laterTasks={laterTasks} doneToday={doneToday}
                habits={habits} projects={projects} credits={credits} timeBlocks={blocksToday}
                templateTimeBlocks={timeBlocks} setTimeBlocks={setTimeBlocks}
                setBlocksForToday={setBlocksForToday} hasTodayOverride={hasTodayOverride}
                books={books} goals={goals} bookProgressToday={bookProgressToday} subgoalDoneToday={subgoalDoneToday}
                addTask={addTask} updateTask={updateTask} deleteTask={deleteTask}
                setTab={setTab} addHabitAsTask={addHabitAsTask}
                toggleHabit={toggleHabit} toggleHabitSubStep={toggleHabitSubStep}
                top3={top3} toggleTop3={toggleTop3}
                recordReadingDone={recordReadingDone} recordReadingUndo={recordReadingUndo}
                completeSubgoalForToday={completeSubgoalForToday} uncompleteSubgoalForToday={uncompleteSubgoalForToday}
                now={now}
                notes={notes} openNoteFromTask={openNoteFromTask}
                moveItemToBlock={moveItemToBlock}
                showReturn={showReturn} returnGap={returnGap}
                onDismissReturn={() => setShowReturn(false)} onClearSlate={clearSlate}
                convertTaskToNote={convertTaskToNote}
              />
            )}
            {tab === 'focus' && (
              <FocusView focus={focus} now={now} todayTasks={todayTasks} tasks={tasks}
                startFocus={startFocus} stopFocus={stopFocus} skipBreak={skipBreak} switchFocusTask={switchFocusTask} updateTask={updateTask} />
            )}
            {tab === 'books' && (
              <BooksView books={books} addBook={addBook} updateBook={updateBook} deleteBook={deleteBook}
                startReading={startReading} finishBook={finishBook} returnToBacklog={returnToBacklog}
                setBookStatus={setBookStatus} />
            )}
            {tab === 'plan' && (
              <div>
                {/* One home for the long-arc stuff: goals (with sub-goal roadmaps)
                    and projects (task groups). Toggle between the two halves. */}
                <div className="flex items-center mb-6 border border-paper-400 rounded-notebook w-fit overflow-hidden">
                  <button
                    onClick={() => setPlanSub('goals')}
                    className={`px-4 py-1.5 text-[13px] font-display italic transition ${planSub === 'goals' ? 'bg-oxblood-500 text-paper' : 'text-ink-500 hover:text-ink'}`}
                  >Goals</button>
                  <button
                    onClick={() => setPlanSub('projects')}
                    className={`px-4 py-1.5 text-[13px] font-display italic transition ${planSub === 'projects' ? 'bg-oxblood-500 text-paper' : 'text-ink-500 hover:text-ink'}`}
                  >Projects</button>
                </div>
                {planSub === 'goals' ? (
                  <EducationView goals={goals} addGoal={addGoal} updateGoal={updateGoal} deleteGoal={deleteGoal}
                    addSubgoal={addSubgoal} updateSubgoal={updateSubgoal} deleteSubgoal={deleteSubgoal}
                    toggleSubgoalToday={toggleSubgoalToday}
                    openGoalId={openGoalId} setOpenGoalId={setOpenGoalId} />
                ) : (
                  <ProjectsView projects={projects} tasks={tasks} openProjectId={openProjectId} setOpenProjectId={setOpenProjectId}
                    addProject={addProject} updateProject={updateProject} deleteProject={deleteProject}
                    addTask={addTask} updateTask={updateTask} deleteTask={deleteTask}
                    timeBlocks={timeBlocks}
                    notes={notes} openNoteFromTask={openNoteFromTask} />
                )}
              </div>
            )}
            {tab === 'habits' && (
              <HabitsView habits={habits} addHabit={addHabit} updateHabit={updateHabit}
                toggleHabit={toggleHabit} toggleHabitSubStep={toggleHabitSubStep}
                deleteHabit={deleteHabit} addHabitAsTask={addHabitAsTask}
                timeBlocks={timeBlocks} tasks={tasks} />
            )}
            {tab === 'train' && (
              <TrainView
                profile={trainerProfile}
                state={trainerState}
                workouts={workouts}
                updateTrainerProfile={updateTrainerProfile}
                replaceTrainerState={replaceTrainerState}
                addWorkout={addWorkout}
                updateWorkout={updateWorkout}
                completeWorkout={completeWorkout}
                deleteWorkout={deleteWorkout}
              />
            )}
            {tab === 'money' && (
              <MoneyView
                transactions={transactions} recurring={recurring} wishlist={wishlist} categories={categories} settings={moneySettings}
                addTransaction={addTransaction} updateTransaction={updateTransaction} deleteTransaction={deleteTransaction}
                addRecurring={addRecurring} updateRecurring={updateRecurring} deleteRecurring={deleteRecurring}
                addWishlist={addWishlist} updateWishlist={updateWishlist} deleteWishlist={deleteWishlist} buyFromWishlist={buyFromWishlist}
                addCategory={addCategory} updateCategory={updateCategory} deleteCategory={deleteCategory}
                logPaycheck={logPaycheck}
                updateSettings={(p) => setMoneySettings((s) => ({ ...s, ...p }))} />
            )}
            {tab === 'notes' && (
              <NotesView
                notes={notes} addNote={addNote} updateNote={updateNote} deleteNote={deleteNote}
                tasks={tasks} addTask={addTask} updateTask={updateTask} deleteTask={deleteTask} setTab={setTab}
                openNoteId={openNoteId} setOpenNoteId={setOpenNoteId}
              />
            )}
            {tab === 'settings' && (
              <SettingsView
                timeBlocks={timeBlocks}
                setTimeBlocks={setTimeBlocks}
                onReloadFromDisk={reloadFromDisk}
                localValues={new Map([
                  [KEYS.tasks, tasks], [KEYS.habits, habits], [KEYS.notes, notes],
                  [KEYS.focus, focus], [KEYS.transactions, transactions],
                  [KEYS.recurring, recurring], [KEYS.wishlist, wishlist],
                  [KEYS.categories, categories], [KEYS.moneySettings, moneySettings],
                  [KEYS.projects, projects], [KEYS.books, books], [KEYS.goals, goals],
                  [KEYS.top3, top3], [KEYS.timeBlocks, timeBlocks],
                  [KEYS.bookProgress, bookProgress], [KEYS.goalProgress, goalProgress],
                  [KEYS.playlists, playlists], [KEYS.dayPlans, dayPlans],
                  [KEYS.trainerProfile, trainerProfile], [KEYS.trainerState, trainerState],
                  [KEYS.workouts, workouts], [KEYS.trash, trash],
                ])}
              />
            )}
            {tab === 'trash' && (
              <TrashView
                trash={trash}
                goals={goals}
                restoreFromTrash={restoreFromTrash}
                purgeFromTrash={purgeFromTrash}
                emptyTrash={emptyTrash}
              />
            )}
          </div>
        </div>
      </main>
      {/* MusicPlayer lives at the App root so audio stays mounted across tab switches.
          It renders itself as a floating bottom-right widget. */}
      <MusicPlayer
        playlists={playlists}
        addPlaylist={addPlaylist}
        deletePlaylist={deletePlaylist}
        addToPlaylist={addToPlaylist}
        removeFromPlaylist={removeFromPlaylist}
      />
      {/* Clear-the-slate undo toast — bottom-center, announced to screen readers. */}
      {slateToast && (
        <div
          role="status" aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-notebook pn-card shadow-sm"
        >
          <span className="font-body text-[13px] text-ink-600">
            Cleared {slateToast.count} {slateToast.count === 1 ? 'task' : 'tasks'}
          </span>
          <button
            onClick={undoClearSlate}
            className="font-display italic text-[14px] text-oxblood-500 hover:text-oxblood-600 underline underline-offset-2"
          >
            undo
          </button>
        </div>
      )}
    </div>
  );
}
