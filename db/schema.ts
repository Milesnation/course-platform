import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ============================================================================
// ENUMS
// ============================================================================

export const userRoleEnum = pgEnum("user_role", ["student", "admin"]);

export const courseStatusEnum = pgEnum("course_status", [
  "draft",
  "published",
  "archived",
]);

export const videoStatusEnum = pgEnum("video_status", [
  "none",
  "processing",
  "ready",
  "failed",
]);

export const resourceTypeEnum = pgEnum("resource_type", ["file", "link"]);

export const entitlementTypeEnum = pgEnum("entitlement_type", [
  "course",
  "monthly",
  "lifetime",
]);

export const entitlementStatusEnum = pgEnum("entitlement_status", [
  "active",
  "canceled_at_period_end",
  "revoked",
  "refunded",
]);

export const webhookEventStatusEnum = pgEnum("webhook_event_status", [
  "processing",
  "processed",
  "failed",
]);

// ============================================================================
// TABLES
// ============================================================================

/**
 * Application user profile linked by ID to Neon Auth (`neon_auth.user.id`).
 * Kept in `public` so Drizzle migrations never touch Neon's managed auth schema.
 */
export const userProfiles = pgTable(
  "user_profiles",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    role: userRoleEnum("role").notNull().default("student"),
    polarCustomerId: text("polar_customer_id"),
    preferredTopics: text("preferred_topics")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("user_profiles_email_idx").on(table.email),
    uniqueIndex("user_profiles_polar_customer_id_uidx").on(
      table.polarCustomerId
    ),
  ]
);

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    description: text("description").notNull(),
    level: text("level").notNull().default("Intermediate"),
    thumbnailPath: text("thumbnail_path"),
    previewVideoPath: text("preview_video_path"),
    previewVideoStatus: videoStatusEnum("preview_video_status")
      .notNull()
      .default("none"),
    priceCents: integer("price_cents").notNull().default(2500),
    polarProductId: text("polar_product_id"),
    status: courseStatusEnum("status").notNull().default("draft"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("courses_slug_uidx").on(table.slug),
    uniqueIndex("courses_polar_product_id_uidx").on(table.polarProductId),
    index("courses_status_sort_idx").on(table.status, table.sortOrder),
  ]
);

export const sections = pgTable(
  "sections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sections_course_position_idx").on(table.courseId, table.position)]
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    markdownContent: text("markdown_content"),
    videoPath: text("video_path"),
    videoDurationSeconds: integer("video_duration_seconds"),
    videoStatus: videoStatusEnum("video_status").notNull().default("none"),
    isFreePreview: boolean("is_free_preview").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("lessons_course_slug_uidx").on(table.courseId, table.slug),
    index("lessons_section_position_idx").on(table.sectionId, table.position),
  ]
);

export const lessonResources = pgTable(
  "lesson_resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    type: resourceTypeEnum("type").notNull(),
    title: text("title").notNull(),
    filePath: text("file_path"),
    fileSizeBytes: integer("file_size_bytes"),
    mimeType: text("mime_type"),
    externalUrl: text("external_url"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("lesson_resources_lesson_pos_idx").on(table.lessonId, table.position),
  ]
);

/**
 * Polar webhook-backed entitlements.
 * - `userId` uses ON DELETE SET NULL so self-serve account deletion preserves
 *   anonymized accounting/audit records.
 * - `courseId` uses ON DELETE RESTRICT so courses with orders cannot be hard-deleted.
 */
export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").references(() => userProfiles.id, {
      onDelete: "set null",
    }),
    type: entitlementTypeEnum("type").notNull(),
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "restrict",
    }),
    status: entitlementStatusEnum("status").notNull(),
    polarOrderId: text("polar_order_id"),
    polarSubscriptionId: text("polar_subscription_id"),
    polarProductId: text("polar_product_id").notNull(),
    polarCustomerId: text("polar_customer_id"),
    amountCents: integer("amount_cents"),
    refundedCents: integer("refunded_cents").notNull().default(0),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("entitlements_polar_order_id_uidx").on(table.polarOrderId),
    uniqueIndex("entitlements_polar_subscription_id_uidx").on(
      table.polarSubscriptionId
    ),
    index("entitlements_user_idx").on(table.userId),
    index("entitlements_course_idx").on(table.courseId),
    index("entitlements_polar_customer_idx").on(table.polarCustomerId),
  ]
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    watchedSeconds: integer("watched_seconds").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    lastWatchedAt: timestamp("last_watched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.lessonId] }),
    index("lesson_progress_user_course_idx").on(table.userId, table.courseId),
    index("lesson_progress_user_recent_idx").on(
      table.userId,
      table.lastWatchedAt
    ),
  ]
);

export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  status: webhookEventStatusEnum("status").notNull().default("processing"),
  payloadHash: text("payload_hash"),
  errorMessage: text("error_message"),
  receivedAt: timestamp("received_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const userProfilesRelations = relations(userProfiles, ({ many }) => ({
  entitlements: many(entitlements),
  lessonProgress: many(lessonProgress),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  sections: many(sections),
  lessons: many(lessons),
  entitlements: many(entitlements),
}));

export const sectionsRelations = relations(sections, ({ one, many }) => ({
  course: one(courses, {
    fields: [sections.courseId],
    references: [courses.id],
  }),
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  course: one(courses, {
    fields: [lessons.courseId],
    references: [courses.id],
  }),
  section: one(sections, {
    fields: [lessons.sectionId],
    references: [sections.id],
  }),
  resources: many(lessonResources),
  progress: many(lessonProgress),
}));

export const lessonResourcesRelations = relations(
  lessonResources,
  ({ one }) => ({
    lesson: one(lessons, {
      fields: [lessonResources.lessonId],
      references: [lessons.id],
    }),
  })
);

export const entitlementsRelations = relations(entitlements, ({ one }) => ({
  user: one(userProfiles, {
    fields: [entitlements.userId],
    references: [userProfiles.id],
  }),
  course: one(courses, {
    fields: [entitlements.courseId],
    references: [courses.id],
  }),
}));

export const lessonProgressRelations = relations(lessonProgress, ({ one }) => ({
  user: one(userProfiles, {
    fields: [lessonProgress.userId],
    references: [userProfiles.id],
  }),
  lesson: one(lessons, {
    fields: [lessonProgress.lessonId],
    references: [lessons.id],
  }),
  course: one(courses, {
    fields: [lessonProgress.courseId],
    references: [courses.id],
  }),
}));

// ============================================================================
// TYPES
// ============================================================================

export type UserProfile = typeof userProfiles.$inferSelect;
export type CourseRow = typeof courses.$inferSelect;
export type SectionRow = typeof sections.$inferSelect;
export type LessonRow = typeof lessons.$inferSelect;
export type LessonResourceRow = typeof lessonResources.$inferSelect;
export type EntitlementRow = typeof entitlements.$inferSelect;
export type LessonProgressRow = typeof lessonProgress.$inferSelect;
export type WebhookEventRow = typeof webhookEvents.$inferSelect;
