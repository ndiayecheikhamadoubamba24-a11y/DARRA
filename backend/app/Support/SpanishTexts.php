<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Traductions espagnoles des textes de départ du site.
 * Seul un texte français resté identique reçoit sa traduction, et une traduction déjà saisie n'est jamais remplacée.
 */
class SpanishTexts
{
    private const FIELDS = [
        'highlights' => ['eyebrow', 'title', 'body', 'link_label'],
        'posts' => ['title', 'excerpt', 'body', 'location'],
        'albums' => ['title', 'description'],
        'photos' => ['caption'],
        'membership_questions' => ['question'],
    ];

    public static function fill(): void
    {
        foreach (self::FIELDS as $table => $fields) {
            foreach (DB::table($table)->whereNull('es')->get() as $row) {
                $es = [];
                foreach ($fields as $field) {
                    if ($text = self::translate($row->$field)) {
                        $es[$field] = $text;
                    }
                }
                if ($table === 'membership_questions') {
                    $options = array_map(fn ($o) => self::translate($o), json_decode($row->options, true));
                    if (array_filter($options)) {
                        $es['options'] = $options;
                    }
                }
                if ($es) {
                    DB::table($table)->where('id', $row->id)->update(['es' => json_encode($es, JSON_UNESCAPED_UNICODE)]);
                }
            }
        }
        foreach (Setting::SPANISH_KEYS as $key) {
            $text = self::translate(DB::table('settings')->where('key', $key)->value('value'));
            if ($text && ! DB::table('settings')->where('key', $key.'_es')->exists()) {
                DB::table('settings')->insert(['key' => $key.'_es', 'value' => $text, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
        Cache::forget('settings');
    }

    private static function translate(?string $text): ?string
    {
        return self::TEXTS[str_replace("\r\n", "\n", trim((string) $text))] ?? null;
    }

    private const TEXTS = [
        // Paramètres
        'Daara Touba Tenerife' => 'Daara Touba Tenerife',
        'Tenerife, Espagne' => 'Tenerife, España',
        'Tenerife, Îles Canaries, Espagne' => 'Tenerife, Islas Canarias, España',
        'Apprendre • Partager • Bâtir ensemble' => 'Aprender • Compartir • Construir juntos',
        'Ensemble pour une communauté éduquée, unie et solidaire' => 'Juntos por una comunidad formada, unida y solidaria',
        'La connaissance est une lumière qui guide vers le bien.' => 'El conocimiento es una luz que guía hacia el bien.',
        "Une communauté unie autour de la foi, du savoir et de l'entraide, à Tenerife, en Espagne." => 'Una comunidad unida en torno a la fe, el saber y la ayuda mutua, en Tenerife, España.',
        "Le Daara Touba Tenerife rassemble à Tenerife, aux Îles Canaries, en Espagne, les fidèles de la communauté mouride autour de l'enseignement de Cheikh Ahmadou Bamba : la foi, le travail et la solidarité.\n\nNous nous retrouvons pour la lecture du Coran et des khassaïdes, l'éducation des enfants et l'entraide entre les membres." => "El Daara Touba Tenerife reúne en Tenerife, en las Islas Canarias (España), a los fieles de la comunidad muride en torno a la enseñanza de Cheikh Ahmadou Bamba: la fe, el trabajo y la solidaridad.\n\nNos reunimos para la lectura del Corán y de los khassaidas, la educación de los niños y la ayuda mutua entre los miembros.",
        "Foi et spiritualité\nTravail et dignité\nSolidarité et entraide\nTransmission du savoir" => "Fe y espiritualidad\nTrabajo y dignidad\nSolidaridad y ayuda mutua\nTransmisión del saber",
        'Réunir la communauté, transmettre les enseignements, organiser les activités religieuses et culturelles, et soutenir chacun de ses membres.' => 'Reunir a la comunidad, transmitir las enseñanzas, organizar las actividades religiosas y culturales, y apoyar a cada uno de sus miembros.',
        'Le Daara est animé par un bureau de responsables : un responsable principal, un trésorier chargé des cotisations et une équipe chargée de la communication.' => 'El Daara está dirigido por una junta de responsables: un responsable principal, un tesorero encargado de las cuotas y un equipo encargado de la comunicación.',

        // Nos activités
        'Apprendre le Coran et ses valeurs' => 'Aprender el Corán y sus valores',
        'Enseignement coranique' => 'Enseñanza coránica',
        "L'apprentissage du Coran est au cœur du Daara. Les enfants comme les adultes avancent à leur rythme : lecture, mémorisation et compréhension.\n\nCet enseignement transmet aussi le respect, la patience et le goût de l'effort." => "El aprendizaje del Corán está en el corazón del Daara. Tanto los niños como los adultos avanzan a su ritmo: lectura, memorización y comprensión.\n\nEsta enseñanza transmite también el respeto, la paciencia y el gusto por el esfuerzo.",
        "S'informer et échanger" => 'Informarse y dialogar',
        'Causeries et conférences' => 'Charlas y conferencias',
        "Les causeries réunissent la communauté autour d'un thème : la foi au quotidien, la famille, le travail, l'enseignement de Cheikh Ahmadou Bamba.\n\nChacun peut écouter, poser ses questions et partager son expérience." => "Las charlas reúnen a la comunidad en torno a un tema: la fe en el día a día, la familia, el trabajo, la enseñanza de Cheikh Ahmadou Bamba.\n\nCada persona puede escuchar, hacer preguntas y compartir su experiencia.",
        'Solidarité et entraide' => 'Solidaridad y ayuda mutua',
        'Actions sociales' => 'Acciones sociales',
        "Personne ne doit rester seul face aux difficultés. Le Daara encourage l'entraide entre ses membres et le soutien aux familles qui en ont besoin." => 'Nadie debe quedarse solo ante las dificultades. El Daara fomenta la ayuda mutua entre sus miembros y el apoyo a las familias que lo necesitan.',
        'Former et accompagner' => 'Formar y acompañar',
        'Activités jeunesse' => 'Actividades para jóvenes',
        "Les jeunes sont l'avenir du Daara. Nous les accompagnons dans leur éducation, leur vie spirituelle et leur engagement au service des autres." => 'Los jóvenes son el futuro del Daara. Los acompañamos en su educación, su vida espiritual y su compromiso al servicio de los demás.',
        'Se renseigner' => 'Más información',
        "Voir l'agenda" => 'Ver la agenda',
        'Participer' => 'Participar',
        'Nos activités' => 'Nuestras actividades',
        'Qui sommes-nous' => 'Quiénes somos',
        'Nos actualités' => 'Nuestras noticias',
        'Nous contacter' => 'Contactar',

        // Sections de l'accueil
        'Touba, la ville sainte' => 'Touba, la ciudad santa',
        'La Grande Mosquée de Touba' => 'La Gran Mezquita de Touba',
        "Ses minarets s'élèvent au cœur de Touba, la ville fondée par Cheikh Ahmadou Bamba. Chaque année, des millions de fidèles s'y retrouvent pour le Grand Magal.\n\nPour notre Daara, Touba reste le cœur battant de notre foi et la source de notre engagement." => "Sus minaretes se alzan en el corazón de Touba, la ciudad fundada por Cheikh Ahmadou Bamba. Cada año, millones de fieles se reúnen allí para el Gran Magal.\n\nPara nuestro Daara, Touba sigue siendo el corazón de nuestra fe y la fuente de nuestro compromiso.",
        'Notre héritage' => 'Nuestra herencia',
        'Une vie de foi et de travail' => 'Una vida de fe y de trabajo',
        "L'enseignement de Cheikh Ahmadou Bamba place la foi, le travail bien fait et l'humilité au centre de la vie de chaque disciple.\n\nC'est cet héritage que le Daara fait vivre au quotidien, à Tenerife, en Espagne." => "La enseñanza de Cheikh Ahmadou Bamba sitúa la fe, el trabajo bien hecho y la humildad en el centro de la vida de cada discípulo.\n\nEsa es la herencia que el Daara mantiene viva cada día en Tenerife, España.",
        'Nos valeurs' => 'Nuestros valores',
        'Xam-xam, liggéey, ndigël' => 'Xam-xam, liggéey, ndigël',
        "Le savoir (xam-xam), le travail (liggéey) et le respect du ndigël guident notre chemin, avec le Coran, la Sunna et les khassaïdes.\n\nLa tarbiya, l'éducation spirituelle, nous accompagne de l'enfance à l'âge adulte." => "El saber (xam-xam), el trabajo (liggéey) y el respeto del ndigël guían nuestro camino, junto con el Corán, la Sunna y los khassaidas.\n\nLa tarbiya, la educación espiritual, nos acompaña desde la infancia hasta la edad adulta.",
        'Les khassaïdes' => 'Los khassaidas',
        'Des écrits qui nous guident' => 'Escritos que nos guían',
        "Les khassaïdes sont des poèmes de louange et d'enseignement. Ils sont lus et chantés lors de nos rencontres, dans le recueillement et la ferveur.\n\nChaque séance est un moment de partage ouvert à toutes et à tous." => "Los khassaidas son poemas de alabanza y de enseñanza. Se leen y se cantan en nuestros encuentros, con recogimiento y fervor.\n\nCada sesión es un momento para compartir, abierto a todas y a todos.",
        'Spiritualité' => 'Espiritualidad',
        "Le regard tourné vers l'essentiel" => 'La mirada puesta en lo esencial',
        "La patience, la sincérité et le recueillement sont au cœur de la voie mouride.\n\nAu Daara, nous prenons le temps de la prière, du dhikr et de la méditation, loin de l'agitation du quotidien." => "La paciencia, la sinceridad y el recogimiento están en el corazón de la vía muride.\n\nEn el Daara dedicamos tiempo a la oración, al dhikr y a la meditación, lejos del ajetreo diario.",
        'Transmission' => 'Transmisión',
        'De génération en génération' => 'De generación en generación',
        "Transmettre aux plus jeunes ce que nous avons reçu : l'apprentissage du Coran, le respect des aînés et le sens de l'effort.\n\nLe Daara accompagne les enfants et les jeunes avec patience et bienveillance." => "Transmitir a los más jóvenes lo que hemos recibido: el aprendizaje del Corán, el respeto a los mayores y el sentido del esfuerzo.\n\nEl Daara acompaña a los niños y a los jóvenes con paciencia y cariño.",
        'Nos guides' => 'Nuestros guías',
        'Le respect et la fidélité' => 'El respeto y la fidelidad',
        "Notre communauté avance dans la fidélité aux guides de la Mouridiyya et dans le respect de leurs recommandations.\n\nLeur exemple de sérénité et de générosité nous inspire chaque jour." => "Nuestra comunidad avanza con fidelidad a los guías de la Mouridiyya y con respeto a sus recomendaciones.\n\nSu ejemplo de serenidad y de generosidad nos inspira cada día.",
        'Fraternité' => 'Fraternidad',
        'Ensemble, dans la joie' => 'Juntos, con alegría',
        "Le Daara, c'est avant tout une famille. Les rencontres, les journées de solidarité et les grandes célébrations nous rassemblent dans la joie.\n\nChacun y trouve sa place et y apporte sa part." => "El Daara es, ante todo, una familia. Los encuentros, las jornadas de solidaridad y las grandes celebraciones nos reúnen con alegría.\n\nCada persona encuentra su lugar y aporta su parte.",
        'Rejoignez-nous' => 'Únase a nosotros',
        'Le Daara vous ouvre ses portes' => 'El Daara le abre sus puertas',
        "Vous souhaitez participer à nos activités, soutenir le Daara ou simplement en savoir plus ? Nous serons heureux de vous accueillir.\n\nÉcrivez-nous, nous vous répondrons rapidement." => "¿Desea participar en nuestras actividades, apoyar al Daara o simplemente saber más? Estaremos encantados de recibirle.\n\nEscríbanos y le responderemos lo antes posible.",

        // Publications
        'Mawahibou Nafih, page après page' => 'Mawahibou Nafih, página a página',
        'Une page du recueil, ouverte en plein air.' => 'Una página del libro, abierta al aire libre.',
        "Les khassaïdes se lisent à la maison, au Daara ou dehors, dès qu'un moment se présente.\n\nPrendre une page, la lire lentement, puis y revenir : c'est ainsi que les mots s'installent dans le cœur." => "Los khassaidas se leen en casa, en el Daara o en la calle, en cuanto surge un momento.\n\nTomar una página, leerla despacio y volver a ella: así es como las palabras se quedan en el corazón.",
        'La joie en partage' => 'La alegría compartida',
        'Un sourire qui apaise et qui rassemble.' => 'Una sonrisa que da paz y que une.',
        "Un visage souriant vaut parfois un long discours. Il rappelle que la foi se vit aussi dans la douceur et la bonne humeur.\n\nGardons cette joie dans nos familles, dans nos rencontres et dans tout ce que nous faisons ensemble." => "Un rostro sonriente vale a veces más que un largo discurso. Nos recuerda que la fe también se vive con dulzura y buen humor.\n\nConservemos esta alegría en nuestras familias, en nuestros encuentros y en todo lo que hacemos juntos.",
        'Astaghfiroulaha bihi : demander pardon' => 'Astaghfiroulaha bihi: pedir perdón',
        'Un khassida, une tasse de café et un moment de recueillement.' => 'Un khassida, una taza de café y un momento de recogimiento.',
        "« Astaghfiroulaha » veut dire « je demande pardon à Dieu ». Ce khassida invite à revenir vers Lui avec sincérité.\n\nQuelques minutes de lecture suffisent pour commencer ou terminer la journée dans le calme." => "«Astaghfiroulaha» quiere decir «pido perdón a Dios». Este khassida invita a volver a Él con sinceridad.\n\nBastan unos minutos de lectura para empezar o terminar el día con calma.",
        'La beauté des mots' => 'La belleza de las palabras',
        'Un poème calligraphié, à lire et à contempler.' => 'Un poema caligrafiado, para leer y contemplar.',
        "L'écriture des khassaïdes est aussi un art. Les couleurs mettent certains mots en valeur et guident le lecteur.\n\nPrenez le temps de regarder chaque ligne avant de la lire." => "La escritura de los khassaidas es también un arte. Los colores resaltan algunas palabras y guían al lector.\n\nTómese el tiempo de mirar cada línea antes de leerla.",
        'Le repentir, un chemin de chaque jour' => 'El arrepentimiento, un camino de cada día',
        'Le livret ouvert au début du khassida Astaghfiroulaha bihi.' => 'El librito abierto al comienzo del khassida Astaghfiroulaha bihi.',
        "Demander pardon n'est pas réservé aux moments difficiles. C'est une habitude qui rend le cœur plus léger.\n\nLire seul est un bienfait. Lire ensemble crée aussi des liens." => "Pedir perdón no es solo para los momentos difíciles. Es una costumbre que aligera el corazón.\n\nLeer a solas hace bien. Leer juntos también crea lazos.",
        'Les khassaïdes en voyage' => 'Los khassaidas de viaje',
        'Même en avion, le livre reste à portée de main.' => 'Incluso en el avión, el libro está siempre a mano.',
        "Où que l'on aille, on peut emporter un peu du Daara avec soi. Un livre suffit.\n\nLe temps du trajet devient alors un temps de lecture et de rappel." => "Dondequiera que vayamos, podemos llevar con nosotros un poco del Daara. Basta un libro.\n\nEl tiempo del trayecto se convierte entonces en un tiempo de lectura y de recuerdo.",
        'Un moment de lecture au calme' => 'Un momento de lectura tranquila',
        'La lumière, un café et quelques pages.' => 'La luz, un café y unas páginas.',
        "Il n'est pas nécessaire d'avoir beaucoup de temps pour lire. Un moment calme, choisi chaque jour, suffit pour avancer.\n\nEt vous, quel est votre moment préféré pour lire ?" => "No hace falta tener mucho tiempo para leer. Un momento tranquilo, elegido cada día, basta para avanzar.\n\nY usted, ¿cuál es su momento preferido para leer?",

        // Photos
        'Touba et nos guides' => 'Touba y nuestros guías',
        'La Grande Mosquée de Touba, nos guides et notre héritage spirituel.' => 'La Gran Mezquita de Touba, nuestros guías y nuestra herencia espiritual.',
        'Grande Mosquée de Touba' => 'Gran Mezquita de Touba',
        'Manuscrit de khassida' => 'Manuscrito de khassida',

        // Questions d'adhésion
        'Quelle est votre situation ?' => '¿Cuál es su situación?',
        'Élève ou étudiant(e)' => 'Estudiante',
        'Salarié(e)' => 'Trabajo por cuenta ajena',
        'Commerçant(e) ou à mon compte' => 'Comerciante o por cuenta propia',
        'Sans emploi' => 'Sin empleo',
        'Autre' => 'Otra respuesta',
        'Comment avez-vous connu le Daara ?' => '¿Cómo ha conocido el Daara?',
        'Par un membre du Daara' => 'Por un miembro del Daara',
        'Par la famille ou un ami' => 'Por la familia o un amigo',
        "Lors d'un événement" => 'En un evento',
        'Sur Internet ou les réseaux sociaux' => 'En Internet o en las redes sociales',
        'Pourquoi souhaitez-vous rejoindre le Daara ?' => '¿Por qué desea unirse al Daara?',
        'Apprendre le Coran' => 'Aprender el Corán',
        'Apprendre les khassaïdes' => 'Aprender los khassaidas',
        'Vivre ma foi avec une communauté' => 'Vivir mi fe con una comunidad',
        "Aider et participer à l'entraide" => 'Ayudar y participar en la ayuda mutua',
        'Participer aux événements' => 'Participar en los eventos',
        'À quelles activités aimeriez-vous participer ?' => '¿En qué actividades le gustaría participar?',
        'Causeries religieuses' => 'Charlas religiosas',
        'Activités pour la jeunesse' => 'Actividades para jóvenes',
        'Quand êtes-vous disponible ?' => '¿Cuándo tiene disponibilidad?',
        'En semaine, la journée' => 'Entre semana, durante el día',
        'En semaine, le soir' => 'Entre semana, por la tarde o noche',
        'Le week-end' => 'El fin de semana',
        'Seulement pour les grands événements' => 'Solo para los grandes eventos',
    ];
}
