import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Change } from "@/application/change";
import type { SpecialDay, Week } from "@/domain/schedule";

const instant = (name: string) => timestamp(name, { withTimezone: true });

export const role = pgEnum("role", ["user", "admin"]);
export const leave = pgEnum("leave", ["full", "first", "second"]);

/* Tables of Better Auth. The last five columns of user are ours. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
  username: text("username").notNull().unique(),
  displayUsername: text("display_username"),
  role: role("role").notNull().default("user"),
  isActive: boolean("is_active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  isSetUp: boolean("is_set_up").notNull().default(false),
  timeZone: text("time_zone").notNull(),
  joined: date("joined", { mode: "string" }).notNull(),
});

const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** When someone could not log in. Nobody waits for punches on these days. The last one can still be open. */
export const disabledPeriod = pgTable(
  "disabled_period",
  {
    userId: ownerId(),
    from: instant("from_time").notNull(),
    until: instant("until_time"),
  },
  (table) => [primaryKey({ columns: [table.userId, table.from] })],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: ownerId(),
    expiresAt: instant("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (table) => [index("session_user").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: ownerId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: instant("access_token_expires_at"),
    refreshTokenExpiresAt: instant("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (table) => [index("account_user").on(table.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: instant("expires_at").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
});

/** Only a hash. The code itself is shown once and never stored. */
export const recoveryCode = pgTable("recovery_code", {
  userId: ownerId().primaryKey(),
  hash: text("hash").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
});

/** Counts tries of a login, a sign-up or a recovery. */
export const attempt = pgTable("attempt", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  startedAt: instant("started_at").notNull(),
});

/* Attendance */
export const shiftVersion = pgTable(
  "shift_version",
  {
    userId: ownerId(),
    from: date("from_date", { mode: "string" }).notNull(),
    week: jsonb("week").$type<Week>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.from] })],
);

export const limitVersion = pgTable(
  "limit_version",
  {
    userId: ownerId(),
    from: text("from_month").notNull(),
    minutes: integer("minutes").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.from] })],
);

export const specialDay = pgTable(
  "special_day",
  {
    userId: ownerId(),
    date: date("date", { mode: "string" }).notNull(),
    day: jsonb("day").$type<SpecialDay>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

/** One row for each work date. Punches are instants in UTC. */
export const attendance = pgTable(
  "attendance",
  {
    userId: ownerId(),
    date: date("date", { mode: "string" }).notNull(),
    punchIn: instant("punch_in"),
    punchOut: instant("punch_out"),
    leave: leave("leave"),
    edited: date("edited", { mode: "string" }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.date] }),
    index("attendance_date").on(table.date),
  ],
);

/** The change that would take back the last one of a user. It is used by Undo. */
export const lastChange = pgTable("last_change", {
  userId: ownerId().primaryKey(),
  changeId: text("change_id").notNull(),
  reverse: jsonb("reverse").$type<Change>().notNull(),
  at: instant("at").notNull(),
});

/* Admin */
export const inviteCode = pgTable("invite_code", {
  /** Always 1: there is one code at a time. */
  id: integer("id").primaryKey().default(1),
  code: text("code").notNull(),
  changedAt: instant("changed_at").notNull().defaultNow(),
});

/** Who did what and when. The username stays as text, because the account can be deleted. */
export const adminLog = pgTable("admin_log", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  adminId: text("admin_id").notNull(),
  action: text("action").notNull(),
  username: text("username"),
  at: instant("at").notNull().defaultNow(),
});
