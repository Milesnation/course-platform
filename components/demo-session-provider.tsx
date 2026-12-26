"use client";

import * as React from "react";
import { authClient } from "@/lib/auth/client";
import {
  getAllLessonsForCourse,
  PUBLIC_COURSES,
  type DemoAccessMode,
  type TopicId,
} from "@/lib/catalog-public";

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: "student" | "admin";
}

interface MeResponse {
  user: AuthenticatedUser | null;
  billingEnabled?: boolean;
  entitlements?: {
    hasLifetime: boolean;
    hasMonthly: boolean;
    ownedCourseSlugs: string[];
  };
  completedLessonSlugs?: string[];
  watchedCourseSlugs?: string[];
  preferredTopics?: TopicId[];
  lastWatched?: {
    courseSlug: string;
    lessonSlug: string;
    watchedSeconds: number;
  } | null;
}

interface LastWatchedEntry {
  courseSlug: string;
  lessonSlug: string;
  timestampLabel: string;
  watchedSeconds?: number;
}

interface DemoSessionContextValue {
  user: AuthenticatedUser | null;
  isLoading: boolean;
  billingEnabled: boolean;
  isSaving: boolean;
  saveError: string | null;
  clearSaveError: () => void;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  accessMode: DemoAccessMode;
  setAccessMode: (mode: DemoAccessMode) => void;
  ownedSingleSlugs: string[];
  grantSingleCourse: (slug: string) => void;
  completedLessonIds: string[];
  completedLessonSlugs: string[];
  toggleLessonComplete: (
    lessonId: string,
    coords?: { courseSlug: string; lessonSlug: string }
  ) => Promise<void>;
  markLessonComplete: (lessonId: string) => Promise<void>;
  watchedCourseSlugs: string[];
  preferredTopics: TopicId[];
  togglePreferredTopic: (topic: TopicId) => Promise<void>;
  lastWatched: {
    courseSlug: string;
    lessonSlug: string;
    timestampLabel: string;
  } | null;
  setLastWatched: (entry: LastWatchedEntry) => Promise<void>;
  displayName: string;
  setDisplayName: (name: string) => void;
}

const DemoSessionContext = React.createContext<DemoSessionContextValue | null>(
  null
);

const LESSON_ID_TO_COORDS = new Map<
  string,
  { courseSlug: string; lessonSlug: string }
>();
const LESSON_SLUG_TO_ID = new Map<string, string>();

for (const course of PUBLIC_COURSES) {
  for (const lesson of getAllLessonsForCourse(course)) {
    LESSON_ID_TO_COORDS.set(lesson.id, {
      courseSlug: course.slug,
      lessonSlug: lesson.slug,
    });
    LESSON_SLUG_TO_ID.set(lesson.slug, lesson.id);
  }
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function parseTimestampToSeconds(label: string, fallback = 255): number {
  const parts = label.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
    return parts[0] * 60 + parts[1];
  }
  return fallback;
}

function mapSlugsToLessonIds(slugs?: string[]): string[] {
  return (slugs ?? [])
    .map((slug) => LESSON_SLUG_TO_ID.get(slug))
    .filter((id): id is string => Boolean(id));
}

async function readErrorMessage(
  res: Response,
  fallback: string
): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (typeof data.error === "string" && data.error.trim().length > 0) {
      return data.error;
    }
  } catch {
    // Ignore JSON parse failure
  }
  return fallback;
}

