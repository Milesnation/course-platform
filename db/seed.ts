import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  courses,
  entitlements,
  lessonResources,
  lessons,
  sections,
  userProfiles,
} from "./schema";
import { MOCK_COURSES, MOCK_STUDENTS } from "../lib/mock-data";

async function seed() {
  const db = getDb();
  console.log("Seeding Neon Postgres database...");

  // 1. Seed courses + sections + lessons + resources (idempotent & resumable)
  const slugToCourseId = new Map<string, string>();

  for (let cIdx = 0; cIdx < MOCK_COURSES.length; cIdx++) {
    const mockCourse = MOCK_COURSES[cIdx];

    let existingCourse = await db.query.courses.findFirst({
      where: eq(courses.slug, mockCourse.slug),
    });

    if (!existingCourse) {
      const [insertedCourse] = await db
        .insert(courses)
        .values({
          slug: mockCourse.slug,
          title: mockCourse.title,
          subtitle: mockCourse.subtitle,
          description: mockCourse.description,
          level: mockCourse.level,
          thumbnailPath: mockCourse.thumbnail,
          previewVideoPath: `youtube:${mockCourse.trailerYoutubeId}`,
          previewVideoStatus: "ready",
          priceCents: mockCourse.priceCents,
          polarProductId: mockCourse.polarProductId,
          status: mockCourse.status,
          sortOrder: cIdx,
        })
        .onConflictDoNothing({ target: courses.slug })
        .returning();

      existingCourse =
        insertedCourse ??
        (await db.query.courses.findFirst({
          where: eq(courses.slug, mockCourse.slug),
        }));

      if (!existingCourse) {
        throw new Error(`Failed to resolve course row for ${mockCourse.slug}`);
      }
      console.log(`  + Inserted course: ${mockCourse.title}`);
    }

    const courseId = existingCourse.id;
    slugToCourseId.set(mockCourse.slug, courseId);

    // Reconcile sections, lessons, and resources so retries complete partial trees without duplicates
    const existingSections = await db.query.sections.findMany({
      where: eq(sections.courseId, courseId),
    });
    const existingLessons = await db.query.lessons.findMany({
      where: eq(lessons.courseId, courseId),
    });
    const lessonBySlug = new Map(existingLessons.map((l) => [l.slug, l]));

    let addedSections = 0;
    let addedLessons = 0;
    let addedResources = 0;

    for (let sIdx = 0; sIdx < mockCourse.sections.length; sIdx++) {
      const mockSection = mockCourse.sections[sIdx];
      let sectionRow =
        existingSections.find(
          (s) => s.title === mockSection.title && s.position === sIdx
        ) ?? existingSections.find((s) => s.title === mockSection.title);

      if (!sectionRow) {
        const [insertedSection] = await db
          .insert(sections)
          .values({
            courseId,
            title: mockSection.title,
            position: sIdx,
          })
          .returning();
        sectionRow = insertedSection;
        existingSections.push(sectionRow);
        addedSections += 1;
      }

      for (let lIdx = 0; lIdx < mockSection.lessons.length; lIdx++) {
        const mockLesson = mockSection.lessons[lIdx];
        let lessonRow = lessonBySlug.get(mockLesson.slug);

        if (!lessonRow) {
          const markdown = [
            mockLesson.markdownNotes,
            mockLesson.codeSnippet
              ? `\n\`\`\`ts\n// ${mockLesson.codeSnippet.filename}\n${mockLesson.codeSnippet.code}\n\`\`\``
              : "",
          ]
            .filter(Boolean)
            .join("\n");

          const [insertedLesson] = await db
            .insert(lessons)
            .values({
              courseId,
              sectionId: sectionRow.id,
              slug: mockLesson.slug,
              title: mockLesson.title,
              summary: mockLesson.summary,
              markdownContent: markdown,
              videoPath: `youtube:${mockLesson.youtubeId}`,
              videoDurationSeconds: mockLesson.durationSeconds,
              videoStatus: mockLesson.videoStatus,
              isFreePreview: mockLesson.isFreePreview,
              position: lIdx,
            })
            .onConflictDoNothing({
              target: [lessons.courseId, lessons.slug],
            })
            .returning();

          lessonRow =
            insertedLesson ??
            (await db.query.lessons.findFirst({
              where: and(
                eq(lessons.courseId, courseId),
                eq(lessons.slug, mockLesson.slug)
              ),
            }));

          if (!lessonRow) {
            throw new Error(
              `Failed to resolve lesson row for ${mockCourse.slug}/${mockLesson.slug}`
            );
          }

          lessonBySlug.set(lessonRow.slug, lessonRow);
          if (insertedLesson) {
            addedLessons += 1;
          }
        }

        const existingResources = await db.query.lessonResources.findMany({
          where: eq(lessonResources.lessonId, lessonRow.id),
        });

        for (let rIdx = 0; rIdx < mockLesson.resources.length; rIdx++) {
          const mockRes = mockLesson.resources[rIdx];
          const alreadyExists = existingResources.some(
            (r) =>
              r.type === mockRes.type &&
              r.title === mockRes.title &&
              (r.position === rIdx ||
                r.externalUrl ===
                  (mockRes.type === "link" ? mockRes.url : null))
          );

          if (alreadyExists) continue;

          const [insertedResource] = await db
            .insert(lessonResources)
            .values({
              lessonId: lessonRow.id,
              type: mockRes.type,
              title: mockRes.title,
              filePath:
                mockRes.type === "file"
                  ? `/private/attachments/${mockCourse.slug}/${mockRes.title}`
                  : null,
              externalUrl: mockRes.type === "link" ? mockRes.url : null,
              position: rIdx,
            })
            .returning();

          if (insertedResource) {
            existingResources.push(insertedResource);
            addedResources += 1;
          }
        }
      }
    }

    if (addedSections > 0 || addedLessons > 0 || addedResources > 0) {
      console.log(
        `  • Synced ${mockCourse.slug}: +${addedSections} sections, +${addedLessons} lessons, +${addedResources} resources`
      );
    } else {
      console.log(`  • Course already complete: ${mockCourse.slug}`);
    }
  }

  // 2. Seed sample students & entitlements (idempotent)
  for (const student of MOCK_STUDENTS) {
    await db
      .insert(userProfiles)
      .values({
        id: student.id,
        email: student.email,
        displayName: student.name,
        avatarUrl: student.avatar,
        role: "student",
        polarCustomerId:
          student.polarCustomerId === "cus_polar_none"
            ? null
            : student.polarCustomerId,
      })
      .onConflictDoNothing({ target: userProfiles.id });

    if (student.tier === "lifetime") {
      await db
        .insert(entitlements)
        .values({
          userId: student.id,
          type: "lifetime",
          status: "active",
          polarOrderId: `ord_seed_lifetime_${student.id}`,
          polarProductId: "prod_polar_lifetime",
          polarCustomerId: student.polarCustomerId,
          amountCents: 25000,
        })
        .onConflictDoNothing({ target: entitlements.polarOrderId });
    } else if (student.tier === "monthly") {
      const periodEnd = new Date();
      periodEnd.setDate(periodEnd.getDate() + 21);
      await db
        .insert(entitlements)
        .values({
          userId: student.id,
          type: "monthly",
          status:
            student.subscriptionStatus === "canceled_at_period_end"
              ? "canceled_at_period_end"
              : "active",
          polarSubscriptionId: `sub_seed_monthly_${student.id}`,
          polarProductId: "prod_polar_monthly",
          polarCustomerId: student.polarCustomerId,
          amountCents: 5000,
          currentPeriodEnd: periodEnd,
        })
        .onConflictDoNothing({ target: entitlements.polarSubscriptionId });
    } else if (student.tier === "single") {
      for (const courseSlug of student.ownedCourseSlugs) {
        const cId = slugToCourseId.get(courseSlug);
        if (!cId) continue;
        await db
          .insert(entitlements)
          .values({
            userId: student.id,
            type: "course",
            courseId: cId,
            status: "active",
            polarOrderId: `ord_seed_${student.id}_${courseSlug}`,
            polarProductId: `prod_polar_${courseSlug}`,
            polarCustomerId: student.polarCustomerId,
            amountCents: 2500,
          })
          .onConflictDoNothing({ target: entitlements.polarOrderId });
      }
    }
  }

  console.log("Seed complete.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
