<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\VisitorPass;

class VisitorPassPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, VisitorPass $visitorPass): bool
    {
        return $user->role === UserRole::Admin || $visitorPass->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function cancel(User $user, VisitorPass $visitorPass): bool
    {
        return $user->role === UserRole::Admin || $visitorPass->user_id === $user->id;
    }

    public function gateAction(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }
}
