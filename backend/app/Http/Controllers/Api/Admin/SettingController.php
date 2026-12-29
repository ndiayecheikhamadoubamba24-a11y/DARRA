<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SettingController extends Controller
{
    public function index()
    {
        return [
            ...collect(Setting::allValues())->only([...Setting::PUBLIC_KEYS, ...Setting::PRIVATE_KEYS, ...Setting::spanishKeys()])->all(),
            ...collect(Setting::publicValues())->filter(fn ($v, $k) => str_ends_with($k, '_url'))->all(),
        ];
    }

    /** Logo, image de bannière de l'accueil, image de la page « Qui sommes-nous ». */
    public function images(Request $request)
    {
        $rules = [];
        foreach (array_keys(Setting::IMAGE_KEYS) as $k) {
            $rules[$k] = ['nullable', 'image', 'max:8192'];
            $rules['remove_'.$k] = ['sometimes', 'boolean'];
        }
        $request->validate($rules);

        $changed = [];
        foreach (Setting::IMAGE_KEYS as $k => $dir) {
            $old = Setting::get($k.'_path');
            if ($request->hasFile($k) || $request->boolean('remove_'.$k)) {
                if ($old) {
                    Storage::disk('public')->delete($old);
                }
                Setting::put([$k.'_path' => $request->hasFile($k) ? $request->file($k)->store($dir, 'public') : null]);
                $changed[] = $k;
            }
        }
        if ($changed) {
            AuditLog::record('parametres', 'Setting', ['images' => $changed]);
        }

        return $this->index();
    }

    public function update(Request $request)
    {
        $rules = collect([...Setting::PUBLIC_KEYS, ...Setting::PRIVATE_KEYS, ...Setting::spanishKeys()])
            ->mapWithKeys(fn ($k) => [$k => ['nullable', 'string', 'max:10000']])->all();
        $rules['monthly_fee'] = ['nullable', 'numeric', 'min:0', 'max:100000'];
        $rules['currency'] = ['nullable', 'string', 'max:6'];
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
