<?php

namespace App\Enums;

enum VisitorPassStatus: string
{
    case Expected = 'expected';
    case CheckedIn = 'checked_in';
    case CheckedOut = 'checked_out';
    case Cancelled = 'cancelled';
    case Expired = 'expired';
}
