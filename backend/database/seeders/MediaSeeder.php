<?php

namespace Database\Seeders;

use App\Models\Album;
use App\Models\Highlight;
use App\Models\Post;
use App\Models\Setting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Images de départ du site : image d'accueil, image de « Qui sommes-nous », premières publications et premier album photos.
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

    /** Sections de l'accueil : [image, surtitre, titre, texte, libellé du lien, lien] — modifiables dans l'administration. */
    private const HIGHLIGHTS = [
        ['01-grande-mosquee-touba.jpg', 'Touba, la ville sainte', 'La Grande Mosquée de Touba',
            "Ses minarets s'élèvent au cœur de Touba, la ville fondée par Cheikh Ahmadou Bamba. Chaque année, des millions de fidèles s'y retrouvent pour le Grand Magal.\n\nPour notre Daara, Touba reste le cœur battant de notre foi et la source de notre engagement.",
            'Nos activités', '/nos-activites'],
        ['02-portrait-en-blanc.jpg', 'Notre héritage', 'Une vie de foi et de travail',
            "L'enseignement de Cheikh Ahmadou Bamba place la foi, le travail bien fait et l'humilité au centre de la vie de chaque disciple.\n\nC'est cet héritage que le Daara fait vivre au quotidien, à Tenerife, en Espagne."],
        ['04-illustration-valeurs.jpg', 'Nos valeurs', 'Xam-xam, liggéey, ndigël',
            "Le savoir (xam-xam), le travail (liggéey) et le respect du ndigël guident notre chemin, avec le Coran, la Sunna et les khassaïdes.\n\nLa tarbiya, l'éducation spirituelle, nous accompagne de l'enfance à l'âge adulte.",
            'Qui sommes-nous', '/qui-sommes-nous'],
        ['06-manuscrit-khassida.jpg', 'Les khassaïdes', 'Des écrits qui nous guident',
            "Les khassaïdes sont des poèmes de louange et d'enseignement. Ils sont lus et chantés lors de nos rencontres, dans le recueillement et la ferveur.\n\nChaque séance est un moment de partage ouvert à toutes et à tous.",
            "Voir l'agenda", '/activites'],
        ['05-regard.jpg', 'Spiritualité', "Le regard tourné vers l'essentiel",
            "La patience, la sincérité et le recueillement sont au cœur de la voie mouride.\n\nAu Daara, nous prenons le temps de la prière, du dhikr et de la méditation, loin de l'agitation du quotidien."],
        ['03-deux-portraits.jpg', 'Transmission', 'De génération en génération',
            "Transmettre aux plus jeunes ce que nous avons reçu : l'apprentissage du Coran, le respect des aînés et le sens de l'effort.\n\nLe Daara accompagne les enfants et les jeunes avec patience et bienveillance."],
        ['07-guide-assis.jpg', 'Nos guides', 'Le respect et la fidélité',
            "Notre communauté avance dans la fidélité aux guides de la Mouridiyya et dans le respect de leurs recommandations.\n\nLeur exemple de sérénité et de générosité nous inspire chaque jour."],
        ['08-guide-souriant.jpg', 'Fraternité', 'Ensemble, dans la joie',
            "Le Daara, c'est avant tout une famille. Les rencontres, les journées de solidarité et les grandes célébrations nous rassemblent dans la joie.\n\nChacun y trouve sa place et y apporte sa part.",
            'Nos actualités', '/activites?type=actualite'],
        ['09-portrait-guide.jpg', 'Rejoignez-nous', 'Le Daara vous ouvre ses portes',
            "Vous souhaitez participer à nos activités, soutenir le Daara ou simplement en savoir plus ? Nous serons heureux de vous accueillir.\n\nÉcrivez-nous, nous vous répondrons rapidement.",
            'Nous contacter', '/contact'],
    ];

    /** Nos activités : [dessin, titre, phrase courte, texte, libellé du lien, lien] — modifiables dans l'administration. */
    private const ACTIVITIES = [
        ['coran', 'Enseignement coranique', 'Apprendre le Coran et ses valeurs',
            "L'apprentissage du Coran est au cœur du Daara. Les enfants comme les adultes avancent à leur rythme : lecture, mémorisation et compréhension.\n\nCet enseignement transmet aussi le respect, la patience et le goût de l'effort.",
            'Se renseigner', '/contact'],
        ['causerie', 'Causeries et conférences', "S'informer et échanger",
            "Les causeries réunissent la communauté autour d'un thème : la foi au quotidien, la famille, le travail, l'enseignement de Cheikh Ahmadou Bamba.\n\nChacun peut écouter, poser ses questions et partager son expérience.",
            "Voir l'agenda", '/activites'],
        ['social', 'Actions sociales', 'Solidarité et entraide',
            "Personne ne doit rester seul face aux difficultés. Le Daara encourage l'entraide entre ses membres et le soutien aux familles qui en ont besoin.",
            'Participer', '/contact'],
        ['jeunesse', 'Activités jeunesse', 'Former et accompagner',
            "Les jeunes sont l'avenir du Daara. Nous les accompagnons dans leur éducation, leur vie spirituelle et leur engagement au service des autres.",
            'Se renseigner', '/contact'],
    ];

    /** Photos des activités ; celles qui n'en ont pas gardent leur dessin. */
    private const ACTIVITY_PHOTOS = [
        'coran' => '17-coran-chapelet.jpg',
        'causerie' => '18-causerie.jpg',
        'social' => '19-actions-sociales.jpg',
    ];

    /** Premières publications : [image, titre, résumé, texte], de la plus récente à la plus ancienne. */
    private const POSTS = [
        ['10-mawahibou-nafih.jpg', 'Mawahibou Nafih, page après page',
            'Une page du recueil, ouverte en plein air.',
            "Les khassaïdes se lisent à la maison, au Daara ou dehors, dès qu'un moment se présente.\n\nPrendre une page, la lire lentement, puis y revenir : c'est ainsi que les mots s'installent dans le cœur."],
        ['13-sourire.jpg', 'La joie en partage',
            'Un sourire qui apaise et qui rassemble.',
            "Un visage souriant vaut parfois un long discours. Il rappelle que la foi se vit aussi dans la douceur et la bonne humeur.\n\nGardons cette joie dans nos familles, dans nos rencontres et dans tout ce que nous faisons ensemble."],
        ['12-astaghfiroulaha-bihi.jpg', 'Astaghfiroulaha bihi : demander pardon',
            'Un khassida, une tasse de café et un moment de recueillement.',
            "« Astaghfiroulaha » veut dire « je demande pardon à Dieu ». Ce khassida invite à revenir vers Lui avec sincérité.\n\nQuelques minutes de lecture suffisent pour commencer ou terminer la journée dans le calme."],
        ['11-poeme-calligraphie.jpg', 'La beauté des mots',
            'Un poème calligraphié, à lire et à contempler.',
            "L'écriture des khassaïdes est aussi un art. Les couleurs mettent certains mots en valeur et guident le lecteur.\n\nPrenez le temps de regarder chaque ligne avant de la lire."],
        ['14-astaghfiroulaha-bihi-livret.jpg', 'Le repentir, un chemin de chaque jour',
            'Le livret ouvert au début du khassida Astaghfiroulaha bihi.',
            "Demander pardon n'est pas réservé aux moments difficiles. C'est une habitude qui rend le cœur plus léger.\n\nLire seul est un bienfait. Lire ensemble crée aussi des liens."],
        ['15-lecture-en-voyage.jpg', 'Les khassaïdes en voyage',
            'Même en avion, le livre reste à portée de main.',
            "Où que l'on aille, on peut emporter un peu du Daara avec soi. Un livre suffit.\n\nLe temps du trajet devient alors un temps de lecture et de rappel."],
        ['16-lecture-et-cafe.jpg', 'Un moment de lecture au calme',
            'La lumière, un café et quelques pages.',
            "Il n'est pas nécessaire d'avoir beaucoup de temps pour lire. Un moment calme, choisi chaque jour, suffit pour avancer.\n\nEt vous, quel est votre moment préféré pour lire ?"],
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

        if (! Highlight::where('placement', 'activity')->exists()) {
            foreach (self::ACTIVITIES as $i => [$icon, $title, $short, $body, $label, $link]) {
                Highlight::create([
                    'placement' => 'activity', 'icon' => $icon, 'title' => $title, 'eyebrow' => $short, 'body' => $body,
                    'link_label' => $label, 'link_url' => $link, 'position' => $i + 1,
                ]);
            }
        }

        // Une seule fois : une photo retirée ou remplacée par un responsable n'est pas remise.
        if (! Setting::get('activity_photos_added')) {
            foreach (self::ACTIVITY_PHOTOS as $icon => $file) {
                Highlight::where('placement', 'activity')->where('icon', $icon)->whereNull('image_path')->first()
                    ?->update(['image_path' => $copy($file, 'highlights')]);
            }
            Setting::put(['activity_photos_added' => '1']);
        }

        if (! Highlight::where('placement', 'section')->exists()) {
            foreach (self::HIGHLIGHTS as $i => $h) {
                Highlight::create([
                    'eyebrow' => $h[1], 'title' => $h[2], 'body' => $h[3],
                    'link_label' => $h[4] ?? null, 'link_url' => $h[5] ?? null,
                    'image_path' => $copy($h[0], 'highlights'), 'position' => $i + 1,
                ]);
            }
        }

        // Le repère évite de recréer une publication supprimée par un responsable.
        if (! Setting::get('starter_posts_added')) {
            foreach (self::POSTS as $i => [$file, $title, $excerpt, $body]) {
                Post::firstOrCreate(['slug' => Str::slug($title)], [
                    'type' => 'actualite', 'title' => $title, 'excerpt' => $excerpt, 'body' => $body,
                    'cover_path' => $copy($file, 'posts'), 'published_at' => now()->subMinutes($i),
                ]);
            }
            Setting::put(['starter_posts_added' => '1']);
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
