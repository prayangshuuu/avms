<?php

namespace App\Models;

use App\Enums\VisitorPassPurpose;
use App\Enums\VisitorPassStatus;
use Database\Factories\VisitorPassFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $unit_number
 * @property string $visitor_name
 * @property string|null $visitor_phone
 * @property VisitorPassPurpose $purpose
 * @property string|null $vehicle_plate
 * @property string|null $notes
 * @property string $entry_code
 * @property string $pass_token
 * @property VisitorPassStatus $status
 * @property Carbon $valid_from
 * @property Carbon $valid_until
 * @property Carbon|null $checked_in_at
 * @property Carbon|null $checked_out_at
 * @property int|null $checked_in_by
 * @property int|null $checked_out_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class VisitorPass extends Model
{
    /** @use HasFactory<VisitorPassFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'unit_number',
        'visitor_name',
        'visitor_phone',
        'purpose',
        'vehicle_plate',
        'notes',
        'entry_code',
        'pass_token',
        'status',
        'valid_from',
        'valid_until',
        'checked_in_at',
        'checked_out_at',
        'checked_in_by',
        'checked_out_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'purpose' => VisitorPassPurpose::class,
            'status' => VisitorPassStatus::class,
            'valid_from' => 'datetime',
            'valid_until' => 'datetime',
            'checked_in_at' => 'datetime',
            'checked_out_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function resident(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function checkedInBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'checked_in_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function checkedOutBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'checked_out_by');
    }

    public function effectiveStatus(): VisitorPassStatus
    {
        if ($this->status === VisitorPassStatus::Expected && $this->valid_until->isPast()) {
            return VisitorPassStatus::Expired;
        }

        return $this->status;
    }
}
