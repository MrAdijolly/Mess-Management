CREATE TABLE `dishes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(180) NOT NULL,
	`name` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`malayalamName` varchar(180),
	`malayalamDescription` text,
	`imageUrl` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dishes_id` PRIMARY KEY(`id`),
	CONSTRAINT `dishes_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `meal_dishes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mealId` int NOT NULL,
	`dishId` int NOT NULL,
	`displayName` varchar(220) NOT NULL,
	`sortOrder` int NOT NULL,
	CONSTRAINT `meal_dishes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `meals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`menuPlanId` int NOT NULL,
	`mealType` enum('Breakfast','Lunch','Evening tea','Dinner') NOT NULL,
	`label` varchar(80) NOT NULL,
	`timeStart` varchar(16) NOT NULL,
	`timeEnd` varchar(16) NOT NULL,
	`sortOrder` int NOT NULL,
	CONSTRAINT `meals_id` PRIMARY KEY(`id`),
	CONSTRAINT `meals_plan_meal_unique` UNIQUE(`menuPlanId`,`mealType`)
);
--> statement-breakpoint
CREATE TABLE `menu_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`dateKey` varchar(10) NOT NULL,
	`timezone` varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
	`status` enum('draft','published') NOT NULL DEFAULT 'published',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `menu_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `menu_plans_date_key_unique` UNIQUE(`dateKey`)
);
--> statement-breakpoint
CREATE TABLE `recipe_ingredients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipeId` int NOT NULL,
	`name` varchar(180) NOT NULL,
	`malayalamName` varchar(180),
	`amount` double NOT NULL,
	`unit` varchar(40) NOT NULL,
	`note` varchar(180),
	`optional` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL,
	CONSTRAINT `recipe_ingredients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recipe_steps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipeId` int NOT NULL,
	`stepText` text NOT NULL,
	`malayalamStep` text,
	`sortOrder` int NOT NULL,
	CONSTRAINT `recipe_steps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`dishId` int NOT NULL,
	`basePer` int NOT NULL DEFAULT 1,
	`description` text NOT NULL,
	`malayalamDescription` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recipes_id` PRIMARY KEY(`id`),
	CONSTRAINT `recipes_dish_unique` UNIQUE(`dishId`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE INDEX `meal_dishes_meal_index` ON `meal_dishes` (`mealId`);--> statement-breakpoint
CREATE INDEX `recipe_ingredients_recipe_index` ON `recipe_ingredients` (`recipeId`);--> statement-breakpoint
CREATE INDEX `recipe_steps_recipe_index` ON `recipe_steps` (`recipeId`);