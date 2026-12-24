<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('domain_events', function (Blueprint $table): void {
            $table->id();
            $table->string('event_type', 64);
            $table->string('aggregate_type', 64);
            $table->string('aggregate_id', 64);
            $table->jsonb('payload');
            $table->timestamp('occurred_at');

            $table->index(['event_type', 'occurred_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('domain_events');
    }
};
