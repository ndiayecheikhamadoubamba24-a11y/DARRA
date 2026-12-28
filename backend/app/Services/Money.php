<?php

namespace App\Services;

use App\Models\Setting;

class Money
{
    public static function currency(): string
    {
        return Setting::get('currency') ?: '€';
    }

    /** Deux décimales si besoin (10 €, 12,50 €). Le franc CFA n'a pas de centimes : 5 000 FCFA. */
    public static function format(float $amount): string
    {
        $currency = self::currency();
        $decimals = (strtoupper($currency) === 'FCFA' || strtoupper($currency) === 'XOF' || fmod($amount, 1.0) == 0.0) ? 0 : 2;

        return number_format($amount, $decimals, ',', "\u{202F}").' '.$currency;
    }
}
