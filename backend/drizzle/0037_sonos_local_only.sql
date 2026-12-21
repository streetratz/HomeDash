-- Custom SQL migration file, put your code below! --
-- 079 (#71): Sonos cloud mode is removed; HomeDash controls Sonos over the LAN only.
-- Drop the cloud/local mode switch, the Sonos OAuth client credentials and any
-- connected Sonos OAuth accounts. Local data such as `account_labels` is kept.
DELETE FROM `integration_configs` WHERE `provider` = 'sonos_mode';
--> statement-breakpoint
DELETE FROM `integration_configs`
WHERE `provider` = 'sonos' AND `key` IN ('clientId', 'clientSecret', 'redirectUri');
--> statement-breakpoint
DELETE FROM `oauth_accounts` WHERE `provider` = 'sonos';
