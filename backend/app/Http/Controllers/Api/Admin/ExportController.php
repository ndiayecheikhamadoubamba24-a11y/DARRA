<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contribution;
use App\Models\Member;
use App\Services\MemberStatus;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class ExportController extends Controller
{
    private const STATUS_LABELS = ['a_jour' => 'À jour', 'en_retard' => 'En retard', 'inactif' => 'Inactif'];

    public function __invoke(Request $request)
    {
        $period = preg_match('/^\d{4}-\d{2}$/', (string) $request->query('period')) ? $request->query('period') : MemberStatus::currentPeriod();
        $year = (int) ($request->query('year') ?: now()->year);

        $book = new Spreadsheet;
        $book->getProperties()->setTitle('Daara Touba Tenerife - Cotisations')->setCreator('Daara Touba Tenerife');

        // Feuille 1 : membres et statut
        $sheet = $book->getActiveSheet()->setTitle('Membres');
        $members = MemberStatus::annotate(Member::orderBy('last_name')->orderBy('first_name')->get(), $period);
        $this->fill($sheet, ['Nom', 'Prénom', 'Téléphone', 'Adresse', 'Inscrit le', "Statut ($period)", 'Versé pour la période', 'Total cotisé', 'Dernier paiement'],
            $members->map(fn ($m) => [
                $m->last_name, $m->first_name, $m->phone, $m->address, $m->joined_at?->format('d/m/Y'),
                self::STATUS_LABELS[$m->status] ?? $m->status, (float) $m->paid_for_period, (float) $m->total_paid,
                $m->last_payment_at ? date('d/m/Y', strtotime($m->last_payment_at)) : '',
            ])->all());

        // Feuille 2 : versements de l'année
        $sheet = $book->createSheet()->setTitle("Cotisations $year");
        $rows = Contribution::with(['member', 'recorder'])->whereYear('paid_at', $year)
            ->orderBy('paid_at')->orderBy('id')->get();
        $this->fill($sheet, ['N° reçu', 'Date', 'Membre', 'Période', 'Montant', 'Mode', 'Note', 'Saisi par', 'État'],
            $rows->map(fn ($c) => [
                $c->receipt_number, $c->paid_at->format('d/m/Y'), $c->member->full_name, $c->period,
                (float) $c->amount, $c->method_label, $c->note, $c->recorder?->name,
                $c->cancelled_at ? 'Annulé : '.$c->cancel_reason : 'Valide',
            ])->all());

        // Feuille 3 : tableau croisé membre × mois
        $sheet = $book->createSheet()->setTitle("Récap $year");
        $months = array_map(fn ($i) => sprintf('%d-%02d', $year, $i), range(1, 12));
        $valid = $rows->whereNull('cancelled_at');
        $byMember = $valid->groupBy('member_id');
        $this->fill($sheet, array_merge(['Membre'], ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'], ['Total']),
            $members->map(function ($m) use ($byMember, $months) {
                $list = $byMember[$m->id] ?? collect();
                $line = [$m->full_name];
                foreach ($months as $p) {
                    $s = (float) $list->where('period', $p)->sum('amount');
                    $line[] = $s ?: '';
                }
                $line[] = (float) $list->sum('amount');

                return $line;
            })->all());

        $book->setActiveSheetIndex(0);
        $file = tempnam(sys_get_temp_dir(), 'xlsx');
        (new Xlsx($book))->save($file);

        return response()->download($file, "daara-cotisations-$year.xlsx", [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend();
    }

    private function fill(Worksheet $sheet, array $headers, array $rows): void
    {
        $sheet->fromArray($headers, null, 'A1');
        if ($rows) {
            $sheet->fromArray($rows, null, 'A2', true);
        }
        $last = $sheet->getHighestColumn();
        $sheet->getStyle("A1:{$last}1")->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $sheet->getStyle("A1:{$last}1")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('0E5C3C');
        $sheet->freezePane('A2');
        foreach (range('A', $last) as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }
    }
}
