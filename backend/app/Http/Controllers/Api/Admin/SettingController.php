<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Setting;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function index()
    {
        return collect(Setting::allValues())->only([...Setting::PUBLIC_KEYS, ...Setting::PRIVATE_KEYS]);
    }

    public function update(Request $request)
    {
        $rules = collect([...Setting::PUBLIC_KEYS, ...Setting::PRIVATE_KEYS])
            ->mapWithKeys(fn ($k) => [$k => ['nullable', 'string', 'max:10000']])->all();
        $rules['monthly_fee'] = ['nullable', 'numeric', 'min:0', 'max:100000'];
        $rules['currency'] = ['nullable', 'string', 'max:5'];
        $rules['contact_email'] = ['nullable', 'email'];
        $rules['reminder_template'] = ['nullable', 'string', 'max:1000'];
        $rules['reminder_auto'] = ['nullable', 'in:0,1'];
        $rules['reminder_day'] = ['nullable', 'integer', 'min:1', 'max:28'];
        $rules['phone_country_code'] = ['nullable', 'regex:/^\d{1,4}$/'];

        $data = $request->validate($rules);
        Setting::put($data);
        AuditLog::record('parametres', 'Setting', ['clés' => array_keys($data)]);

        return $this->index();
    }
}
