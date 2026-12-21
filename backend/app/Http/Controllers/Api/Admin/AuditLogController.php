<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $q = AuditLog::with('user:id,name')->latest('id');
        if ($request->filled('subject_type')) {
            $q->where('subject_type', $request->query('subject_type'));
        }

        return $q->paginate(50);
    }
}
