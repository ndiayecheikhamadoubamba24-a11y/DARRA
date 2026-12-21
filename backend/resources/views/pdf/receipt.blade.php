<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Reçu {{ $c->receipt_number }}</title>
<style>
  @page { margin: 22px 26px; }
  body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1d2a24; }
  .head { border-bottom: 3px solid #c9a227; padding-bottom: 10px; margin-bottom: 14px; }
  .head td { vertical-align: middle; }
  .name { font-size: 16px; font-weight: bold; color: #0e5c3c; }
  .muted { color: #5b6b63; font-size: 9.5px; }
  h1 { font-size: 15px; color: #0e5c3c; margin: 0 0 2px; }
  table.info { width: 100%; border-collapse: collapse; margin-top: 8px; }
  table.info td { padding: 6px 8px; border-bottom: 1px solid #e3e9e5; }
  table.info td.k { color: #5b6b63; width: 38%; }
  .amount { margin: 14px 0; padding: 10px 12px; background: #fbf6e6; border-left: 4px solid #c9a227; font-size: 15px; font-weight: bold; }
  .cancel { margin: 10px 0; padding: 8px 10px; border: 2px solid #b42318; color: #b42318; font-weight: bold; text-align: center; }
  .foot { margin-top: 22px; }
  .sig { margin-top: 26px; border-top: 1px solid #9aa8a0; width: 180px; padding-top: 4px; font-size: 9.5px; color: #5b6b63; }
</style>
</head>
<body>
  <table class="head" width="100%"><tr>
    @if($logo)<td width="64"><img src="{{ $logo }}" width="56" height="56"></td>@endif
    <td>
      <div class="name">{{ $settings['site_name'] ?? 'Daara Touba Tenerife' }}</div>
      <div class="muted">{{ $settings['contact_address'] ?? 'Tenerife, Îles Canaries, Espagne' }}</div>
      <div class="muted">{{ collect([$settings['contact_phone'] ?? null, $settings['contact_email'] ?? null])->filter()->join(' · ') }}</div>
    </td>
    <td align="right">
      <h1>REÇU DE COTISATION</h1>
      <div class="muted">N° {{ $c->receipt_number }}</div>
    </td>
  </tr></table>

  @if($c->cancelled_at)
    <div class="cancel">PAIEMENT ANNULÉ le {{ $c->cancelled_at->format('d/m/Y') }} — {{ $c->cancel_reason }}</div>
  @endif

  <table class="info">
    <tr><td class="k">Reçu de</td><td><strong>{{ $c->member->full_name }}</strong></td></tr>
    @if($c->member->phone)<tr><td class="k">Téléphone</td><td>{{ $c->member->phone }}</td></tr>@endif
    <tr><td class="k">Date du paiement</td><td>{{ $c->paid_at->format('d/m/Y') }}</td></tr>
    <tr><td class="k">Période concernée</td><td>{{ ucfirst(\Carbon\Carbon::createFromFormat('Y-m-d', $c->period.'-01')->locale('fr')->translatedFormat('F Y')) }}</td></tr>
    <tr><td class="k">Mode de paiement</td><td>{{ $c->method_label }}</td></tr>
    @if($c->note)<tr><td class="k">Note</td><td>{{ $c->note }}</td></tr>@endif
  </table>

  <div class="amount">Montant reçu : {{ number_format((float) $c->amount, 2, ',', ' ') }} {{ $currency }}</div>

  <table class="foot" width="100%"><tr>
    <td class="muted">Enregistré par {{ $c->recorder?->name }}<br>le {{ $c->created_at->format('d/m/Y à H:i') }}</td>
    <td align="right"><div class="sig">Signature du responsable</div></td>
  </tr></table>
</body>
</html>
