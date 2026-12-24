<?php

namespace Tests\Feature;

use App\Models\VisitorPass;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seeder_is_idempotent_and_seeds_visitor_passes(): void
    {
        $this->seed(DemoSeeder::class);
        $this->assertSame(4, VisitorPass::query()->count());

        $this->seed(DemoSeeder::class);
        $this->assertSame(4, VisitorPass::query()->count());
    }
}
