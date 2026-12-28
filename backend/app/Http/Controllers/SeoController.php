<?php

namespace App\Http\Controllers;

use App\Models\Album;
use App\Models\Post;
use Illuminate\Http\Response;

/** Plan du site et consignes pour Google et les autres moteurs de recherche. */
class SeoController extends Controller
{
    private const PAGES = ['', 'qui-sommes-nous', 'nos-activites', 'activites', 'photos', 'videos', 'contact', 'adhesion'];

    public function sitemap(): Response
    {
        $urls = array_map(fn ($p) => [$this->site().'/'.$p, null], self::PAGES);
        foreach (Post::published()->latest('published_at')->limit(5000)->get(['slug', 'updated_at']) as $post) {
            $urls[] = [$this->site().'/activites/'.rawurlencode($post->slug), $post->updated_at];
        }
        foreach (Album::published()->latest('published_at')->limit(5000)->get(['slug', 'updated_at']) as $album) {
            $urls[] = [$this->site().'/photos/'.rawurlencode($album->slug), $album->updated_at];
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
        foreach ($urls as [$loc, $date]) {
            $xml .= '<url><loc>'.e($loc).'</loc>'.($date ? '<lastmod>'.$date->toAtomString().'</lastmod>' : '')."</url>\n";
        }

        return response($xml.'</urlset>', 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    public function robots(): Response
    {
        $lines = ['User-agent: *', 'Disallow: /admin', 'Disallow: /mon-espace', '', 'Sitemap: '.$this->site().'/sitemap.xml', ''];

        return response(implode("\n", $lines), 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    private function site(): string
    {
        return rtrim(explode(',', (string) config('app.frontend_url'))[0], '/');
    }
}
