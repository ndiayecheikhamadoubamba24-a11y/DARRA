<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Album;
use App\Models\ContactMessage;
use App\Models\Highlight;
use App\Models\Photo;
use App\Models\Post;
use App\Models\Setting;
use App\Models\TeamMember;
use App\Models\Video;
use Illuminate\Http\Request;

/**
 * Site vitrine public. Aucune donnée de membre ou de cotisation n'est exposée ici.
 */
class SiteController extends Controller
{
    public function settings()
    {
        return Setting::publicValues();
    }

    public function home()
    {
        return [
            'news' => Post::published()->where('type', 'actualite')->latest('published_at')->limit(3)->get(),
            'upcoming' => Post::published()->where('type', 'activite')
                ->where('event_date', '>=', now()->startOfDay())->orderBy('event_date')->limit(3)->get(),
            'albums' => Album::published()->with('cover')->withCount('photos')->latest('event_date')->limit(4)->get(),
            'photos' => $this->photoQuery()->limit(40)->get(),
            'activities' => Highlight::shown('activity')->get(),
            'highlights' => Highlight::shown('section')->get(),
            'videos' => Video::published()->latest('published_at')->limit(4)->get(),
        ];
    }

    /** Toutes les photos publiées, montrées directement sur le site (sans passer par un album). */
    public function photos()
    {
        return $this->photoQuery()->paginate(60);
    }

    private function photoQuery()
    {
        return Photo::whereHas('album', fn ($q) => $q->published())
            ->join('albums', 'albums.id', '=', 'photos.album_id')
            ->orderByDesc('albums.event_date')->orderByDesc('albums.id')->orderBy('photos.position')->orderBy('photos.id')
            ->select('photos.*');
    }

    /** Sections de l'accueil (image et texte en alternance). */
    public function highlights()
    {
        return Highlight::shown('section')->get();
    }

    /** Nos activités : cartes de l'accueil, menu et page « Nos activités ». */
    public function activities()
    {
        return Highlight::shown('activity')->get();
    }

    /** Le bureau du Daara (page « Qui sommes-nous »). */
    public function team()
    {
        return TeamMember::where('visible', true)->orderBy('position')->orderBy('id')->get();
    }

    public function posts(Request $request)
    {
        $q = Post::published();

        if ($type = $request->query('type')) {
            $q->where('type', $type);
        }

        $search = trim((string) $request->query('q'));
        if ($search !== '') {
            // Les jokers saisis valent « un caractère » : même résultat avec SQLite et PostgreSQL.
            $like = '%'.str_replace(['%', '\\'], '_', mb_substr($search, 0, 80)).'%';
            $q->where(fn ($w) => $w->whereLike('title', $like)->orWhereLike('excerpt', $like)
                ->orWhereLike('body', $like)->orWhereLike('location', $like)
                ->when(app()->getLocale() === 'es', fn ($e) => $e->orWhereLike('es', $like)));
        }

        if ($request->query('when') === 'upcoming') {
            $q->where('event_date', '>=', now()->startOfDay())->orderBy('event_date');
        } elseif ($request->query('when') === 'past') {
            $q->where(fn ($w) => $w->whereNull('event_date')->orWhere('event_date', '<', now()->startOfDay()))
                ->orderByDesc('event_date')->orderByDesc('published_at');
        } else {
            $q->latest('published_at');
        }

        return $q->paginate(9);
    }

    public function post(string $slug)
    {
        return Post::published()->where('slug', $slug)
            ->with(['photos', 'videos' => fn ($q) => $q->published()])
            ->firstOrFail();
    }

    public function albums()
    {
        return Album::published()->with('cover')->withCount('photos')
            ->orderByDesc('event_date')->orderByDesc('id')->paginate(12);
    }

    public function album(string $slug)
    {
        return Album::published()->with('photos')->where('slug', $slug)->firstOrFail();
    }

    public function videos()
    {
        return Video::published()->latest('published_at')->paginate(12);
    }

    public function contact(Request $request)
    {
        // Champ piège anti-robots : doit rester vide.
        if ($request->filled('website')) {
            return response()->json(['ok' => true], 201);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160', 'required_without:phone'],
            'phone' => ['nullable', 'string', 'max:40', 'required_without:email'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        ContactMessage::create($data);

        return response()->json(['ok' => true], 201);
    }
}
