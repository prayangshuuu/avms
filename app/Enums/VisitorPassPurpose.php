<?php

namespace App\Enums;

enum VisitorPassPurpose: string
{
    case Guest = 'guest';
    case Delivery = 'delivery';
    case Service = 'service';
    case Other = 'other';
}
