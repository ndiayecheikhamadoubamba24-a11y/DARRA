<?php

use App\Http\Controllers\SeoController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Sans session ni cookie : ces deux adresses sont lues par les moteurs de recherche.
Route::withoutMiddleware('web')->group(function () {
    Route::get('sitemap.xml', [SeoController::class, 'sitemap']);
    Route::get('robots.txt', [SeoController::class, 'robots']);
});
