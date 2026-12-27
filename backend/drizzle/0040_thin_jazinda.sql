ALTER TABLE `oauth_accounts` ADD `granted_scopes` text;--> statement-breakpoint
ALTER TABLE `oauth_accounts` ADD `device_grant` integer DEFAULT false NOT NULL;