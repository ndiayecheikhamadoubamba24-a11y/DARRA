<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Highlight;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class HighlightController extends Controller
{
    public function index(Request $request)
    {
        return Highlight::where('placement', $request->query('placement', 'section'))->orderBy('position')->orderBy('id')->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $highlight = DB::transaction(function () use ($data) {
            // Un ajout se place en premier : les autres descendent d'un rang.
            if (! isset($data['position'])) {
                Highlight::where('placement', $data['placement'] ?? 'section')->increment('position');
                $data['position'] = 1;
            }

            return Highlight::create($data);
        });
        $this->storeImage($request, $highlight);
        AuditLog::record('creation', $highlight, ['titre' => $highlight->title]);

        return response()->json($highlight->fresh(), 201);
    }

    public function update(Request $request, Highlight $highlight)
    {
        $data = $this->validated($request, partial: true);
        if ($request->boolean('remove_image') && $highlight->image_path) {
            Storage::disk('public')->delete($highlight->image_path);
            $data['image_path'] = null;
        }
        $highlight->update($data);
        $this->storeImage($request, $highlight);
        AuditLog::record('modification', $highlight, ['titre' => $highlight->title]);

        return $highlight->fresh();
    }

    public function destroy(Highlight $highlight)
    {
        if ($highlight->image_path) {
            Storage::disk('public')->delete($highlight->image_path);
        }
        AuditLog::record('suppression', $highlight, ['titre' => $highlight->title]);
        $highlight->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate(Highlight::spanishRules([
            'placement' => ['sometimes', Rule::in(Highlight::PLACEMENTS)],
            'icon' => ['nullable', Rule::in(Highlight::ICONS)],
            'eyebrow' => ['nullable', 'string', 'max:80'],
            'title' => [$req, 'string', 'max:160'],
            'body' => ['nullable', 'string', 'max:3000'],
            'link_label' => ['nullable', 'string', 'max:60'],
            'link_url' => ['nullable', 'string', 'max:255'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'visible' => ['sometimes', 'boolean'],
            'image' => ['nullable', 'image', 'max:8192'],
        ]));
        unset($data['image']);

        return $data;
    }

    private function storeImage(Request $request, Highlight $highlight): void
    {
        if ($request->hasFile('image')) {
            if ($highlight->image_path) {
                Storage::disk('public')->delete($highlight->image_path);
            }
            $highlight->update(['image_path' => $request->file('image')->store('highlights', 'public')]);
        }
    }
}
