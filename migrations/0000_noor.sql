CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `availability` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`day_of_week` integer NOT NULL,
	`start_min` integer NOT NULL,
	`end_min` integer NOT NULL,
	`is_open` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `availability_teacher_day_idx` ON `availability` (`teacher_id`,`day_of_week`);--> statement-breakpoint
CREATE TABLE `contact_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`message` text NOT NULL,
	`idempotency_key` text,
	`idempotency_fingerprint` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `contact_idempotency_idx` ON `contact_messages` (`email`,`idempotency_key`) WHERE `idempotency_key` IS NOT NULL;--> statement-breakpoint
CREATE TABLE `lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`reference_code` text NOT NULL,
	`teacher_id` text NOT NULL,
	`student_user_id` text,
	`student_name` text NOT NULL,
	`student_email` text NOT NULL,
	`student_phone` text DEFAULT '' NOT NULL,
	`track` text NOT NULL,
	`mode` text DEFAULT 'individual' NOT NULL,
	`is_trial` integer DEFAULT false NOT NULL,
	`package_id` text,
	`subscription_id` text,
	`starts_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`timezone` text DEFAULT 'Africa/Cairo' NOT NULL,
	`status` text DEFAULT 'booked' NOT NULL,
	`meeting_link` text DEFAULT '' NOT NULL,
	`capacity` integer DEFAULT 1 NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`idempotency_key` text,
	`idempotency_fingerprint` text,
	`availability_version` integer,
	`cancel_token` text,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_reference_code_unique` ON `lessons` (`reference_code`);--> statement-breakpoint
