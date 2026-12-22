<?php

use App\Pcns\Events;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * PCNS project-side tables + permission/rule seed.
 *
 * MySQL: `json` (no jsonb). The permission seed is idempotent and inspects the
 * permissions table before writing timestamps. Default rules are seeded for
 * every event in the catalog, all DISABLED, with bn + en templates.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pcns_rules', function (Blueprint $t) {
            $t->id();
            $t->string('event_key');
            $t->bigInteger('company_id')->nullable();
            $t->bigInteger('sector_id')->nullable();
            $t->string('priority');
            $t->integer('cooldown')->default(0);
            $t->integer('reminder_minutes')->default(0);
            $t->integer('escalate_minutes')->default(0);
            $t->json('conditions_json');
            $t->json('channels');
            $t->boolean('enabled')->default(true);
            $t->integer('version')->default(1);
            $t->bigInteger('changed_by')->nullable();
            $t->timestamps();
            $t->index(['event_key', 'enabled']);
        });
        Schema::create('pcns_rule_recipients', function (Blueprint $t) {
            $t->id();
            $t->foreignId('rule_id')->constrained('pcns_rules')->cascadeOnDelete();
            $t->string('kind');
            $t->bigInteger('ref')->nullable();
        });
        Schema::create('pcns_rule_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('rule_id')->constrained('pcns_rules')->cascadeOnDelete();
            $t->string('locale', 2);
            $t->string('title');
            $t->text('body');
            $t->string('route_key');
            $t->unique(['rule_id', 'locale']);
        });
        Schema::create('pcns_rule_audit', function (Blueprint $t) {
            $t->id();
            $t->bigInteger('rule_id');
            $t->bigInteger('changed_by');
            $t->timestamp('changed_at');
            $t->integer('version');
            $t->json('diff');
        });
        Schema::create('pcns_dedupe', function (Blueprint $t) {
            $t->string('dedupe_key')->primary();
            $t->timestamp('created_at');
        });
        Schema::create('pcns_outbox', function (Blueprint $t) {
            $t->id();
            $t->uuid('event_uuid')->unique();
            $t->string('event_key');
            $t->text('payload');
            $t->string('status')->default('pending');
            $t->integer('attempts')->default(0);
            $t->timestamp('next_attempt_at')->nullable();
            $t->timestamp('locked_until')->nullable();
            $t->uuid('lease')->nullable();
            $t->timestamp('sent_at')->nullable();
            $t->string('last_error')->nullable();
            $t->timestamps();
            $t->index(['status', 'next_attempt_at']);
        });

        $this->seedPermissions();
        $this->seedDefaultRules();
    }

    public function down(): void
    {
        foreach (['outbox', 'dedupe', 'rule_audit', 'rule_messages', 'rule_recipients', 'rules'] as $name) {
            Schema::dropIfExists('pcns_'.$name);
        }
    }

    private function seedPermissions(): void
    {
        if (! Schema::hasTable('permissions')) {
            return;
        }
        $permissions = array_values(array_unique(array_merge(
            ['notification.manage'],
            array_map(fn ($def) => $def['permission'], array_values(Events::all())),
        )));
        $columns = Schema::getColumnListing('permissions');
        $now = now();
        foreach ($permissions as $permission) {
            if (DB::table('permissions')->where('name', $permission)->exists()) {
                continue;
            }
            $row = ['name' => $permission];
            if (in_array('created_at', $columns, true)) {
                $row['created_at'] = $now;
            }
            if (in_array('updated_at', $columns, true)) {
                $row['updated_at'] = $now;
            }
            DB::table('permissions')->insert($row);
        }
    }

    private function seedDefaultRules(): void
    {
        $now = now();
        foreach (Events::defaultRules() as $eventKey => $rule) {
            $def = Events::get($eventKey);
            if (! $def) {
                continue;
            }
            if (DB::table('pcns_rules')->where('event_key', $eventKey)->exists()) {
                continue;
            }
            $ruleId = DB::table('pcns_rules')->insertGetId([
                'event_key' => $eventKey,
                'priority' => $rule['priority'],
                'conditions_json' => '{}',
                'channels' => '["inbox"]',
                'enabled' => $rule['enabled'],
                'version' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            foreach ($rule['recipients'] as $recipient) {
                DB::table('pcns_rule_recipients')->insert([
                    'rule_id' => $ruleId,
                    'kind' => $recipient['kind'],
                    'ref' => $recipient['ref'] ?? null,
                ]);
            }
            foreach ($rule['messages'] as $locale => [$title, $body]) {
                DB::table('pcns_rule_messages')->insert([
                    'rule_id' => $ruleId,
                    'locale' => $locale,
                    'title' => $title,
                    'body' => $body,
                    'route_key' => $def['route_key'],
                ]);
            }
        }
    }
};
