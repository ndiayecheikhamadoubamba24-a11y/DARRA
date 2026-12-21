<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Usage : ->middleware('role:admin,tresorier'). L'administrateur a toujours accès.
 */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user || ! $user->active) {
            abort(401, 'Session expirée. Veuillez vous reconnecter.');
        }

        if ($user->role !== 'admin' && ! in_array($user->role, $roles, true)) {
            abort(403, "Votre rôle ne permet pas d'accéder à cette partie.");
        }

        return $next($request);
    }
}
