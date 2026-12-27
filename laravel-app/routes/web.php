<?php

use Illuminate\Support\Facades\DB;

Route::get('/', function () {
    $vacancies = DB::table('vacancy')
        ->orderByDesc('id')
        ->limit(20)
        ->get(['id', 'title', 'city', 'salaryFrom', 'description', 'source', 'url']);
    return view('welcome', ['vacancies' => $vacancies]);
});