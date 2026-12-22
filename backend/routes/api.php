<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MemberSpaceController;
use App\Http\Controllers\Api\Public\MembershipController;
use App\Http\Controllers\Api\Public\SiteController;
use Illuminate\Support\Facades\Route;

/*
| Site vitrine public : lecture seule, aucune donnée de membre ou de cotisation.
*/
Route::prefix('public')->group(function () {
    Route::get('settings', [SiteController::class, 'settings']);
    Route::get('home', [SiteController::class, 'home']);
    Route::get('posts', [SiteController::class, 'posts']);
    Route::get('posts/{slug}', [SiteController::class, 'post']);
    Route::get('photos', [SiteController::class, 'photos']);
    Route::get('albums', [SiteController::class, 'albums']);
    Route::get('albums/{slug}', [SiteController::class, 'album']);
    Route::get('videos', [SiteController::class, 'videos']);
    Route::get('team', [SiteController::class, 'team']);
    Route::get('highlights', [SiteController::class, 'highlights']);
    Route::get('activities', [SiteController::class, 'activities']);
    Route::get('membership/questions', [MembershipController::class, 'questions']);
    Route::post('membership', [MembershipController::class, 'store'])->middleware('throttle:5,10,adhesion');
    Route::post('contact', [SiteController::class, 'contact'])->middleware('throttle:5,10');
});

Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,10');
Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,10');

/*
| Espace d'administration (jeton Sanctum + rôle).
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::post('auth/password', [AuthController::class, 'changePassword']);

    // Espace personnel du membre : uniquement ses propres cotisations.
    Route::get('member', [MemberSpaceController::class, 'show']);
    Route::get('member/contributions/{contribution}/receipt', [MemberSpaceController::class, 'receipt'])->whereNumber('contribution');

    Route::prefix('admin')->group(function () {
        Route::get('dashboard', Admin\DashboardController::class)->middleware('role:tresorier,editeur');

        // Membres et cotisations : administrateur et trésorier
        Route::middleware('role:tresorier')->group(function () {
            Route::get('members/{member}/photo', [Admin\MemberController::class, 'photo']);
            Route::apiResource('members', Admin\MemberController::class);
            Route::get('contributions', [Admin\ContributionController::class, 'index']);
            Route::post('contributions', [Admin\ContributionController::class, 'store']);
            Route::put('contributions/{contribution}', [Admin\ContributionController::class, 'update']);
            Route::post('contributions/{contribution}/cancel', [Admin\ContributionController::class, 'cancel']);
            Route::get('contributions/{contribution}/receipt', [Admin\ContributionController::class, 'receipt']);
            Route::get('export', Admin\ExportController::class);
            Route::get('reminders', [Admin\ReminderController::class, 'index']);
            Route::get('reminders/preview', [Admin\ReminderController::class, 'preview']);
            Route::post('reminders/link', [Admin\ReminderController::class, 'logLink']);
            Route::post('reminders/send', [Admin\ReminderController::class, 'send'])->middleware('throttle:10,1');
        });

        // Publications : administrateur et éditeur
        Route::middleware('role:editeur')->group(function () {
            Route::apiResource('posts', Admin\PostController::class);
            Route::apiResource('albums', Admin\AlbumController::class);
            Route::post('albums/{album}/photos', [Admin\AlbumController::class, 'upload']);
            Route::put('photos/{photo}', [Admin\AlbumController::class, 'updatePhoto']);
            Route::delete('photos/{photo}', [Admin\AlbumController::class, 'destroyPhoto']);
            Route::apiResource('videos', Admin\VideoController::class)->except('show');
            Route::apiResource('team', Admin\TeamController::class)->except('show');
            Route::apiResource('highlights', Admin\HighlightController::class)->except('show');
            Route::get('messages', [Admin\MessageController::class, 'index']);
            Route::post('messages/{message}/read', [Admin\MessageController::class, 'markRead']);
            Route::delete('messages/{message}', [Admin\MessageController::class, 'destroy']);
        });

        // Administration générale : administrateur principal uniquement
        Route::middleware('role:admin')->group(function () {
            Route::get('membership-requests', [Admin\MembershipRequestController::class, 'index']);
            Route::post('membership-requests/{membershipRequest}/accept', [Admin\MembershipRequestController::class, 'accept']);
            Route::post('membership-requests/{membershipRequest}/refuse', [Admin\MembershipRequestController::class, 'refuse']);
            Route::apiResource('membership-questions', Admin\MembershipQuestionController::class)->except('show');
            Route::get('users', [Admin\UserController::class, 'index']);
            Route::post('users', [Admin\UserController::class, 'store']);
            Route::put('users/{user}', [Admin\UserController::class, 'update']);
            Route::delete('users/{user}', [Admin\UserController::class, 'destroy']);
            Route::get('settings', [Admin\SettingController::class, 'index']);
            Route::put('settings', [Admin\SettingController::class, 'update']);
            Route::post('settings/images', [Admin\SettingController::class, 'images']);
            Route::get('audit', [Admin\AuditLogController::class, 'index']);
        });
    });
});
