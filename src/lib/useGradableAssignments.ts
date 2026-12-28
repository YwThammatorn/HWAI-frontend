"use client";

// Which assignments of a course the signed-in staff member works with (10/11/2569, advisor R28). A teacher works with all of them. A real TA —
// a student wearing the TA hat — works only with the ones a teacher gave them (Assign work to TAs page). A teacher PREVIEWING as TA sees the work
// given to that course's TAs: nothing when the course has no TA or nothing was assigned (26/12/2569 — before, the preview showed every assignment
// as "assigned work").
// Every teacher-side screen that lists a course's assignments goes through here, so a TA's Overview, Grading, Assignments, Score Book and the
// My Courses card can never disagree about what is theirs.

import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAssignments, type Assignment } from "@/lib/assignments";
import { useGradingAssignments } from "@/lib/grading-assignments";
import { useCurrentAccountId } from "@/lib/current-account";
import { useCourseTasOf } from "@/lib/useCourseTas";
import { useLanguage } from "@/context/LanguageContext";
import { assignedAssignmentIds } from "@/lib/taWork";

export interface TaScope {
  /** true on the TA hat (a real TA, or a teacher previewing as one): only assigned assignments show */
  scoped: boolean;
  /** false until the stored assignments are read */
  ready: boolean;
  /** the assigned assignment ids (meaningful when `scoped`) */
  ids: Set<string>;
}

/** The assignment ids the TA hat works with in a course, or null when the hat is not on (everything is the teacher's). */
function useTaIdsOf(): (courseId: string) => Set<string> | null {
  const { user, effectiveRole } = useAuth();
  const { gradingAssignments } = useGradingAssignments();
  const me = useCurrentAccountId();
  const tasOf = useCourseTasOf();
  const onHat = effectiveRole === "ta" && !!user;
  const real = user?.role === "ta";
  return useCallback((courseId: string) => {
    if (!onHat) return null;
    const who = real ? [me] : tasOf(courseId).map((ta) => ta.accountId);
    return new Set(who.flatMap((accountId) => [...assignedAssignmentIds(gradingAssignments, courseId, accountId)]));
  }, [onHat, real, me, tasOf, gradingAssignments]);
}

export function useTaScope(courseId: string): TaScope {
  const { ready } = useGradingAssignments();
  const ids = useTaIdsOf()(courseId);
  return { scoped: ids !== null, ready, ids: ids ?? new Set<string>() };
}

/** The same thing as a function of the course, for a page that loops over several courses (My Courses). */
export function useGradableAssignmentsOf(): (courseId: string) => Assignment[] {
  const idsOf = useTaIdsOf();
  const { getAssignmentsByCourse } = useAssignments();
  return useCallback((courseId: string) => {
    const all = getAssignmentsByCourse(courseId);
    const ids = idsOf(courseId);
    return ids ? all.filter((a) => ids.has(a.id)) : all;
  }, [getAssignmentsByCourse, idsOf]);
}

export function useGradableAssignments(courseId: string): Assignment[] {
  return useGradableAssignmentsOf()(courseId);
}

/**
 * The words of an empty TA screen when it is a TEACHER previewing: "your teacher assigns you work" would be addressed to the wrong person.
 * null for a real TA and outside the TA hat — the page keeps its own wording.
 */
export function useTaPreviewEmpty(courseId: string): { title: string; description: string } | null {
  const { user, effectiveRole } = useAuth();
  const { t } = useLanguage();
  const tasOf = useCourseTasOf();
  if (effectiveRole !== "ta" || !user || user.role === "ta") return null;
  return tasOf(courseId).length === 0
    ? {
        title: t("วิชานี้ยังไม่มีผู้ช่วยสอน", "This course has no TAs yet"),
        description: t("ตัวอย่างมุมมอง TA จึงไม่มีงาน — สลับกลับเป็นอาจารย์ แล้วแต่งตั้ง TA ที่หน้าผู้ร่วมสอน", "So the TA preview has no work — switch back to Teacher and appoint a TA on the Collaborators page"),
      }
    : {
        title: t("ยังไม่ได้มอบหมายงานให้ TA", "No work assigned to a TA yet"),
        description: t("ตัวอย่างมุมมอง TA จึงไม่มีงาน — สลับกลับเป็นอาจารย์ แล้วมอบหมายที่หน้า “มอบหมายงานให้ TA”", "So the TA preview has no work — switch back to Teacher and use “Assign work to TAs”"),
      };
}
