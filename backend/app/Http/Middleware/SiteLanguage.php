<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Langue du site : français par défaut, espagnol si le navigateur le demande. L'administration reste en français. */
class SiteLanguage
{
    public function handle(Request $request, Closure $next)
    {
        $spanish = ! $request->is('api/admin/*') && str_starts_with(strtolower((string) $request->header('Accept-Language')), 'es');
        app()->setLocale($spanish ? 'es' : 'fr');

        $response = $next($request);
        $response->headers->set('Vary', 'Accept-Language', false);

        // Les messages sont écrits en français dans le code ; leur traduction est dans lang/es.json.
        if ($spanish && $response instanceof JsonResponse) {
            $data = $response->getData(true);
            if (is_array($data) && (isset($data['errors']) || is_string($data['message'] ?? null))) {
                if (is_string($data['message'] ?? null)) {
                    $data['message'] = __($data['message']);
                }
                foreach ($data['errors'] ?? [] as $field => $messages) {
                    $data['errors'][$field] = array_map(fn ($m) => __($m), (array) $messages);
                }
                $response->setData($data);
            }
        }

        return $response;
    }
}