CREATE INDEX `lessons_teacher_start_idx` ON `lessons` (`teacher_id`,`starts_at`);--> statement-breakpoint
CREATE INDEX `lessons_student_idx` ON `lessons` (`student_user_id`,`starts_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_reference_idx` ON `lessons` (`reference_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `lessons_idempotency_idx` ON `lessons` (`student_email`,`idempotency_key`) WHERE `idempotency_key` IS NOT NULL;--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`lesson_id` text,
	`channel` text DEFAULT 'whatsapp' NOT NULL,
	`recipient` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'simulated' NOT NULL,
	`scheduled_for` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `packages` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`mode` text DEFAULT 'individual' NOT NULL,
	`sessions` integer NOT NULL,
	`duration_min` integer DEFAULT 45 NOT NULL,
	`price_usd` real NOT NULL,
	`price_egp` real DEFAULT 0 NOT NULL,
	`popular` integer DEFAULT false NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `packages_slug_unique` ON `packages` (`slug`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`role` text DEFAULT 'student' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`timezone` text DEFAULT 'Africa/Cairo' NOT NULL,
	`locale` text DEFAULT 'ar' NOT NULL,
	`track` text DEFAULT 'hifz' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_user_id_unique` ON `profiles` (`user_id`);--> statement-breakpoint
CREATE TABLE `progress` (
	`id` text PRIMARY KEY NOT NULL,
	`student_user_id` text NOT NULL,
	`surah_number` integer NOT NULL,
	`surah_ar` text NOT NULL,
	`surah_en` text NOT NULL,
	`ayahs_total` integer NOT NULL,
	`ayahs_done` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`student_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `progress_student_surah_idx` ON `progress` (`student_user_id`,`surah_number`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`student_user_id` text,
	`student_name` text NOT NULL,
	`student_email` text NOT NULL,
	`package_id` text NOT NULL,
	`total_sessions` integer NOT NULL,
	`used_sessions` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`idempotency_key` text,
	`debit_token` text,
	`refund_token` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`student_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `subs_student_idx` ON `subscriptions` (`student_user_id`);--> statement-breakpoint
CREATE INDEX `subs_email_idx` ON `subscriptions` (`student_email`);--> statement-breakpoint
CREATE UNIQUE INDEX `subs_idempotency_idx` ON `subscriptions` (`student_email`,`package_id`,`idempotency_key`) WHERE `idempotency_key` IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `subs_one_active_user_idx` ON `subscriptions` (`student_user_id`,`package_id`) WHERE `status` = 'active' AND `student_user_id` IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `subs_one_active_email_idx` ON `subscriptions` (`student_email`,`package_id`) WHERE `status` = 'active' AND `student_user_id` IS NULL;--> statement-breakpoint
CREATE TABLE `teachers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`slug` text NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`title_ar` text DEFAULT '' NOT NULL,
	`title_en` text DEFAULT '' NOT NULL,
	`bio_ar` text DEFAULT '' NOT NULL,
	`bio_en` text DEFAULT '' NOT NULL,
	`tracks` text DEFAULT '[]' NOT NULL,
	`languages` text DEFAULT '[]' NOT NULL,
	`rating` real DEFAULT 5 NOT NULL,
	`reviews_count` integer DEFAULT 0 NOT NULL,
	`years_exp` integer DEFAULT 1 NOT NULL,
	`students_count` integer DEFAULT 0 NOT NULL,
	`timezone` text DEFAULT 'Africa/Cairo' NOT NULL,
	`color` text DEFAULT '#0f766e' NOT NULL,
	`availability_version` integer DEFAULT 0 NOT NULL,
	`availability_ar` text DEFAULT '' NOT NULL,
	`availability_en` text DEFAULT '' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teachers_slug_unique` ON `teachers` (`slug`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer,
	`updated_at` integer
);

--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`window_start` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bootstrap_state` (
	`id` integer PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`claimed_at` integer DEFAULT 0 NOT NULL,
	`completed_at` integer,
	`claim_token` text
);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS lessons_booking_guard_insert_v1
	BEFORE INSERT ON lessons
	WHEN NEW.status = 'booked'
	BEGIN
		SELECT RAISE(ABORT, 'slot_taken') WHERE EXISTS (
		SELECT 1 FROM lessons l
		WHERE l.teacher_id = NEW.teacher_id
			AND l.id <> NEW.id
			AND l.status <> 'cancelled'
			AND l.starts_at < NEW.ends_at
			AND NEW.starts_at < l.ends_at
			AND (NEW.mode = 'individual' OR l.mode = 'individual' OR l.track <> NEW.track)
	);
		SELECT RAISE(ABORT, 'group_full')
			WHERE NEW.mode = 'group' AND (
	SELECT COUNT(*) FROM lessons l
	WHERE l.teacher_id = NEW.teacher_id
		AND l.id <> NEW.id
		AND l.status <> 'cancelled'
		AND l.starts_at < NEW.ends_at
		AND NEW.starts_at < l.ends_at
		AND l.mode = 'group'
		AND l.track = NEW.track
) >= NEW.capacity;
		SELECT RAISE(ABORT, 'availability_changed')
			WHERE NEW.availability_version IS NOT NULL AND NOT EXISTS (
				SELECT 1 FROM teachers t
				WHERE t.id = NEW.teacher_id AND t.active = 1
					AND t.availability_version = NEW.availability_version
			);
		SELECT RAISE(ABORT, 'balance_unavailable')
			WHERE NEW.subscription_id IS NOT NULL
				AND NEW.idempotency_key IS NOT NULL
				AND NOT EXISTS (
					SELECT 1 FROM subscriptions sub
					WHERE sub.id = NEW.subscription_id
						AND sub.debit_token = NEW.idempotency_key
				);
	END;

--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS lessons_booking_guard_update_v1
	BEFORE UPDATE OF teacher_id, starts_at, ends_at, mode, track, status, availability_version
	ON lessons
	WHEN NEW.status = 'booked' AND (
		OLD.status <> 'booked'
		OR OLD.starts_at <> NEW.starts_at
		OR OLD.ends_at <> NEW.ends_at
		OR OLD.mode <> NEW.mode
		OR OLD.track <> NEW.track
	)
	BEGIN
		SELECT RAISE(ABORT, 'slot_taken') WHERE EXISTS (
		SELECT 1 FROM lessons l
		WHERE l.teacher_id = NEW.teacher_id
			AND l.id <> NEW.id
			AND l.status <> 'cancelled'
			AND l.starts_at < NEW.ends_at
			AND NEW.starts_at < l.ends_at
			AND (NEW.mode = 'individual' OR l.mode = 'individual' OR l.track <> NEW.track)
	);
		SELECT RAISE(ABORT, 'group_full')
			WHERE NEW.mode = 'group' AND (
	SELECT COUNT(*) FROM lessons l
	WHERE l.teacher_id = NEW.teacher_id
		AND l.id <> NEW.id
		AND l.status <> 'cancelled'
		AND l.starts_at < NEW.ends_at
		AND NEW.starts_at < l.ends_at
		AND l.mode = 'group'
		AND l.track = NEW.track
) >= NEW.capacity;
		SELECT RAISE(ABORT, 'availability_changed')
			WHERE NEW.availability_version IS NOT NULL
				AND (OLD.availability_version IS NULL
					OR NEW.availability_version <> OLD.availability_version)
				AND NOT EXISTS (
					SELECT 1 FROM teachers t
					WHERE t.id = NEW.teacher_id AND t.active = 1
						AND t.availability_version = NEW.availability_version
				);
	END;
