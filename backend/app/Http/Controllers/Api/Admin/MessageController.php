<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;

class MessageController extends Controller
{
    public function index()
    {
        return ContactMessage::latest('id')->paginate(30);
    }

    public function markRead(ContactMessage $message)
    {
        $message->update(['read_at' => $message->read_at ? null : now()]);

        return $message;
    }

    public function destroy(ContactMessage $message)
    {
        $message->delete();

        return response()->noContent();
    }
}
