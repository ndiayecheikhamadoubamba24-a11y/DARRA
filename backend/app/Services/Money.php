<?php

namespace App\Services;

use App\Models\Setting;

class Money
{
    public static function currency(): string
    {
        return Setting::get('currency') ?: 'FCFA';
    }

    /** Le franc CFA n'a pas de centimes : 5 000 FCFA. Les autres devises gardent 2 décimales si besoin. */
    public static function format(float $amount): string
    {
        $currency = self::currency();
        $decimals = (strtoupper($currency) === 'FCFA' || strtoupper($currency) === 'XOF' || fmod($amount, 1.0) == 0.0) ? 0 : 2;

        return number_format($amount, $decimals, ',', "\u{202F}").' '.$currency;
    }
}
