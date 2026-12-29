CREATE TABLE `catalyst_campaigns` (
	`owner` text NOT NULL,
	`campaign` text NOT NULL,
	`revision` integer NOT NULL,
	`updated` text NOT NULL,
	`payload` text NOT NULL,
	PRIMARY KEY(`owner`, `campaign`)
);
