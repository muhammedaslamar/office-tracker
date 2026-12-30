CREATE TABLE "disabled_period" (
	"user_id" text NOT NULL,
	"from_time" timestamp with time zone NOT NULL,
	"until_time" timestamp with time zone,
	CONSTRAINT "disabled_period_user_id_from_time_pk" PRIMARY KEY("user_id","from_time")
);
--> statement-breakpoint
ALTER TABLE "disabled_period" ADD CONSTRAINT "disabled_period_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "disabled_period" ("user_id", "from_time") SELECT "id", "disabled_at" FROM "user" WHERE "disabled_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN "disabled_at";