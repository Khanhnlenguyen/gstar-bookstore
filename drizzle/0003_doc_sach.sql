CREATE TABLE "daily_books" (
	"day" date PRIMARY KEY NOT NULL,
	"book_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_guesses" (
	"day" date NOT NULL,
	"player" text NOT NULL,
	"user_id" integer,
	"guesses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"won" boolean DEFAULT false NOT NULL,
	CONSTRAINT "daily_guesses_day_player_pk" PRIMARY KEY("day","player")
);
--> statement-breakpoint
CREATE TABLE "readings" (
	"user_id" integer NOT NULL,
	"book_id" integer NOT NULL,
	"status" text NOT NULL,
	"page" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "readings_user_id_book_id_pk" PRIMARY KEY("user_id","book_id"),
	CONSTRAINT "readings_page_ok" CHECK ("readings"."page" >= 0)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reading_goal" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_books" ADD CONSTRAINT "daily_books_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_guesses" ADD CONSTRAINT "daily_guesses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "readings" ADD CONSTRAINT "readings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "readings" ADD CONSTRAINT "readings_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "daily_guesses_user_idx" ON "daily_guesses" USING btree ("user_id");