import {
  getAllLessonsForCourse,
  LEARNING_TOPICS,
  PUBLIC_COURSES,
  type PublicCourse,
  type TopicId,
} from "@/lib/catalog-public";

export interface RecommendedCourse {
  course: PublicCourse;
  score: number;
  reason: string;
}

const TOPIC_LABEL_MAP = new Map<TopicId, string>(
  LEARNING_TOPICS.map((t) => [t.id, t.label])
);

/**
 * Computes personalized course recommendations from:
 * 1. Recently watched courses (highest signal — inferred skills from watch history)
 * 2. Completed lessons across courses
 * 3. Explicitly selected topic interests ("What you like")
 */
export function getRecommendedCourses(params: {
  watchedCourseSlugs: string[];
  completedLessonIds: string[];
  preferredTopics: TopicId[];
  courses?: PublicCourse[];
}): RecommendedCourse[] {
  const {
    watchedCourseSlugs,
    completedLessonIds,
    preferredTopics,
    courses = PUBLIC_COURSES,
  } = params;

  const topicWeights = new Map<TopicId, number>();
  const watchedCourses: PublicCourse[] = [];

  // 1. Explicit interests
  for (const topic of preferredTopics) {
    topicWeights.set(topic, (topicWeights.get(topic) ?? 0) + 4);
  }

  // 2. Watch history (most recently watched course carries strongest affinity)
  watchedCourseSlugs.forEach((slug, index) => {
    const course = courses.find((c) => c.slug === slug);
    if (!course) return;
    watchedCourses.push(course);
    const recencyWeight = Math.max(2, 6 - index);
    for (const topic of course.topics) {
      topicWeights.set(topic, (topicWeights.get(topic) ?? 0) + recencyWeight);
    }
  });

  // 3. Completed lesson signals
  for (const course of courses) {
    const lessons = getAllLessonsForCourse(course);
    const completedInCourse = lessons.filter((l) =>
      completedLessonIds.includes(l.id)
    ).length;
    if (completedInCourse > 0) {
      if (!watchedCourses.some((w) => w.slug === course.slug)) {
        watchedCourses.push(course);
      }
      for (const topic of course.topics) {
        topicWeights.set(
          topic,
          (topicWeights.get(topic) ?? 0) + Math.min(4, completedInCourse * 1.5)
        );
      }
    }
  }

  const hasSignals = topicWeights.size > 0;

  const ranked = courses.map((course) => {
    const lessons = getAllLessonsForCourse(course);
    const completedCount = lessons.filter((l) =>
      completedLessonIds.includes(l.id)
    ).length;
    const isFullyCompleted =
      lessons.length > 0 && completedCount === lessons.length;
    const isAlreadyWatching = watchedCourseSlugs.includes(course.slug);

    if (!hasSignals) {
      return {
        course,
        score: course.ordersCount / 100,
        reason: `Popular in ${course.category}`,
      };
    }

    let score = 0;
    let bestTopic: TopicId | null = null;
    let bestTopicScore = 0;

    for (const topic of course.topics) {
      const w = topicWeights.get(topic) ?? 0;
      score += w;
      if (w > bestTopicScore) {
        bestTopicScore = w;
        bestTopic = topic;
      }
    }

    // Prefer fresh related courses over 100% completed courses
    if (isFullyCompleted) {
      score -= 8;
    } else if (!isAlreadyWatching && score > 0) {
      score += 2.5;
    }

    // Build a clear, human reason label
    let reason = `Popular in ${course.category}`;
    const matchingWatched = watchedCourses.find(
      (w) =>
        w.slug !== course.slug &&
        w.topics.some((t) => course.topics.includes(t))
    );

    if (isFullyCompleted) {
      reason = "Completed · Great to review";
    } else if (matchingWatched) {
      reason = `Because you watched ${matchingWatched.title}`;
    } else if (bestTopic && preferredTopics.includes(bestTopic)) {
      reason = `Matches your ${TOPIC_LABEL_MAP.get(bestTopic) ?? course.category} interest`;
    } else if (isAlreadyWatching) {
      reason = "Continue where you left off";
    } else if (bestTopic) {
      reason = `Recommended for ${TOPIC_LABEL_MAP.get(bestTopic) ?? course.category}`;
    }

    return { course, score, reason };
  });

  return ranked.sort((a, b) => b.score - a.score);
}
