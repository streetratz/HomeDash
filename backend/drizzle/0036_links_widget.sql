-- Custom SQL migration file, put your code below! --
-- 078 (#70): fold Links List and Single Link tiles into the Links widget
-- (app_shortcuts). Source row ids are reused so the migration is deterministic.
INSERT INTO `app_shortcuts` (`id`, `widget_instance_id`, `group_id`, `name`, `url`, `icon_key`, `ping_enabled`, `order_index`, `created_at`, `updated_at`)
SELECT l.`id`, l.`widget_instance_id`, NULL, l.`title`, l.`url`, l.`icon_key`, 0, l.`order_index`, w.`created_at`, w.`updated_at`
FROM `links_list_items` l
INNER JOIN `app_widget_instances` w ON w.`id` = l.`widget_instance_id`
WHERE w.`type` = 'links_list';
--> statement-breakpoint
DELETE FROM `links_list_items`
WHERE `widget_instance_id` IN (SELECT `id` FROM `app_widget_instances` WHERE `type` = 'links_list');
--> statement-breakpoint
UPDATE `app_widget_instances`
SET `type` = 'app_shortcuts',
  `config_json` = CASE
    WHEN json_valid(`config_json`) AND json_extract(`config_json`, '$.layout') = 'horizontal'
      THEN '{"preset":"grid","columns":4,"iconSize":"sm","showLabels":true,"subtitle":null,"background":null}'
    ELSE '{"preset":"list","columns":4,"iconSize":"md","showLabels":true,"subtitle":null,"background":null}'
  END,
  `public_visibility` = CASE WHEN `public_visibility` = 'hidden' THEN 'visible' ELSE `public_visibility` END
WHERE `type` = 'links_list';
--> statement-breakpoint
INSERT INTO `app_shortcuts` (`id`, `widget_instance_id`, `group_id`, `name`, `url`, `icon_key`, `ping_enabled`, `order_index`, `created_at`, `updated_at`)
SELECT s.`id`, s.`id`, NULL,
  CASE WHEN s.`label` <> '' THEN substr(s.`label`, 1, 100) ELSE substr(s.`url`, 1, 100) END,
  s.`url`,
  CASE WHEN length(s.`icon_key`) BETWEEN 1 AND 128 THEN s.`icon_key` ELSE NULL END,
  0, 0, s.`created_at`, s.`updated_at`
FROM (
  SELECT w.`id`, w.`created_at`, w.`updated_at`,
    trim(json_extract(w.`config_json`, '$.url')) AS `url`,
    CASE WHEN typeof(json_extract(w.`config_json`, '$.label')) = 'text'
      THEN trim(json_extract(w.`config_json`, '$.label')) ELSE '' END AS `label`,
    CASE WHEN typeof(json_extract(w.`config_json`, '$.iconKey')) = 'text'
      THEN trim(json_extract(w.`config_json`, '$.iconKey')) ELSE NULL END AS `icon_key`
  FROM `app_widget_instances` w
  WHERE w.`type` = 'single_link'
    AND json_valid(w.`config_json`)
    AND typeof(json_extract(w.`config_json`, '$.url')) = 'text'
) s
-- Same rules as ShortcutUrlSchema: no control characters, no script or data schemes.
WHERE length(s.`url`) BETWEEN 1 AND 2048
  AND NOT s.`url` GLOB ('*[' || char(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31) || ']*')
  AND replace(s.`url`, ' ', '') NOT LIKE 'javascript:%'
  AND replace(s.`url`, ' ', '') NOT LIKE 'data:%'
  AND replace(s.`url`, ' ', '') NOT LIKE 'vbscript:%';
--> statement-breakpoint
UPDATE `app_widget_instances`
SET `type` = 'app_shortcuts',
  `config_json` = CASE
    WHEN json_valid(`config_json`) THEN json_object(
      'preset', 'hero', 'columns', 4, 'iconSize', 'md', 'showLabels', json('true'),
      'subtitle', CASE
        WHEN typeof(json_extract(`config_json`, '$.subtitle')) = 'text'
          AND length(trim(json_extract(`config_json`, '$.subtitle'))) BETWEEN 1 AND 200
          THEN trim(json_extract(`config_json`, '$.subtitle'))
        ELSE NULL
      END,
      -- Same rule as the config schema: gradient-[a-z]+ or #[0-9a-fA-F]{3,8}.
      'background', CASE
        WHEN typeof(json_extract(`config_json`, '$.background')) = 'text' AND (
          (json_extract(`config_json`, '$.background') GLOB 'gradient-?*'
            AND NOT substr(json_extract(`config_json`, '$.background'), 10) GLOB '*[^a-z]*')
          OR (length(json_extract(`config_json`, '$.background')) BETWEEN 4 AND 9
            AND json_extract(`config_json`, '$.background') GLOB '#*'
            AND NOT substr(json_extract(`config_json`, '$.background'), 2) GLOB '*[^0-9a-fA-F]*')
        ) THEN json_extract(`config_json`, '$.background')
        ELSE NULL
      END
    )
    ELSE '{"preset":"hero","columns":4,"iconSize":"md","showLabels":true,"subtitle":null,"background":null}'
  END,
  `public_visibility` = CASE WHEN `public_visibility` = 'hidden' THEN 'visible' ELSE `public_visibility` END
WHERE `type` = 'single_link';
