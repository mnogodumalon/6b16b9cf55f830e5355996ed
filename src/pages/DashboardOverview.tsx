import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconRepeat, IconFlag } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { Testeintraege } from '@/types/app';
import { LOOKUP_OPTIONS, lookupOption } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate, lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { Button } from '@/components/ui/button';
import {
  KanbanWidget,
  type KanbanCard,
  type KanbanColumn,
  type KanbanTone,
} from '@/components/widgets/KanbanWidget';

const NEXT_STATUS: Record<string, string> = { offen: 'in_bearbeitung', in_bearbeitung: 'bestanden' };

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { testeintraege, setTesteintraege, fetchAll } = data;
  const clock = useClock();
  const [filter, setFilter] = useState<'all' | 'hoch' | 'wiederholung'>('all');

  const nextLabel = (key: string | undefined) =>
    key === 'offen' ? tx('Starten') : key === 'in_bearbeitung' ? tx('Bestanden') : undefined;

  // One write path for hero, work list and overlay footer.
  const advance = (r: Testeintraege): string | undefined => {
    const cur = lookupKey(r.fields.status) ?? 'offen';
    const next = NEXT_STATUS[cur];
    if (!next) return undefined;
    const prev = r.fields.status;
    setTesteintraege(list =>
      list.map(x => (x.record_id === r.record_id ? { ...x, fields: { ...x.fields, status: lookupOption('testeintraege', 'status', next) } } : x)),
    );
    LivingAppsService.updateTesteintraegeEntry(r.record_id, { status: next }).catch(() => fetchAll());
    const name = r.fields.titel ?? '';
    undoToast(tx`${name} — Status geändert`, () => {
      setTesteintraege(list => list.map(x => (x.record_id === r.record_id ? { ...x, fields: { ...x.fields, status: prev } } : x)));
      LivingAppsService.updateTesteintraegeEntry(r.record_id, { status: cur }).catch(() => fetchAll());
    });
    return undefined;
  };

  const crud = useEntityCrud(data, {
    footer: top => {
      if (top.type !== 'testeintraege') return undefined;
      const r = testeintraege.find(x => x.record_id === top.record.record_id) ?? top.record;
      const label = nextLabel(lookupKey(r.fields.status));
      return label ? { label, onClick: () => { advance(r); } } : undefined;
    },
  });

  const todayKey = format(clock, 'yyyy-MM-dd');
  const isOpen = (r: Testeintraege) => {
    const s = lookupKey(r.fields.status);
    return s === 'offen' || s === 'in_bearbeitung' || !s;
  };

  const overdue = useMemo(
    () => testeintraege.filter(r => isOpen(r) && r.fields.termin && r.fields.termin.slice(0, 10) < todayKey)
      .sort((a, b) => (a.fields.termin ?? '').localeCompare(b.fields.termin ?? '')),
    [testeintraege, todayKey],
  );
  const upcoming = useMemo(
    () => testeintraege.filter(r => isOpen(r) && r.fields.termin && r.fields.termin.slice(0, 10) >= todayKey)
      .sort((a, b) => (a.fields.termin ?? '').localeCompare(b.fields.termin ?? '')),
    [testeintraege, todayKey],
  );
  const highOpen = testeintraege.filter(r => isOpen(r) && lookupKey(r.fields.prioritaet) === 'hoch');
  const repeat = testeintraege.filter(r => r.fields.wiederholung_noetig);

  const columns: KanbanColumn[] = (LOOKUP_OPTIONS['testeintraege']?.['status'] ?? []).map(o => ({ key: o.key, label: o.label }));

  const toneFor = (r: Testeintraege): KanbanTone => {
    if (lookupKey(r.fields.status) === 'fehlgeschlagen') return 'destructive';
    if (lookupKey(r.fields.status) === 'bestanden') return 'success';
    if (lookupKey(r.fields.prioritaet) === 'hoch') return 'warning';
    return 'default';
  };

  const shown = testeintraege.filter(r =>
    filter === 'hoch' ? lookupKey(r.fields.prioritaet) === 'hoch' : filter === 'wiederholung' ? !!r.fields.wiederholung_noetig : true,
  );
  const cards: KanbanCard[] = shown.map(r => ({
    id: `testeintrag:${r.record_id}`,
    column: lookupKey(r.fields.status) ?? columns[0]?.key ?? '',
    title: r.fields.titel ?? tx('Ohne Titel'),
    subtitle: [
      lookupKey(r.fields.prioritaet) === 'hoch' ? tx('Hohe Priorität') : null,
      r.fields.termin ? formatDate(r.fields.termin) : null,
      r.fields.wiederholung_noetig ? tx('Wiederholen') : null,
    ].filter(Boolean).join(' · '),
    tone: toneFor(r),
  }));

  const moveCard = (cardId: string, newColumn: string) => {
    const rid = cardId.split(':')[1];
    const r = testeintraege.find(x => x.record_id === rid);
    if (!r) return;
    const cur = lookupKey(r.fields.status);
    if (cur === newColumn) return;
    const prev = r.fields.status;
    setTesteintraege(list =>
      list.map(x => (x.record_id === rid ? { ...x, fields: { ...x.fields, status: lookupOption('testeintraege', 'status', newColumn) } } : x)),
    );
    LivingAppsService.updateTesteintraegeEntry(rid, { status: newColumn }).catch(() => fetchAll());
    const name = r.fields.titel ?? '';
    undoToast(tx`${name} — Status geändert`, () => {
      setTesteintraege(list => list.map(x => (x.record_id === rid ? { ...x, fields: { ...x.fields, status: prev } } : x)));
      if (cur) LivingAppsService.updateTesteintraegeEntry(rid, { status: cur }).catch(() => fetchAll());
    });
  };

  const openById = (id: string) => {
    const r = testeintraege.find(x => x.record_id === id);
    if (r) crud.testeintraege.openDetail(r);
  };

  const dateWord = (r: Testeintraege) => (r.fields.termin ? formatDate(r.fields.termin) : '');
  const titles = (rs: Testeintraege[]) => namen(rs.map(r => r.fields.titel ?? ''));

  let context: string;
  if (overdue.length > 0) context = tx`${titles(overdue)} — der Termin ist verstrichen.`;
  else if (upcoming.length > 0) {
    const n = upcoming[0].fields.titel ?? '';
    const d = dateWord(upcoming[0]);
    context = tx`Als Nächstes: ${n} am ${d}.`;
  } else if (testeintraege.length === 0) context = tx('Lege deinen ersten Testeintrag an.');
  else context = tx('Alle Tests sind erledigt — gute Arbeit.');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
          <p className="sr-only">{format(clock, 'PPP', { locale: dateFnsLocale() })}</p>
        </div>
        {crud.testeintraege.canWrite && (
          <Button onClick={() => crud.testeintraege.openCreate({ status: 'offen' })}>
            <IconPlus size={16} className="shrink-0" />
            {tx('Neuer Test')}
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        hero={
          overdue.length > 0 && (
            <HeroBanner
              icon={<IconAlertTriangle size={18} />}
              action={
                NEXT_STATUS[lookupKey(overdue[0].fields.status) ?? 'offen']
                  ? { label: nextLabel(lookupKey(overdue[0].fields.status)) ?? tx('Öffnen'), onClick: () => { advance(overdue[0]); } }
                  : { label: tx('Öffnen'), onClick: () => crud.testeintraege.openDetail(overdue[0]) }
              }
            >
              <b>{titles(overdue)}</b> {tx('überfällig')} — {tx('Termin war')} {dateWord(overdue[0])}.
            </HeroBanner>
          )
        }
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Hohe Priorität offen')}
              value={highOpen.length}
              icon={<IconFlag size={16} />}
              tone={highOpen.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'hoch' ? 'all' : 'hoch'))}
              active={filter === 'hoch'}
            />
            <StatStripItem
              title={tx('Wiederholung nötig')}
              value={repeat.length}
              icon={<IconRepeat size={16} />}
              tone={repeat.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'wiederholung' ? 'all' : 'wiederholung'))}
              active={filter === 'wiederholung'}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['bestanden']}
            onCardClick={card => openById(card.id.split(':')[1] ?? '')}
            onCardMove={moveCard}
            onAddCard={column => crud.testeintraege.openCreate({ status: column })}
          />
        }
        aside={
          <WorkList
            title={tx('Anstehende Termine')}
            items={upcoming.map(r => {
              const k = lookupKey(r.fields.status);
              return {
                id: r.record_id,
                title: r.fields.titel ?? tx('Ohne Titel'),
                secondLine: (
                  <>
                    <span className="font-medium">{r.fields.status?.label}</span>
                    <span className="text-muted-foreground"> · {dateWord(r)}</span>
                  </>
                ),
                action: k && NEXT_STATUS[k] ? { label: nextLabel(k), onClick: () => { advance(r); } } : undefined,
              };
            })}
            onItemClick={openById}
            empty={{
              text: tx('Keine offenen Termine in Sicht.'),
              action: crud.testeintraege.canWrite ? { label: tx('Neuer Test'), onClick: () => crud.testeintraege.openCreate({ status: 'offen' }) } : undefined,
            }}
          />
        }
      />
      <span className="sr-only">{appLabel('testeintraege')}</span>
      {crud.surfaces}
    </div>
  );
}
