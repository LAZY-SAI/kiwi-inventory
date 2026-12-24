CREATE TABLE `daily_reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_date` text NOT NULL,
	`file_name` text NOT NULL,
	`item_count` integer NOT NULL,
	`received_packs` integer NOT NULL,
	`issued_packs` integer NOT NULL,
	`source` text NOT NULL,
	`generated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_reports_report_date_unique` ON `daily_reports` (`report_date`);