export function DemoSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionHook = authClient.useSession();
  const authUserId = sessionHook.data?.user?.id ?? null;
  const authUserName = sessionHook.data?.user?.name ?? null;
  const authUserEmail = sessionHook.data?.user?.email ?? null;
  const authUserImage = sessionHook.data?.user?.image ?? null;

  const [profileUser, setProfileUser] =
    React.useState<AuthenticatedUser | null>(null);
  const [billingEnabled, setBillingEnabled] = React.useState(false);
  const [dbAccessMode, setDbAccessMode] =
    React.useState<DemoAccessMode>("visitor");
  const [previewOverride, setPreviewOverride] =
    React.useState<DemoAccessMode | null>(null);
  const [ownedSingleSlugs, setOwnedSingleSlugs] = React.useState<string[]>([]);
  const [completedLessonIds, setCompletedLessonIds] = React.useState<string[]>(
    []
  );
  const [completedLessonSlugs, setCompletedLessonSlugs] = React.useState<
    string[]
  >([]);
  const [watchedCourseSlugs, setWatchedCourseSlugs] = React.useState<string[]>(
    []
  );
  const [preferredTopics, setPreferredTopics] = React.useState<TopicId[]>([]);
  const [lastWatched, setLastWatchedState] = React.useState<{
    courseSlug: string;
    lessonSlug: string;
    timestampLabel: string;
  } | null>(null);
  const [meLoaded, setMeLoaded] = React.useState(false);
  const [pendingSaveCount, setPendingSaveCount] = React.useState(0);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const preferredTopicsRef = React.useRef<TopicId[]>(preferredTopics);
  const completedLessonIdsRef = React.useRef<string[]>(completedLessonIds);
  const completedLessonSlugsRef = React.useRef<string[]>(completedLessonSlugs);
  const watchedCourseSlugsRef = React.useRef<string[]>(watchedCourseSlugs);
  const lastWatchedRef = React.useRef(lastWatched);

  React.useEffect(() => {
    preferredTopicsRef.current = preferredTopics;
    completedLessonIdsRef.current = completedLessonIds;
    completedLessonSlugsRef.current = completedLessonSlugs;
    watchedCourseSlugsRef.current = watchedCourseSlugs;
    lastWatchedRef.current = lastWatched;
  }, [
    preferredTopics,
    completedLessonIds,
    completedLessonSlugs,
    watchedCourseSlugs,
    lastWatched,
  ]);

  const inFlightTogglesRef = React.useRef<Set<string>>(new Set());
  const uncertainToggleLessonsRef = React.useRef<Set<string>>(new Set());

  const clearSaveError = React.useCallback(() => setSaveError(null), []);

  const resetLocalState = React.useCallback(() => {
    setProfileUser(null);
    setBillingEnabled(false);
    setDbAccessMode("visitor");
    setPreviewOverride(null);
    setOwnedSingleSlugs([]);
    setCompletedLessonIds([]);
    setCompletedLessonSlugs([]);
    setWatchedCourseSlugs([]);
    setPreferredTopics([]);
    setLastWatchedState(null);
    setSaveError(null);
    uncertainToggleLessonsRef.current.clear();
  }, []);

  const applyMeResponse = React.useCallback(
    (data: MeResponse) => {
      if (!data.user) {
        resetLocalState();
      } else {
        setProfileUser(data.user);
        setBillingEnabled(Boolean(data.billingEnabled));

        const ent = data.entitlements;
        if (data.user.role === "admin") {
          setDbAccessMode("admin");
        } else if (ent?.hasLifetime) {
          setDbAccessMode("lifetime");
        } else if (ent?.hasMonthly) {
          setDbAccessMode("monthly");
        } else if (ent && ent.ownedCourseSlugs.length > 0) {
          setDbAccessMode("single");
        } else {
          setDbAccessMode("visitor");
        }

        // Clear any admin preview override if the active user is not an admin
        if (data.user.role !== "admin") {
          setPreviewOverride(null);
        }

        setOwnedSingleSlugs(ent?.ownedCourseSlugs ?? []);
        setCompletedLessonIds(mapSlugsToLessonIds(data.completedLessonSlugs));
        setCompletedLessonSlugs(data.completedLessonSlugs ?? []);
        setWatchedCourseSlugs(data.watchedCourseSlugs ?? []);
        setPreferredTopics(data.preferredTopics ?? []);

        if (data.lastWatched) {
          setLastWatchedState({
            courseSlug: data.lastWatched.courseSlug,
            lessonSlug: data.lastWatched.lessonSlug,
            timestampLabel: formatSeconds(data.lastWatched.watchedSeconds),
          });
        } else {
          setLastWatchedState(null);
        }
      }
      setMeLoaded(true);
    },
    [resetLocalState]
  );

  const fetchMe = React.useCallback(async (): Promise<MeResponse | null> => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) {
        setMeLoaded(true);
        return null;
      }
      const data = (await res.json()) as MeResponse;
      applyMeResponse(data);
      return data;
    } catch {
      setMeLoaded(true);
      return null;
    }
  }, [applyMeResponse]);

  const refreshSession = React.useCallback(async () => {
    await fetchMe();
  }, [fetchMe]);

  React.useEffect(() => {
    if (sessionHook.isPending) return;
    let active = true;

    fetch("/api/me", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<MeResponse>) : { user: null }
      )
      .then((data) => {
        if (active) applyMeResponse(data);
      })
      .catch(() => {
        if (active) setMeLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [authUserId, sessionHook.isPending, applyMeResponse]);

  const resolvedUser: AuthenticatedUser | null = React.useMemo(() => {
    if (profileUser && (!authUserId || profileUser.id === authUserId)) {
      return profileUser;
    }
    if (authUserId && authUserEmail) {
      return {
        id: authUserId,
        email: authUserEmail,
        displayName:
          authUserName?.trim() || authUserEmail.split("@")[0] || "Student",
        avatarUrl: authUserImage,
        role: "student",
      };
    }
    return null;
  }, [profileUser, authUserId, authUserEmail, authUserName, authUserImage]);

  // Only admins can preview alternate access tiers; student/visitor access always reflects server entitlements.
  const accessMode =
    resolvedUser?.role === "admin"
      ? (previewOverride ?? dbAccessMode)
      : dbAccessMode;

  const setAccessMode = React.useCallback(
    (mode: DemoAccessMode) => {
      if (resolvedUser?.role !== "admin") {
        return;
      }
      setPreviewOverride(mode);
    },
    [resolvedUser?.role]
  );

  // Unverified client calls cannot grant paid course ownership; entitlements come exclusively from server verification.
  const grantSingleCourse = React.useCallback(() => {
    // Intentionally ignored — verified course entitlements are loaded via refreshSession() / /api/me.
  }, []);

  const signOut = React.useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      resetLocalState();
    }
  }, [resetLocalState]);

  const togglePreferredTopic = React.useCallback(
    async (topic: TopicId) => {
      const previous = preferredTopicsRef.current;
      const next = previous.includes(topic)
        ? previous.filter((t) => t !== topic)
        : [...previous, topic];

      setPreferredTopics(next);
      if (!resolvedUser) return;

      setPendingSaveCount((c) => c + 1);
      setSaveError(null);

      try {
        const res = await fetch("/api/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredTopics: next }),
        });

        if (!res.ok) {
          const message = await readErrorMessage(
            res,
            "Could not save your topic preference."
          );
          if (res.status >= 500) {
            const synced = await fetchMe();
            if (!synced) setPreferredTopics(previous);
          } else {
            setPreferredTopics(previous);
          }
          setSaveError(message);
          return;
        }

        const data = (await res.json()) as { preferredTopics?: TopicId[] };
        if (Array.isArray(data.preferredTopics)) {
          setPreferredTopics(data.preferredTopics);
        }
      } catch {
        const synced = await fetchMe();
        if (!synced) setPreferredTopics(previous);
        setSaveError(
          "Network error while saving topic preferences. Synced latest known state."
        );
      } finally {
        setPendingSaveCount((c) => Math.max(0, c - 1));
      }
    },
    [resolvedUser, fetchMe]
  );

  const toggleLessonComplete = React.useCallback(
    async (
      lessonId: string,
      explicitCoords?: { courseSlug: string; lessonSlug: string }
    ) => {
      const coords = explicitCoords ?? LESSON_ID_TO_COORDS.get(lessonId);
      const lessonSlug = coords?.lessonSlug;

      if (!resolvedUser) {
        setCompletedLessonIds((prev) =>
          prev.includes(lessonId)
            ? prev.filter((id) => id !== lessonId)
            : [...prev, lessonId]
        );
        if (lessonSlug) {
          setCompletedLessonSlugs((prev) =>
            prev.includes(lessonSlug)
              ? prev.filter((s) => s !== lessonSlug)
              : [...prev, lessonSlug]
          );
        }
        return;
      }

      if (!coords) return;
      if (inFlightTogglesRef.current.has(lessonId)) return;

      inFlightTogglesRef.current.add(lessonId);
      setPendingSaveCount((c) => c + 1);
      setSaveError(null);

      const currentlyDone =
        completedLessonIdsRef.current.includes(lessonId) ||
        (lessonSlug ? completedLessonSlugsRef.current.includes(lessonSlug) : false);
      const desiredCompleted = !currentlyDone;

      try {
        // Before retrying a non-idempotent toggle after an uncertain outcome,
        // reconcile with the server because the prior request may already have committed.
        if (uncertainToggleLessonsRef.current.has(lessonId)) {
          const synced = await fetchMe();
          if (!synced) {
            setSaveError(
              "Could not verify current completion state with the server before retrying. Please try again when reconnected."
            );
            return;
          }
          uncertainToggleLessonsRef.current.delete(lessonId);
          const serverCompleted =
            (synced.completedLessonSlugs ?? []).includes(coords.lessonSlug) ||
            mapSlugsToLessonIds(synced.completedLessonSlugs).includes(lessonId);
          if (serverCompleted === desiredCompleted) {
            return;
          }
        }

        const previousCompleted = completedLessonIdsRef.current;
        const previousSlugs = completedLessonSlugsRef.current;
        const previousWatched = watchedCourseSlugsRef.current;

        const nextCompleted = desiredCompleted
          ? previousCompleted.includes(lessonId)
            ? previousCompleted
            : [...previousCompleted, lessonId]
          : previousCompleted.filter((id) => id !== lessonId);
        const nextSlugs = desiredCompleted
          ? previousSlugs.includes(coords.lessonSlug)
            ? previousSlugs
            : [...previousSlugs, coords.lessonSlug]
          : previousSlugs.filter((s) => s !== coords.lessonSlug);

        setCompletedLessonIds(nextCompleted);
        setCompletedLessonSlugs(nextSlugs);
        setWatchedCourseSlugs([
          coords.courseSlug,
          ...previousWatched.filter((s) => s !== coords.courseSlug),
        ]);

        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseSlug: coords.courseSlug,
            lessonSlug: coords.lessonSlug,
            toggleComplete: true,
          }),
        });

        if (!res.ok) {
          const message = await readErrorMessage(
            res,
            "Could not save lesson completion."
          );
          if (res.status >= 500) {
            uncertainToggleLessonsRef.current.add(lessonId);
            const synced = await fetchMe();
            if (synced) {
              uncertainToggleLessonsRef.current.delete(lessonId);
            } else {
              setCompletedLessonIds(previousCompleted);
              setCompletedLessonSlugs(previousSlugs);
              setWatchedCourseSlugs(previousWatched);
            }
          } else {
            setCompletedLessonIds(previousCompleted);
            setCompletedLessonSlugs(previousSlugs);
            setWatchedCourseSlugs(previousWatched);
          }
          setSaveError(message);
          return;
        }

        const data = (await res.json()) as { completed?: boolean };
        if (typeof data.completed === "boolean") {
          setCompletedLessonIds((prev) =>
            data.completed
              ? prev.includes(lessonId)
                ? prev
                : [...prev, lessonId]
              : prev.filter((id) => id !== lessonId)
          );
          setCompletedLessonSlugs((prev) =>
            data.completed
              ? prev.includes(coords.lessonSlug)
                ? prev
                : [...prev, coords.lessonSlug]
              : prev.filter((s) => s !== coords.lessonSlug)
          );
        }
      } catch {
        uncertainToggleLessonsRef.current.add(lessonId);
        const synced = await fetchMe();
        if (synced) {
          uncertainToggleLessonsRef.current.delete(lessonId);
        } else {
          setCompletedLessonIds((prev) =>
            desiredCompleted
              ? prev.filter((id) => id !== lessonId)
              : prev.includes(lessonId)
                ? prev
                : [...prev, lessonId]
          );
          setCompletedLessonSlugs((prev) =>
            desiredCompleted
              ? prev.filter((s) => s !== coords.lessonSlug)
              : prev.includes(coords.lessonSlug)
                ? prev
                : [...prev, coords.lessonSlug]
          );
        }
        setSaveError(
          "Network error while saving lesson completion. State will reconcile with the server before retrying."
        );
      } finally {
        inFlightTogglesRef.current.delete(lessonId);
        setPendingSaveCount((c) => Math.max(0, c - 1));
      }
    },
    [resolvedUser, fetchMe]
  );

  const markLessonComplete = React.useCallback(
    async (lessonId: string) => {
      const previousCompleted = completedLessonIdsRef.current;
      if (previousCompleted.includes(lessonId)) return;

      const previousWatched = watchedCourseSlugsRef.current;
      setCompletedLessonIds([...previousCompleted, lessonId]);

      if (!resolvedUser) return;
      const coords = LESSON_ID_TO_COORDS.get(lessonId);
      if (!coords) return;

      setWatchedCourseSlugs([
        coords.courseSlug,
        ...previousWatched.filter((s) => s !== coords.courseSlug),
      ]);
      setPendingSaveCount((c) => c + 1);
      setSaveError(null);

      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseSlug: coords.courseSlug,
            lessonSlug: coords.lessonSlug,
            completed: true,
          }),
        });

        if (!res.ok) {
          const message = await readErrorMessage(
            res,
            "Could not mark lesson complete."
          );
          if (res.status >= 500) {
            const synced = await fetchMe();
            if (!synced) {
              setCompletedLessonIds(previousCompleted);
              setWatchedCourseSlugs(previousWatched);
            }
          } else {
            setCompletedLessonIds(previousCompleted);
            setWatchedCourseSlugs(previousWatched);
          }
          setSaveError(message);
          return;
        }

        const data = (await res.json()) as { completed?: boolean };
        if (data.completed === false) {
          setCompletedLessonIds((prev) => prev.filter((id) => id !== lessonId));
        }
      } catch {
        const synced = await fetchMe();
        if (!synced) {
          setCompletedLessonIds(previousCompleted);
          setWatchedCourseSlugs(previousWatched);
        }
        setSaveError(
          "Network error while marking lesson complete. Synced latest known state."
        );
      } finally {
        setPendingSaveCount((c) => Math.max(0, c - 1));
      }
    },
    [resolvedUser, fetchMe]
  );

  const setLastWatched = React.useCallback(
    async (entry: LastWatchedEntry) => {
      const previousLastWatched = lastWatchedRef.current;
      const previousWatched = watchedCourseSlugsRef.current;
      const nextEntry = {
        courseSlug: entry.courseSlug,
        lessonSlug: entry.lessonSlug,
        timestampLabel: entry.timestampLabel,
      };
      const watchedSeconds =
        typeof entry.watchedSeconds === "number" &&
        Number.isFinite(entry.watchedSeconds)
          ? Math.max(0, Math.round(entry.watchedSeconds))
          : parseTimestampToSeconds(entry.timestampLabel, 255);

      setLastWatchedState(nextEntry);
      if (!resolvedUser) return;

      setWatchedCourseSlugs([
        entry.courseSlug,
        ...previousWatched.filter((s) => s !== entry.courseSlug),
      ]);
      setPendingSaveCount((c) => c + 1);
      setSaveError(null);

      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseSlug: entry.courseSlug,
            lessonSlug: entry.lessonSlug,
            watchedSeconds,
          }),
        });

        if (!res.ok) {
          const message = await readErrorMessage(
            res,
            "Could not save playback progress."
          );
          if (res.status >= 500) {
            const synced = await fetchMe();
            if (!synced) {
              setLastWatchedState(previousLastWatched);
              setWatchedCourseSlugs(previousWatched);
            }
          } else {
            setLastWatchedState(previousLastWatched);
            setWatchedCourseSlugs(previousWatched);
          }
          setSaveError(message);
          return;
        }

        const data = (await res.json()) as { watchedSeconds?: number };
        if (typeof data.watchedSeconds === "number") {
          setLastWatchedState({
            courseSlug: entry.courseSlug,
            lessonSlug: entry.lessonSlug,
            timestampLabel: formatSeconds(data.watchedSeconds),
          });
        }
      } catch {
        const synced = await fetchMe();
        if (!synced) {
          setLastWatchedState(previousLastWatched);
          setWatchedCourseSlugs(previousWatched);
        }
        setSaveError(
          "Network error while saving playback progress. Synced latest known state."
        );
      } finally {
        setPendingSaveCount((c) => Math.max(0, c - 1));
      }
    },
    [resolvedUser, fetchMe]
  );

  const setDisplayName = React.useCallback((name: string) => {
    setProfileUser((prev) => (prev ? { ...prev, displayName: name } : prev));
  }, []);

  const displayName = resolvedUser?.displayName ?? "Guest";
  const isLoading = sessionHook.isPending || (!meLoaded && Boolean(authUserId));
  const isSaving = pendingSaveCount > 0;

  const value = React.useMemo(
    () => ({
      user: resolvedUser,
      isLoading,
      billingEnabled,
      isSaving,
      saveError,
      clearSaveError,
      refreshSession,
      signOut,
      accessMode,
      setAccessMode,
      ownedSingleSlugs,
      grantSingleCourse,
      completedLessonIds,
      completedLessonSlugs,
      toggleLessonComplete,
      markLessonComplete,
      watchedCourseSlugs,
      preferredTopics,
      togglePreferredTopic,
      lastWatched,
      setLastWatched,
      displayName,
      setDisplayName,
    }),
    [
      resolvedUser,
      isLoading,
      billingEnabled,
      isSaving,
      saveError,
      clearSaveError,
      refreshSession,
      signOut,
      accessMode,
      setAccessMode,
      ownedSingleSlugs,
      grantSingleCourse,
      completedLessonIds,
      completedLessonSlugs,
      toggleLessonComplete,
      markLessonComplete,
      watchedCourseSlugs,
      preferredTopics,
      togglePreferredTopic,
      lastWatched,
      setLastWatched,
      displayName,
      setDisplayName,
    ]
  );

  return (
    <DemoSessionContext.Provider value={value}>
      {children}
    </DemoSessionContext.Provider>
  );
}

export function useDemoSession() {
  const ctx = React.useContext(DemoSessionContext);
  if (!ctx) {
    throw new Error("useDemoSession must be used within DemoSessionProvider");
  }
  return ctx;
}
