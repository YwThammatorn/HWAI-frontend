"use client";

// A course's TAs: appointed on the Collaborators page and not enrolled in that subject that term (the same rule that gives them the TA hat,
// lib/taRules.ts). One place, so the Assign-work page, the course Grading page and the teacher's TA preview can never disagree about who they are.

import { useCallback } from "react";
import { useCourses } from "@/lib/courses";
import { useSectionRoles } from "@/lib/section-roles";
import { useCohortStudents } from "@/lib/cohort-students";
import { useStudents } from "@/lib/students";
import { isEnrolledInSubjectThatTerm } from "@/lib/taRules";

export interface CourseTa {
  /** CohortStudent.id — the account id the TA role and the assigned work are keyed by */
  accountId: string;
  name: string;
  studentId: string;
}

export function useCourseTasOf(): (courseId: string) => CourseTa[] {
  const { getCourse, courses } = useCourses();
  const { getRolesBySection } = useSectionRoles();
  const { cohortStudents } = useCohortStudents();
  const { students } = useStudents();
  return useCallback((courseId: string) => {
    const course = getCourse(courseId);
    if (!course) return [];
    return getRolesBySection(course.id)
      .filter((r) => r.role === "ta")
      .flatMap((r) => {
        const s = cohortStudents.find((c) => c.id === r.accountId);
        if (!s || isEnrolledInSubjectThatTerm(s.studentId, course, courses, students)) return [];
        return [{ accountId: s.id, name: `${s.firstName} ${s.lastName}`, studentId: s.studentId }];
      });
  }, [getCourse, courses, getRolesBySection, cohortStudents, students]);
}
