<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Setting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Images de départ du site : image d'accueil, image de « Qui sommes-nous » et premier album photos.
 * Sans effet si l'album existe déjà ; les images restent modifiables depuis l'administration.
 */
class MediaSeeder extends Seeder
{
    private const ALBUM_SLUG = 'touba-et-nos-guides';

    /** fichier => légende (vide : à compléter depuis l'administration) */
    private const PHOTOS = [
        '01-grande-mosquee-touba.jpg' => 'Grande Mosquée de Touba',
        '02-portrait-en-blanc.jpg' => null,
        '03-deux-portraits.jpg' => null,
        '04-illustration-valeurs.jpg' => null,
        '05-regard.jpg' => null,
        '06-manuscrit-khassida.jpg' => 'Manuscrit de khassida',
        '07-guide-assis.jpg' => null,
        '08-guide-souriant.jpg' => null,
        '09-portrait-guide.jpg' => null,
    ];

    public function run(): void
    {
        $disk = Storage::disk('public');
        $copy = function (string $file, string $dir) use ($disk): string {
            $target = "$dir/$file";
            if (! $disk->exists($target)) {
                $disk->put($target, file_get_contents(__DIR__.'/media/'.$file));
            }

            return $target;
        };

        if (! Setting::get('hero_image_path')) {
            Setting::put(['hero_image_path' => $copy('01-grande-mosquee-touba.jpg', 'site')]);
        }
        if (! Setting::get('about_image_path')) {
            Setting::put(['about_image_path' => $copy('06-manuscrit-khassida.jpg', 'site')]);
        }

        if (Album::where('slug', self::ALBUM_SLUG)->exists()) {
            return;
        }
        $album = Album::create([
            'title' => 'Touba et nos guides',
            'slug' => self::ALBUM_SLUG,
            'description' => 'La Grande Mosquée de Touba, nos guides et notre héritage spirituel.',
            'event_date' => now()->toDateString(),
            'published_at' => now(),
        ]);
        $position = 0;
        foreach (self::PHOTOS as $file => $caption) {
            $album->photos()->create([
                'path' => $copy($file, "albums/{$album->id}"),
                'caption' => $caption,
                'position' => ++$position,
            ]);
        }
    }
}
