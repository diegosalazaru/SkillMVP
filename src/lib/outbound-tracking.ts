import type { Course } from "@/types/course";

export type OutboundCourseClickSource = "card" | "detail" | "compare";

type OutboundCourseClickAction = { kind: "pricing" | "provider"; destinationUrl: string };

type OutboundCourseClickEvent = {
  eventName: "outbound_course_click";
  source: OutboundCourseClickSource;
  courseId: string;
  courseTitle: string;
  platform: Course["platform"];
  actionKind: OutboundCourseClickAction["kind"];
  externalUrl: string;
  trackingMode: "local_console_only";
  occurredAt: string;
};

export const trackOutboundCourseClick = (
  course: Course,
  source: OutboundCourseClickSource,
  action: OutboundCourseClickAction = { kind: "provider", destinationUrl: course.externalUrl }
) => {
  if (typeof window === "undefined") {
    return;
  }

  const event: OutboundCourseClickEvent = {
    eventName: "outbound_course_click",
    source,
    courseId: course.id,
    courseTitle: course.title,
    platform: course.platform,
    actionKind: action.kind,
    externalUrl: action.destinationUrl,
    trackingMode: "local_console_only",
    occurredAt: new Date().toISOString()
  };

  console.info("[outbound-course-click]", event);
};
