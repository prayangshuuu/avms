<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visitor_passes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('unit_number', 32);
            $table->string('visitor_name', 120);
            $table->string('visitor_phone', 32)->nullable();
            $table->string('purpose', 32)->default('guest');
            $table->string('vehicle_plate', 32)->nullable();
            $table->string('notes', 500)->nullable();
            $table->string('entry_code', 12)->unique();
            $table->string('pass_token', 64)->unique();
            $table->string('status', 24)->default('expected');
            $table->timestamp('valid_from');
            $table->timestamp('valid_until');
            $table->timestamp('checked_in_at')->nullable();
            $table->timestamp('checked_out_at')->nullable();
            $table->foreignId('checked_in_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('checked_out_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'status', 'valid_from']);
            $table->index(['status', 'valid_from']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visitor_passes');
    }
};
